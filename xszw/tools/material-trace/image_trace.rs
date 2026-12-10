// SPDX-License-Identifier: MIT OR Apache-2.0
//! Image Trace — bitmap to vector outline, ported 1:1 from
//! `trace_reference.py` (`image_trace/` hand-off package), stages 0-6:
//! threshold ([`to_bitmap`]), boundary decomposition ([`decompose`]),
//! optimal polygon fitting ([`optimal_polygon`]), vertex adjustment
//! ([`adjust_vertices`]), smoothing/corner detection ([`smooth`]), curve
//! optimization ([`optimize`]), and output ([`to_mc_path`], [`to_svg`]) —
//! [`trace`] chains all of them together for one image. No GPU work or
//! node UI yet — same staged approach `svg_import.rs` took.
//!
//! Clean-room: built only from P. Selinger's public "Potrace: a
//! polygon-based tracing algorithm" (2003) paper, per `TRACE_SPEC.md`'s
//! own "Clean-room basis" section. No Potrace/Inkscape/Ink-Stitch/Blender
//! source was read or used. `trace_reference.py` is the ground truth — if
//! it and `TRACE_SPEC.md` ever disagree, the Python file wins, and this
//! port follows the Python file.
//!
//! [`TraceParams`] carries all 8 of the spec's parameters already (not
//! just the 4 this step reads) so later steps don't need to touch the
//! struct's shape again.

use crate::{image, mc_core};

/// How to resolve the diagonal (ahead-left white, ahead-right black)
/// ambiguity while walking a boundary — `TRACE_SPEC.md`'s "Turn policies"
/// table.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TurnPolicy {
    Minority,
    Majority,
    Black,
    White,
    Left,
    Right,
}

impl TurnPolicy {
    /// Both the `defs.rs` Enum param's own option strings and this
    /// enum's own stored value — same convention `VoronoiMode::NAMES`
    /// uses, no separate display-vs-stored-value mapping needed.
    pub const NAMES: [&'static str; 6] =
        ["Minority", "Majority", "Black", "White", "Left", "Right"];

    pub fn from_name(name: &str) -> Option<Self> {
        match name {
            "Minority" => Some(TurnPolicy::Minority),
            "Majority" => Some(TurnPolicy::Majority),
            "Black" => Some(TurnPolicy::Black),
            "White" => Some(TurnPolicy::White),
            "Left" => Some(TurnPolicy::Left),
            "Right" => Some(TurnPolicy::Right),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct TraceParams {
    /// Luminance below this, in 0..1, is black (foreground).
    pub threshold: f64,
    /// Trace the light areas instead of the dark ones.
    pub invert: bool,
    pub turn_policy: TurnPolicy,
    /// Drop paths enclosing fewer than this many pixels (the paper's `t`).
    pub despeckle: i64,
    /// Corner threshold (the paper's `alphamax`).
    pub alpha_max: f64,
    /// Join consecutive curves (§2.4).
    pub optimize: bool,
    /// The paper's `epsilon`.
    pub opt_tolerance: f64,
    /// [CHOICE] candidate start count for the optimal-polygon cycle
    /// search — not exposed as a node param (`TRACE_SPEC.md`'s own node
    /// UI list doesn't include it), always its own default.
    pub max_starts: usize,
}

impl Default for TraceParams {
    fn default() -> Self {
        Self {
            threshold: 0.5,
            invert: false,
            turn_policy: TurnPolicy::Minority,
            despeckle: 2,
            alpha_max: 1.0,
            optimize: true,
            opt_tolerance: 0.2,
            max_starts: 16,
        }
    }
}

/// A thresholded bitmap: `true` = black = foreground. Pixel corners have
/// integer coordinates (x right, y down); pixel `(x, y)` is the square
/// `[x, x+1] x [y, y+1]`. Everything outside the image counts as white —
/// [`Bitmap::get`] returns `false` for any out-of-bounds coordinate rather
/// than panicking, since the boundary walk in [`decompose`] samples one
/// pixel beyond the image edge by construction.
#[derive(Clone)]
pub struct Bitmap {
    pub width: usize,
    pub height: usize,
    data: Vec<bool>,
}

impl Bitmap {
    fn get(&self, x: i64, y: i64) -> bool {
        if x < 0 || y < 0 {
            return false;
        }
        let (x, y) = (x as usize, y as usize);
        x < self.width && y < self.height && self.data[y * self.width + x]
    }
}

/// Stage 0: luminance = Rec.709 (`0.2126 R + 0.7152 G + 0.0722 B`), alpha
/// composited over white first. Using `to_rgba8()` unconditionally (rather
/// than branching on whether the source has an alpha/color channel, the
/// way `trace_reference.py`'s numpy code does) still matches it exactly:
/// a fully-opaque grey pixel's R, G and B all equal its own luminance, and
/// the three Rec.709 weights sum to 1.0, so the weighted sum reduces to
/// the plain grey value for every test image here — while still handling
/// a real RGBA node texture correctly once Step 6 wires this up to one.
pub fn to_bitmap(img: &image::DynamicImage, params: &TraceParams) -> Bitmap {
    let rgba = img.to_rgba8();
    let (width, height) = rgba.dimensions();
    let mut data = Vec::with_capacity((width * height) as usize);
    for pixel in rgba.pixels() {
        let [r, g, b, a] = pixel.0;
        let a = f64::from(a) / 255.0;
        let composite = |c: u8| f64::from(c) / 255.0 * a + (1.0 - a);
        let luminance = 0.2126 * composite(r) + 0.7152 * composite(g) + 0.0722 * composite(b);
        let black = luminance < params.threshold;
        data.push(black != params.invert);
    }
    Bitmap {
        width: width as usize,
        height: height as usize,
        data,
    }
}

/// Stage 1 (§2.1): one closed boundary path. `pts` are integer vertices
/// `v0..v(n-1)` (closed — `v_n = v_0` is implied, not repeated). `sign` is
/// the path's pixel colour in the *original* bitmap at its start vertex:
/// `+1` for a filled region, `-1` for a hole. `area` is the number of
/// enclosed pixels.
#[derive(Debug, Clone)]
pub struct TPath {
    pub pts: Vec<[i64; 2]>,
    pub sign: i32,
    pub area: i64,
}

/// [CHOICE] the turn-policy tie-break for `minority`/`majority`: count the
/// black pixels in the 4x4 *original* pixels around vertex `(x, y)`
/// (columns `x-2..x+1`, rows `y-2..y+1`; outside the image counts as
/// white). Black is the minority colour when that count is `<= 8` (a tie
/// favours black). The *current* black pixels equal the *original* black
/// ones on a `+1` path but the *original* white ones on a `-1` path (a
/// hole's "black" is actually background), so the decision flips there.
fn minority_connects_black(orig: &Bitmap, x: i64, y: i64, sign: i32) -> bool {
    let mut black_count = 0;
    for yy in (y - 2)..(y + 2) {
        for xx in (x - 2)..(x + 2) {
            if orig.get(xx, yy) {
                black_count += 1;
            }
        }
    }
    let minority_is_black = black_count <= 8;
    if sign > 0 {
        minority_is_black
    } else {
        !minority_is_black
    }
}

/// Walks one boundary, starting at black pixel `(x0, y0)`'s top-left
/// corner with the first edge pointing down (black stays on the
/// traveller's left). At vertex `p` with direction `d`, the left vector is
/// `l = (d.y, -d.x)`; the ahead-left pixel is `floor(p + d/2 + l/2)` and
/// the ahead-right pixel is `floor(p + d/2 - l/2)` — see `TRACE_SPEC.md`'s
/// "Walk" table for the four cases this switches on.
fn trace_one(
    bm: &Bitmap,
    orig: &Bitmap,
    x0: usize,
    y0: usize,
    sign: i32,
    policy: TurnPolicy,
) -> Vec<[i64; 2]> {
    let (x0, y0) = (x0 as i64, y0 as i64);
    let mut pts = Vec::new();
    let (mut x, mut y) = (x0, y0);
    let (mut dx, mut dy): (i64, i64) = (0, 1);
    loop {
        pts.push([x, y]);
        x += dx;
        y += dy;
        if x == x0 && y == y0 {
            break;
        }
        let (lx, ly) = (dy, -dx);
        let cx = x as f64 + 0.5 * dx as f64;
        let cy = y as f64 + 0.5 * dy as f64;
        let al = bm.get(
            (cx + 0.5 * lx as f64).floor() as i64,
            (cy + 0.5 * ly as f64).floor() as i64,
        );
        let ar = bm.get(
            (cx - 0.5 * lx as f64).floor() as i64,
            (cy - 0.5 * ly as f64).floor() as i64,
        );
        if al && !ar {
            // Straight: direction unchanged.
        } else if !al && !ar {
            dx = lx;
            dy = ly;
        } else if al && ar {
            dx = -lx;
            dy = -ly;
        } else {
            let right = match policy {
                TurnPolicy::Right => true,
                TurnPolicy::Left => false,
                TurnPolicy::Black => sign > 0,
                TurnPolicy::White => sign < 0,
                TurnPolicy::Minority | TurnPolicy::Majority => {
                    let connects_black = minority_connects_black(orig, x, y, sign);
                    if policy == TurnPolicy::Minority {
                        connects_black
                    } else {
                        !connects_black
                    }
                }
            };
            if right {
                dx = -lx;
                dy = -ly;
            } else {
                dx = lx;
                dy = ly;
            }
        }
    }
    pts
}

/// Signed area via `sum(x * dy)` over the path's vertical edges (the
/// shoelace formula — horizontal edges contribute 0), and XOR-inverts the
/// path's interior in `work` in the same pass: for every vertical edge at
/// column `x` covering row `r`, flip pixels `(r, x..width)`. Doing this
/// for every vertical edge of a closed path makes the parity work out to
/// exactly the enclosed interior, regardless of the path's shape.
fn area_and_xor(work: &mut Bitmap, pts: &[[i64; 2]]) -> i64 {
    let n = pts.len();
    let mut area: i64 = 0;
    for k in 0..n {
        let [x, y] = pts[k];
        let [x2, y2] = pts[(k + 1) % n];
        if x2 != x {
            continue;
        }
        let r = y.min(y2);
        area += x * (y2 - y);
        if r >= 0 && (r as usize) < work.height && x < work.width as i64 {
            let row_start = r as usize * work.width;
            let x_start = x.max(0) as usize;
            for cell in &mut work.data[row_start + x_start..row_start + work.width] {
                *cell = !*cell;
            }
        }
    }
    area.abs()
}

/// Stage 1 (§2.1.1): scan rows top to bottom, columns left to right, for
/// the first black pixel; trace its boundary; XOR its interior out of the
/// working bitmap; continue the scan from the same position (now cleared,
/// so it naturally finds the next black pixel at or after it). §2.1.3:
/// paths enclosing fewer than `despeckle` pixels are dropped from the
/// output — but they're still removed from the bitmap, same as any other
/// path, so they don't get traced again.
pub fn decompose(bitmap: &Bitmap, params: &TraceParams) -> Vec<TPath> {
    let orig = bitmap.clone();
    let mut work = bitmap.clone();
    let mut out = Vec::new();
    let mut y = 0usize;
    let mut x = 0usize;
    loop {
        if y >= work.height {
            break;
        }
        let Some(found_x) = (x..work.width).find(|&xx| work.get(xx as i64, y as i64)) else {
            y += 1;
            x = 0;
            continue;
        };
        x = found_x;
        let sign = if orig.get(x as i64, y as i64) { 1 } else { -1 };
        let pts = trace_one(&work, &orig, x, y, sign, params.turn_policy);
        let area = area_and_xor(&mut work, &pts);
        if area >= params.despeckle {
            out.push(TPath { pts, sign, area });
        }
    }
    out
}

// ---------------------------------------------------------------------------
// 2. optimal polygon (§2.2)
// ---------------------------------------------------------------------------

fn cross_i(a: [i64; 2], b: [i64; 2]) -> i64 {
    a[0] * b[1] - a[1] * b[0]
}

/// `cross(ref, q) / (|q| * |ref|)` — used only to rank the 4 candidate
/// corners by angle around `ref` (see [`extreme_corner`]); not a unit
/// value worth naming on its own.
fn corner_key(ref_: [i64; 2], q: [i64; 2]) -> f64 {
    let cross = cross_i(ref_, q) as f64;
    let hq = ((q[0] * q[0] + q[1] * q[1]) as f64).sqrt();
    let href = ((ref_[0] * ref_[0] + ref_[1] * ref_[1]) as f64).sqrt();
    cross / (hq * href)
}

/// The most-clockwise (`want_min`) or most-counter-clockwise corner of the
/// 4 candidates, by [`corner_key`]. A manual loop with strict `<`/`>`
/// (not `Iterator::min_by`/`max_by_key`, which would need to decide what
/// `NaN` compares as) so this matches Python's `min`/`max` semantics
/// exactly, including on the one geometrically-possible `q = (0, 0)` input
/// where `corner_key` is `0.0 / 0.0 = NaN`: a `NaN` key never satisfies a
/// strict `<` or `>`, so it never replaces the current best and never
/// becomes the best except by being first — exactly how Python's `min`/
/// `max` behave on a `NaN` key too.
fn extreme_corner(corners: &[[i64; 2]; 4], ref_: [i64; 2], want_min: bool) -> [i64; 2] {
    let mut best = corners[0];
    let mut best_key = corner_key(ref_, best);
    for &q in &corners[1..] {
        let key = corner_key(ref_, q);
        let better = if want_min {
            key < best_key
        } else {
            key > best_key
        };
        if better {
            best = q;
            best_key = key;
        }
    }
    best
}

/// `A[i]` = the largest unwrapped `k` such that, for every `i < j < k'`
/// with `k' <= k`, the direction `v_k' - v_i` stays inside the cone (seen
/// from `v_i`) of every unit square around `v_j` with `i < j < k'` — see
/// `TRACE_SPEC.md`'s "Straightness" for the derivation. Also stops once
/// all 4 edge directions have appeared in `i..k`.
fn anchored_reach(pts: &[[i64; 2]]) -> Vec<i64> {
    let n = pts.len();
    let mut v = Vec::with_capacity(2 * n + 1);
    v.extend_from_slice(pts);
    v.extend_from_slice(pts);
    v.push(pts[0]);

    let mut a = vec![0i64; n];
    for (i, slot) in a.iter_mut().enumerate() {
        let vi = v[i];
        let mut lo: Option<[i64; 2]> = None;
        let mut hi: Option<[i64; 2]> = None;
        let mut dirs: std::collections::HashSet<[i64; 2]> = std::collections::HashSet::new();
        let mut k = i;
        loop {
            let e = [v[k + 1][0] - v[k][0], v[k + 1][1] - v[k][1]];
            dirs.insert(e);
            if dirs.len() == 4 {
                break;
            }
            let k1 = k + 1;
            let d = [v[k1][0] - vi[0], v[k1][1] - vi[1]];
            if let (Some(lo_v), Some(hi_v)) = (lo, hi) {
                if cross_i(lo_v, d) < 0 || cross_i(hi_v, d) > 0 {
                    break;
                }
            }
            k = k1;
            if k - i >= n {
                break;
            }
            let c = [v[k][0] - vi[0], v[k][1] - vi[1]];
            if c[0].abs().max(c[1].abs()) > 1 {
                let corners = [
                    [c[0] - 1, c[1] - 1],
                    [c[0] - 1, c[1] + 1],
                    [c[0] + 1, c[1] - 1],
                    [c[0] + 1, c[1] + 1],
                ];
                let cl = extreme_corner(&corners, c, true);
                let ch = extreme_corner(&corners, c, false);
                if lo.is_none_or(|lo_v| cross_i(lo_v, cl) > 0) {
                    lo = Some(cl);
                }
                if hi.is_none_or(|hi_v| cross_i(hi_v, ch) < 0) {
                    hi = Some(ch);
                }
            }
        }
        *slot = k as i64;
    }
    a
}

/// `S[i]` = the largest `k` such that the subpath `v_i..v_k` is straight:
/// `A[i'] >= k` for every `i <= i' <= k - 2`.
fn straight_reach(pts: &[[i64; 2]]) -> Vec<i64> {
    let n = pts.len();
    let a = anchored_reach(pts);
    let mut s = vec![0i64; n];
    for i in 0..n {
        let mut k = a[i];
        let mut ip = i + 1;
        while (ip as i64) <= k - 2 {
            let idx = ip % n;
            k = k.min(a[idx] - idx as i64 + ip as i64);
            ip += 1;
        }
        s[i] = k;
    }
    s
}

/// Prefix sums over the unwrapped path (indices `0..=2n`), coordinates
/// relative to `v0` [CHOICE: for precision] — lets [`penalty`] compute any
/// segment's penalty in O(1).
struct Prefix {
    v: Vec<[f64; 2]>,
    sx: Vec<f64>,
    sy: Vec<f64>,
    sxx: Vec<f64>,
    sxy: Vec<f64>,
    syy: Vec<f64>,
}

fn build_prefix(pts: &[[i64; 2]]) -> Prefix {
    let p0 = pts[0];
    let v: Vec<[f64; 2]> = pts
        .iter()
        .chain(pts.iter())
        .chain(std::iter::once(&pts[0]))
        .map(|p| [(p[0] - p0[0]) as f64, (p[1] - p0[1]) as f64])
        .collect();
    let cumsum = |f: fn([f64; 2]) -> f64| -> Vec<f64> {
        let mut out = Vec::with_capacity(v.len() + 1);
        out.push(0.0);
        let mut acc = 0.0;
        for &p in &v {
            acc += f(p);
            out.push(acc);
        }
        out
    };
    let sx = cumsum(|p| p[0]);
    let sy = cumsum(|p| p[1]);
    let sxx = cumsum(|p| p[0] * p[0]);
    let sxy = cumsum(|p| p[0] * p[1]);
    let syy = cumsum(|p| p[1] * p[1]);
    Prefix {
        v,
        sx,
        sy,
        sxx,
        sxy,
        syy,
    }
}

/// §2.2.3: `P(i, j) = sqrt(c x^2 + 2 b x y + a y^2)` for the segment
/// `v_i -> v_j` (unwrapped indices into [`Prefix`]) — `a`/`b`/`c` are the
/// segment's second-moment-about-its-own-mean terms; ported exactly as
/// `trace_reference.py`'s `penalties` pairs them with `x`/`y` (`c` with
/// `x^2`, `a` with `y^2`), not swapped back to the more expected `a` with
/// `x^2` pairing.
fn penalty(prefix: &Prefix, i: usize, j: usize) -> f64 {
    let cnt = (j - i + 1) as f64;
    let ex = (prefix.sx[j + 1] - prefix.sx[i]) / cnt;
    let ey = (prefix.sy[j + 1] - prefix.sy[i]) / cnt;
    let exx = (prefix.sxx[j + 1] - prefix.sxx[i]) / cnt;
    let exy = (prefix.sxy[j + 1] - prefix.sxy[i]) / cnt;
    let eyy = (prefix.syy[j + 1] - prefix.syy[i]) / cnt;
    let x = prefix.v[j][0] - prefix.v[i][0];
    let y = prefix.v[j][1] - prefix.v[i][1];
    let xm = (prefix.v[i][0] + prefix.v[j][0]) / 2.0;
    let ym = (prefix.v[i][1] + prefix.v[j][1]) / 2.0;
    let a = exx - 2.0 * xm * ex + xm * xm;
    let b = exy - xm * ey - ym * ex + xm * ym;
    let c = eyy - 2.0 * ym * ey + ym * ym;
    (c * x * x + 2.0 * b * x * y + a * y * y).max(0.0).sqrt()
}

/// Python's `round()`: nearest integer, ties to even — not Rust's
/// `f64::round()` (ties away from zero). Only matters when
/// `optimal_polygon`'s own start-subsampling lands exactly on a half
/// integer, but a silent away-from-zero rounding there would pick a
/// different (still valid, but not golden-matching) start candidate.
fn python_round(x: f64) -> i64 {
    let floor = x.floor();
    let diff = x - floor;
    let floor_i = floor as i64;
    match diff.partial_cmp(&0.5) {
        Some(std::cmp::Ordering::Less) => floor_i,
        Some(std::cmp::Ordering::Greater) => floor_i + 1,
        _ => {
            if floor_i % 2 == 0 {
                floor_i
            } else {
                floor_i + 1
            }
        }
    }
}

/// [2.2.2-2.2.4] The optimal polygon: fewest straight segments, then
/// least total penalty. Segment `i -> j` is possible iff
/// `1 <= j - i <= n - 3` and the subpath `v_(i-1)..v_(j+1)` is straight
/// (`j + 1 <= S[i-1]`, unwrapped).
///
/// [CHOICE] cycle search: every polygon has a segment covering vertex 0,
/// so its start lies in `W = {i : i == 0 || i + reach(i) >= n}`
/// (`reach(i)` = longest possible segment from `i`). If `|W| >
/// max_starts`, subsample evenly. For each candidate start, a forward DP
/// over unwrapped indices relaxes only on strictly better
/// `(segment count, penalty)`; ties keep the first-tried start.
///
/// Returns polygon vertex indices (into `pts`, `mod n`) in path order,
/// starting with the winning start.
pub fn optimal_polygon(pts: &[[i64; 2]], params: &TraceParams) -> Vec<usize> {
    let n = pts.len();
    let s_arr = straight_reach(pts);
    let mut reach = vec![0i64; n];
    for (i, slot) in reach.iter_mut().enumerate() {
        let im1 = (i + n - 1) % n;
        *slot = (s_arr[im1] - im1 as i64 - 2).min(n as i64 - 3).max(1);
    }
    let prefix = build_prefix(pts);

    let mut starts: Vec<usize> = (0..n)
        .filter(|&i| i == 0 || (i as i64 + reach[i]) >= n as i64)
        .collect();
    if starts.len() > params.max_starts {
        let len_minus1 = (starts.len() - 1) as f64;
        let denom = (params.max_starts - 1) as f64;
        let mut picked: std::collections::BTreeSet<usize> = std::collections::BTreeSet::new();
        for k in 0..params.max_starts {
            let idx = python_round(k as f64 * len_minus1 / denom) as usize;
            picked.insert(starts[idx]);
        }
        starts = picked.into_iter().collect();
    }

    const UNREACHED: i64 = 1 << 30;
    let mut best: Option<((i64, f64), Vec<usize>)> = None;
    for &s in &starts {
        let mut cnt = vec![UNREACHED; n + 1];
        let mut pen = vec![f64::INFINITY; n + 1];
        let mut prv = vec![-1i64; n + 1];
        cnt[0] = 0;
        pen[0] = 0.0;
        for o in 0..n {
            if cnt[o] >= UNREACHED {
                continue;
            }
            let i = s + o;
            let r = reach[i % n] as usize;
            let hi_off = (o + r).min(n);
            if o + 1 > hi_off {
                continue;
            }
            for off in (o + 1)..=hi_off {
                let j = s + off;
                let p = penalty(&prefix, i, j);
                let nc = cnt[o] + 1;
                let npen = pen[o] + p;
                if nc < cnt[off] || (nc == cnt[off] && npen < pen[off]) {
                    cnt[off] = nc;
                    pen[off] = npen;
                    prv[off] = o as i64;
                }
            }
        }
        if cnt[n] >= UNREACHED {
            continue;
        }
        let key = (cnt[n], pen[n]);
        let is_better = match &best {
            None => true,
            Some((best_key, _)) => key < *best_key,
        };
        if is_better {
            let mut seq = Vec::new();
            let mut o = n as i64;
            while o > 0 {
                o = prv[o as usize];
                seq.push(((s as i64 + o) % n as i64) as usize);
            }
            seq.reverse();
            best = Some((key, seq));
        }
    }
    best.expect("optimal_polygon: every closed boundary has at least one valid start")
        .1
}

// ---------------------------------------------------------------------------
// 3. vertex adjustment (§2.3.1)
// ---------------------------------------------------------------------------

fn det2(m: [[f64; 2]; 2]) -> f64 {
    m[0][0] * m[1][1] - m[0][1] * m[1][0]
}

fn solve2(m: [[f64; 2]; 2], r: [f64; 2]) -> [f64; 2] {
    let d = det2(m);
    [
        (r[0] * m[1][1] - r[1] * m[0][1]) / d,
        (m[0][0] * r[1] - m[1][0] * r[0]) / d,
    ]
}

/// A fitted edge line (or, reused in Stage 4/5 as `L_i`): unit normal and
/// offset, `{z : normal . z == offset}`.
type Line = ([f64; 2], f64);

/// Best-fit line through `points`: centroid + unit normal, where the
/// normal is the edge line's own direction rotated 90° from the
/// eigenvector of the *larger* eigenvalue of the points' 2x2 covariance
/// matrix `[[a, b], [b, c]]` (the direction the points are most spread
/// out along). Closed-form 2x2 eigendecomposition rather than a general
/// solver (`trace_reference.py` uses `numpy.linalg.eigh`): for a
/// non-degenerate 2x2 symmetric matrix the eigenvector for the larger
/// root `lambda` solves `(a - lambda) x + b y = 0`, satisfied by
/// `(x, y) = (b, lambda - a)` whenever `b != 0`; the `b == 0` branch picks
/// the axis belonging to the larger diagonal entry directly. Returns
/// `(normal, offset)` with the line `{z : normal . z == offset}`.
///
/// Unlike `numpy.linalg.eigh`, this doesn't try to match any particular
/// *sign* convention for the normal, and that's fine: every caller here
/// only ever uses a line as the paired `(normal, offset)` returned
/// together, and negating both at once describes the identical line
/// (`normal . z == offset` and `-normal . z == -offset` are the same
/// constraint) — so whichever sign this picks, the quadratic-minimization
/// math in [`min_quad_on_square`] comes out identical to the Python
/// reference's own choice. A genuinely *different* (not just sign-flipped)
/// normal would only arise from an equal-eigenvalue (isotropic) point set,
/// which can't happen here: every edge is a run of at least 2 distinct
/// boundary vertices, whose covariance matrix always has one strictly
/// larger eigenvalue (along the run's own direction).
fn fit_line(points: &[[f64; 2]]) -> Line {
    let n = points.len() as f64;
    let mx = points.iter().map(|p| p[0]).sum::<f64>() / n;
    let my = points.iter().map(|p| p[1]).sum::<f64>() / n;
    let a = points.iter().map(|p| (p[0] - mx).powi(2)).sum::<f64>() / n;
    let b = points
        .iter()
        .map(|p| (p[0] - mx) * (p[1] - my))
        .sum::<f64>()
        / n;
    let c = points.iter().map(|p| (p[1] - my).powi(2)).sum::<f64>() / n;

    let d = if b.abs() > 1e-15 {
        let half_diff = (a - c) / 2.0;
        let lambda_max = (a + c) / 2.0 + (half_diff * half_diff + b * b).sqrt();
        let (vx, vy) = (b, lambda_max - a);
        let len = (vx * vx + vy * vy).sqrt();
        [vx / len, vy / len]
    } else if a >= c {
        [1.0, 0.0]
    } else {
        [0.0, 1.0]
    };
    let nrm = [-d[1], d[0]];
    let offset = nrm[0] * mx + nrm[1] * my;
    (nrm, offset)
}

/// `(M, r, k0)` for `sum (normal . z - offset)^2` over `lines`, expanded
/// into the quadratic form `z^T M z - 2 r^T z + k0` that
/// [`min_quad_on_square`] minimises.
fn quad_from_lines(lines: &[Line; 2]) -> ([[f64; 2]; 2], [f64; 2], f64) {
    let mut m = [[0.0; 2]; 2];
    let mut r = [0.0; 2];
    let mut k0 = 0.0;
    for &(nrm, c) in lines {
        m[0][0] += nrm[0] * nrm[0];
        m[0][1] += nrm[0] * nrm[1];
        m[1][0] += nrm[1] * nrm[0];
        m[1][1] += nrm[1] * nrm[1];
        r[0] += nrm[0] * c;
        r[1] += nrm[1] * c;
        k0 += c * c;
    }
    (m, r, k0)
}

fn eval_quad(m: [[f64; 2]; 2], r: [f64; 2], k0: f64, z: [f64; 2]) -> f64 {
    let mz = [
        m[0][0] * z[0] + m[0][1] * z[1],
        m[1][0] * z[0] + m[1][1] * z[1],
    ];
    (z[0] * mz[0] + z[1] * mz[1]) - 2.0 * (r[0] * z[0] + r[1] * z[1]) + k0
}

/// Minimises `sum (normal . z - offset)^2` over the two `lines`, within
/// `|z - ctr|_inf <= 0.5`. The unconstrained minimum if it lands inside
/// that square; otherwise the best of the 4 edge-clipped candidates
/// (`x = lo`, `x = hi`, `y = lo`, `y = hi`, in that order — ties keep the
/// first, matching Python's `min()`).
fn min_quad_on_square(lines: &[Line; 2], ctr: [f64; 2]) -> [f64; 2] {
    const H: f64 = 0.5;
    let (m, r, k0) = quad_from_lines(lines);
    let f = |z: [f64; 2]| eval_quad(m, r, k0, z);
    let lo = [ctr[0] - H, ctr[1] - H];
    let hi = [ctr[0] + H, ctr[1] + H];

    if det2(m).abs() > 1e-12 {
        let z = solve2(m, r);
        if z[0] >= lo[0] - 1e-12
            && z[1] >= lo[1] - 1e-12
            && z[0] <= hi[0] + 1e-12
            && z[1] <= hi[1] + 1e-12
        {
            return z;
        }
    }

    let mut candidates = [[0.0; 2]; 4];
    let mut ci = 0;
    for ax in 0..2 {
        for &val in &[lo[ax], hi[ax]] {
            let o = 1 - ax;
            let t_raw = if m[o][o] > 1e-15 {
                (r[o] - m[o][ax] * val) / m[o][o]
            } else {
                ctr[o]
            };
            let t = t_raw.clamp(lo[o], hi[o]);
            let mut z = [0.0; 2];
            z[ax] = val;
            z[o] = t;
            candidates[ci] = z;
            ci += 1;
        }
    }
    let mut best = candidates[0];
    let mut best_f = f(best);
    for &z in &candidates[1..] {
        let fz = f(z);
        if fz < best_f {
            best = z;
            best_f = fz;
        }
    }
    best
}

/// Best-fit line for each polygon edge `k -> k+1` (cyclic), fit through
/// the path points `v_(i_k)..v_(i_(k+1))` inclusive — shared by
/// [`adjust_vertices`] and (in tests) by the near-tie check described on
/// [`min_quad_on_square`]'s own test.
fn fit_edge_lines(pts: &[[i64; 2]], poly: &[usize]) -> Vec<Line> {
    let n = pts.len();
    let m = poly.len();
    (0..m)
        .map(|k| {
            let i = poly[k];
            let j = poly[(k + 1) % m];
            let l = (j + n - i) % n;
            let edge_pts: Vec<[f64; 2]> = (0..=l)
                .map(|t| {
                    let idx = (i + t) % n;
                    [pts[idx][0] as f64, pts[idx][1] as f64]
                })
                .collect();
            fit_line(&edge_pts)
        })
        .collect()
}

/// §2.3.1: `a_k` for each polygon vertex — minimises the squared
/// distances to the best-fit lines of its two neighbouring edges, within
/// max-distance 1/2 of the original vertex `v_(i_k)`.
pub fn adjust_vertices(pts: &[[i64; 2]], poly: &[usize]) -> Vec<[f64; 2]> {
    let m = poly.len();
    let lines = fit_edge_lines(pts, poly);
    (0..m)
        .map(|k| {
            let prev = lines[(k + m - 1) % m];
            let cur = lines[k];
            let ctr = [pts[poly[k]][0] as f64, pts[poly[k]][1] as f64];
            min_quad_on_square(&[prev, cur], ctr)
        })
        .collect()
}

// ---------------------------------------------------------------------------
// 4. smoothing and corners (§2.3.3)
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SegKind {
    Curve,
    Corner,
}

/// One output segment from `b_(i-1)` to `b_i`, around polygon vertex
/// `vertex`. For a corner, `c1 == c2 == a_i` (the corner point itself);
/// for a curve, `c1`/`c2` are the cubic's own control points.
#[derive(Debug, Clone, Copy)]
pub struct Seg {
    pub kind: SegKind,
    pub p0: [f64; 2],
    pub c1: [f64; 2],
    pub c2: [f64; 2],
    pub p1: [f64; 2],
    /// The *raw* alpha (before the `[0.55, 1]` clamp) — even for a
    /// corner, where it's only ever used to have decided `kind`, not to
    /// build `c1`/`c2`.
    pub alpha: f64,
    pub vertex: usize,
}

fn sub(a: [f64; 2], b: [f64; 2]) -> [f64; 2] {
    [a[0] - b[0], a[1] - b[1]]
}

fn dot(a: [f64; 2], b: [f64; 2]) -> f64 {
    a[0] * b[0] + a[1] * b[1]
}

fn lerp_toward(from: [f64; 2], to: [f64; 2], t: f64) -> [f64; 2] {
    [
        from[0] + t * (to[0] - from[0]),
        from[1] + t * (to[1] - from[1]),
    ]
}

/// §2.3.3: midpoints `b_i = (a_i + a_(i+1)) / 2`, then per vertex `a_i`
/// (chord `b_(i-1) b_i`): `d` = distance from `a_i` to the chord; `h =
/// 0.5 (|n_x| + |n_y|)` is how far the unit square around `a_i` reaches
/// toward it (`n` = the chord's own unit normal, oriented toward `a_i`);
/// `alpha = 4/3 (1 - h/d)` — `[CHOICE] d < 1e-12` (collinear) `-> alpha =
/// 4/3`. `alpha > alpha_max` (or `alpha_max < 0`) makes it a corner
/// (straight lines `b_(i-1) -> a_i -> b_i`); otherwise a curve with alpha
/// clamped to `[0.55, 1]`: `z1 = b_(i-1) + alpha (a_i - b_(i-1))`,
/// `z2 = b_i + alpha (a_i - b_i)`.
///
/// Returns the segments, each vertex's own `L_i` (unit normal toward
/// `a_i`, offset — the line parallel to the chord, touching the unit
/// square) for Stage 5, and the midpoints `B` themselves.
pub fn smooth(a: &[[f64; 2]], params: &TraceParams) -> (Vec<Seg>, Vec<Line>, Vec<[f64; 2]>) {
    let m = a.len();
    let b: Vec<[f64; 2]> = (0..m)
        .map(|i| {
            let next = a[(i + 1) % m];
            [(a[i][0] + next[0]) / 2.0, (a[i][1] + next[1]) / 2.0]
        })
        .collect();

    let mut segs = Vec::with_capacity(m);
    let mut ls = Vec::with_capacity(m);
    for i in 0..m {
        let b0 = b[(i + m - 1) % m];
        let ai = a[i];
        let b1 = b[i];
        let chord = sub(b1, b0);
        let chord_len = (chord[0] * chord[0] + chord[1] * chord[1]).sqrt();
        let mut nrm = if chord_len < 1e-12 {
            [0.0, 1.0]
        } else {
            [-chord[1] / chord_len, chord[0] / chord_len]
        };
        let mut d = dot(nrm, sub(ai, b0));
        if d < 0.0 {
            nrm = [-nrm[0], -nrm[1]];
            d = -d;
        }
        let h = 0.5 * (nrm[0].abs() + nrm[1].abs());
        ls.push((nrm, dot(nrm, ai) - h));

        let alpha = if d < 1e-12 {
            4.0 / 3.0
        } else {
            4.0 / 3.0 * (1.0 - h / d)
        };
        if params.alpha_max < 0.0 || alpha > params.alpha_max {
            segs.push(Seg {
                kind: SegKind::Corner,
                p0: b0,
                c1: ai,
                c2: ai,
                p1: b1,
                alpha,
                vertex: i,
            });
        } else {
            let al = alpha.clamp(0.55, 1.0);
            segs.push(Seg {
                kind: SegKind::Curve,
                p0: b0,
                c1: lerp_toward(b0, ai, al),
                c2: lerp_toward(b1, ai, al),
                p1: b1,
                alpha,
                vertex: i,
            });
        }
    }
    (segs, ls, b)
}

// ---------------------------------------------------------------------------
// 5. curve optimization (§2.4)
// ---------------------------------------------------------------------------

fn cross_f(a: [f64; 2], b: [f64; 2]) -> f64 {
    a[0] * b[1] - a[1] * b[0]
}

fn bez(c: &[[f64; 2]; 4], t: f64) -> [f64; 2] {
    let mt = 1.0 - t;
    let (w0, w1, w2, w3) = (mt * mt * mt, 3.0 * mt * mt * t, 3.0 * mt * t * t, t * t * t);
    [
        w0 * c[0][0] + w1 * c[1][0] + w2 * c[2][0] + w3 * c[3][0],
        w0 * c[0][1] + w1 * c[1][1] + w2 * c[2][1] + w3 * c[3][1],
    ]
}

fn bezd(c: &[[f64; 2]; 4], t: f64) -> [f64; 2] {
    let mt = 1.0 - t;
    let (w0, w1, w2) = (3.0 * mt * mt, 6.0 * mt * t, 3.0 * t * t);
    [
        w0 * (c[1][0] - c[0][0]) + w1 * (c[2][0] - c[1][0]) + w2 * (c[3][0] - c[2][0]),
        w0 * (c[1][1] - c[0][1]) + w1 * (c[2][1] - c[1][1]) + w2 * (c[3][1] - c[2][1]),
    ]
}

/// Signed area integral of `(x dy - y dx) / 2` along a cubic — 3-point
/// Gauss-Legendre is exact here, since the integrand is degree 5.
fn area_curve(c: &[[f64; 2]; 4]) -> f64 {
    let sqrt_3_5 = (3.0_f64 / 5.0).sqrt();
    let gl3 = [
        (-sqrt_3_5, 5.0 / 9.0),
        (0.0, 8.0 / 9.0),
        (sqrt_3_5, 5.0 / 9.0),
    ];
    let mut s = 0.0;
    for (u, w) in gl3 {
        let t = 0.5 * (u + 1.0);
        let p = bez(c, t);
        let d = bezd(c, t);
        s += w * 0.5 * (p[0] * d[1] - p[1] * d[0]);
    }
    0.5 * s
}

/// `t` in `[0, 1]` where `B'(t)` is parallel to `u`: solve
/// `cross(B'(t), u) = 0` (quadratic in `t`). [CHOICE] if several roots are
/// in range, the one closest to `0.5`.
fn tangent_t(c: &[[f64; 2]; 4], u: [f64; 2]) -> Option<f64> {
    let q0 = cross_f(sub(c[1], c[0]), u);
    let q1 = cross_f(sub(c[2], c[1]), u);
    let q2 = cross_f(sub(c[3], c[2]), u);
    let a = q0 - 2.0 * q1 + q2;
    let b = 2.0 * (q1 - q0);
    let c0 = q0;
    let mut roots: Vec<f64> = Vec::new();
    if a.abs() < 1e-14 {
        if b.abs() > 1e-14 {
            roots.push(-c0 / b);
        }
    } else {
        let disc = b * b - 4.0 * a * c0;
        if disc >= 0.0 {
            let sq = disc.sqrt();
            roots.push((-b + sq) / (2.0 * a));
            roots.push((-b - sq) / (2.0 * a));
        }
    }
    roots.retain(|&t| (-1e-9..=1.0 + 1e-9).contains(&t));
    if roots.is_empty() {
        return None;
    }
    // Manual loop with strict `<` (not `min_by_key`, which would need a
    // `NaN`/incomparable-`Ordering` story that doesn't arise here but
    // isn't worth relying on) — matches Python's `min(key=...)`: first
    // element wins ties.
    let mut best = roots[0];
    let mut best_key = (best - 0.5).abs();
    for &t in &roots[1..] {
        let key = (t - 0.5).abs();
        if key < best_key {
            best = t;
            best_key = key;
        }
    }
    Some(best.clamp(0.0, 1.0))
}

/// Tries to replace the run of `j - i` consecutive curve segments starting
/// at (unwrapped) index `i` with one Bezier. `None` if it can't (the
/// chord endpoints' own tangent lines don't meet, the implied area ratio
/// has no valid root, or any tolerance check below fails); otherwise the
/// joined segment and its penalty (sum of squared tolerance-check
/// distances).
///
/// Construction: `O` = intersection of the lines `b0 -> a_first` and
/// `a_last -> bn`; `alpha` is chosen so the joined curve encloses the same
/// area as the original run (solving `(3/10)(4 alpha - alpha^2) = area /
/// triangle(b0, O, bn)`, rejecting a negative root). Then every interior
/// polygon edge's own tangent-parallel point must land within `eps` of
/// that edge (and project inside it), and every original chord's own
/// tangent-parallel point must land on the correct side of that chord's
/// `L_i` (within `eps`).
fn try_join(
    segs: &[Seg],
    ls: &[Line],
    a: &[[f64; 2]],
    i: usize,
    j: usize,
    eps: f64,
) -> Option<(f64, Seg)> {
    let m = segs.len();
    let run: Vec<usize> = (0..(j - i)).map(|t| (i + t) % m).collect();
    let b0 = segs[run[0]].p0;
    let bn = segs[*run.last().expect("run is non-empty: j > i")].p1;
    let a_first = a[segs[run[0]].vertex];
    let a_last = a[segs[*run.last().expect("run is non-empty: j > i")].vertex];

    let d0 = sub(a_first, b0);
    let d1 = sub(bn, a_last);
    let den = cross_f(d0, d1);
    if den.abs() < 1e-12 {
        return None;
    }
    let t0 = cross_f(sub(a_last, b0), d1) / den;
    let o_pt = [b0[0] + t0 * d0[0], b0[1] + t0 * d0[1]];

    let mut area: f64 = run
        .iter()
        .map(|&r| {
            let s = &segs[r];
            area_curve(&[s.p0, s.c1, s.c2, s.p1])
        })
        .sum();
    area += 0.5 * cross_f(bn, b0);
    let tri = 0.5 * (cross_f(b0, o_pt) + cross_f(o_pt, bn) + cross_f(bn, b0));
    if tri.abs() < 1e-12 {
        return None;
    }
    let r_ratio = area / tri;
    let disc = 4.0 - 10.0 * r_ratio / 3.0;
    if disc < 0.0 {
        return None;
    }
    let alpha = 2.0 - disc.sqrt();
    let c = [
        b0,
        [
            b0[0] + alpha * (o_pt[0] - b0[0]),
            b0[1] + alpha * (o_pt[1] - b0[1]),
        ],
        [
            bn[0] + alpha * (o_pt[0] - bn[0]),
            bn[1] + alpha * (o_pt[1] - bn[1]),
        ],
        bn,
    ];

    let mut pen = 0.0;
    for t in 0..(run.len().saturating_sub(1)) {
        let ak = a[segs[run[t]].vertex];
        let ak1 = a[segs[run[t + 1]].vertex];
        let u = sub(ak1, ak);
        let tt = tangent_t(&c, u)?;
        let z = bez(&c, tt);
        let len = (u[0] * u[0] + u[1] * u[1]).sqrt();
        let proj = dot(sub(z, ak), u) / (len * len);
        let dist = cross_f(u, sub(z, ak)).abs() / len;
        if dist > eps || proj < 0.0 || proj > 1.0 {
            return None;
        }
        pen += dist * dist;
    }
    for &r in &run {
        let s = &segs[r];
        let u = sub(s.p1, s.p0);
        let tt = tangent_t(&c, u)?;
        let z = bez(&c, tt);
        let (nrm, off) = ls[r];
        let dd = dot(nrm, z) - off;
        if dd < -eps {
            return None;
        }
        pen += dd * dd;
    }
    Some((
        pen,
        Seg {
            kind: SegKind::Curve,
            p0: b0,
            c1: c[1],
            c2: c[2],
            p1: bn,
            alpha,
            vertex: segs[run[0]].vertex,
        },
    ))
}

fn convexity(s: &Seg, a: &[[f64; 2]]) -> i32 {
    let av = a[s.vertex];
    if cross_f(sub(av, s.p0), sub(s.p1, av)) > 0.0 {
        1
    } else {
        -1
    }
}

fn turn_angle(s: &Seg, a: &[[f64; 2]]) -> f64 {
    let av = a[s.vertex];
    let u = sub(av, s.p0);
    let v = sub(s.p1, av);
    cross_f(u, v).atan2(dot(u, v)).abs()
}

/// §2.4: a shortest path over segment boundaries — edge `o -> o+1` (keep
/// `segs[order[o]]` as-is) is always free; edge `o -> e` is possible when
/// [`try_join`] can replace the run `order[o]..order[e-1]` (consecutive
/// curves only, same convexity, total turn `< 179°`). Lexicographic
/// `(segment count, penalty)`.
///
/// [CHOICE] cyclic start: the index of the first corner segment, or `0`
/// if there are none. Ties keep the earlier predecessor (matching
/// `optimal_polygon`'s own DP).
pub fn optimize(segs: &[Seg], ls: &[Line], a: &[[f64; 2]], params: &TraceParams) -> Vec<Seg> {
    let m = segs.len();
    if !params.optimize || m < 2 {
        return segs.to_vec();
    }
    let corners: Vec<usize> = (0..m)
        .filter(|&k| segs[k].kind == SegKind::Corner)
        .collect();
    let s0 = corners.first().copied().unwrap_or(0);
    let order: Vec<usize> = (0..m).map(|k| (s0 + k) % m).collect();

    const UNREACHED: i64 = 1 << 30;
    let mut cnt = vec![UNREACHED; m + 1];
    let mut pen = vec![f64::INFINITY; m + 1];
    let mut prv = vec![-1i64; m + 1];
    let mut rep: Vec<Option<Seg>> = vec![None; m + 1];
    cnt[0] = 0;
    pen[0] = 0.0;

    for o in 0..m {
        if cnt[o] >= UNREACHED {
            continue;
        }
        if cnt[o] + 1 < cnt[o + 1] || (cnt[o] + 1 == cnt[o + 1] && pen[o] < pen[o + 1]) {
            cnt[o + 1] = cnt[o] + 1;
            pen[o + 1] = pen[o];
            prv[o + 1] = o as i64;
            rep[o + 1] = None;
        }
        let s_first = &segs[order[o]];
        if s_first.kind != SegKind::Curve {
            continue;
        }
        let conv = convexity(s_first, a);
        let mut turn = turn_angle(s_first, a);
        for e in (o + 2)..=m {
            let s_new = &segs[order[e - 1]];
            if s_new.kind != SegKind::Curve || convexity(s_new, a) != conv {
                break;
            }
            turn += turn_angle(s_new, a);
            if turn >= 179.0_f64.to_radians() {
                break;
            }
            let Some((p, sg)) = try_join(
                segs,
                ls,
                a,
                order[o],
                order[o] + (e - o),
                params.opt_tolerance,
            ) else {
                continue;
            };
            if cnt[o] + 1 < cnt[e] || (cnt[o] + 1 == cnt[e] && pen[o] + p < pen[e]) {
                cnt[e] = cnt[o] + 1;
                pen[e] = pen[o] + p;
                prv[e] = o as i64;
                rep[e] = Some(sg);
            }
        }
    }

    let mut out = Vec::with_capacity(m);
    let mut e = m;
    while e > 0 {
        let o = prv[e] as usize;
        out.push(rep[e].unwrap_or(segs[order[o]]));
        e = o;
    }
    out.reverse();
    out
}

// ---------------------------------------------------------------------------
// full pipeline + output (Stage 6)
// ---------------------------------------------------------------------------

/// One traced boundary's final output: its sign (`+1` filled, `-1` hole,
/// same as [`TPath::sign`]) and its final (post-[`optimize`]) segments.
#[derive(Debug, Clone)]
pub struct Contour {
    pub sign: i32,
    pub segs: Vec<Seg>,
}

/// The full pipeline, stages 0-5, for one image: threshold, decompose
/// every boundary, then fit/adjust/smooth/optimize each one in turn.
/// Returns the contours and the thresholded bitmap itself (handy for a
/// node's own fidelity check, same reasoning as `trace_reference.py`'s own
/// `trace` returning both).
pub fn trace(img: &image::DynamicImage, params: &TraceParams) -> (Vec<Contour>, Bitmap) {
    let bitmap = to_bitmap(img, params);
    let contours = decompose(&bitmap, params)
        .into_iter()
        .map(|tp| {
            let poly = optimal_polygon(&tp.pts, params);
            let adjusted = adjust_vertices(&tp.pts, &poly);
            let (segs, ls, _b) = smooth(&adjusted, params);
            let final_segs = optimize(&segs, &ls, &adjusted, params);
            Contour {
                sign: tp.sign,
                segs: final_segs,
            }
        })
        .collect();
    (contours, bitmap)
}

/// Path-spec point-kind classification (`PATH_NODE_SPEC.md`'s own rule —
/// the same formula `svg_import.rs`'s own `classify` uses, independently
/// re-derived here rather than shared, matching this module's own
/// "ground truth is its own reference script" convention): opposite
/// within 2°, plus equal length within 1%, is symmetric; opposite within
/// 2° but not equal length is smooth; a zero handle, or not opposite
/// within 2°, is a corner.
fn classify(h_in: [f64; 2], h_out: [f64; 2]) -> mc_core::PointKind {
    let li = (h_in[0] * h_in[0] + h_in[1] * h_in[1]).sqrt();
    let lo = (h_out[0] * h_out[0] + h_out[1] * h_out[1]).sqrt();
    if li < 1e-12 || lo < 1e-12 {
        return mc_core::PointKind::Corner;
    }
    let cosang = -(h_in[0] * h_out[0] + h_in[1] * h_out[1]) / (li * lo);
    if cosang < 2.0_f64.to_radians().cos() {
        return mc_core::PointKind::Corner;
    }
    if (li - lo).abs() <= 0.01 * li.max(lo) {
        mc_core::PointKind::Symmetric
    } else {
        mc_core::PointKind::Smooth
    }
}

/// One cubic (`is_line = false`) or straight (`is_line = true`) piece of a
/// contour's own boundary, before being folded into `mc_core::Point`s —
/// see [`contour_to_points`].
struct RawPiece {
    p0: [f64; 2],
    c1: [f64; 2],
    c2: [f64; 2],
    p1: [f64; 2],
    is_line: bool,
}

/// `(pos, h_in, h_out, kind)` for one Path-node point.
type RawPoint = ([f64; 2], [f64; 2], [f64; 2], mc_core::PointKind);

/// [CHOICE] Final segments -> Path-node points (pos, h_in, h_out, kind),
/// in pixel units. Each curve segment becomes one cubic piece between its
/// own `b` points; each corner segment becomes two straight pieces
/// through `a_i` (the corner point itself). A `b` point sitting between
/// two straight pieces (corner, corner) lies exactly on the polygon's own
/// edge, so it's redundant and dropped.
fn contour_to_points(segs: &[Seg], reverse: bool) -> Vec<RawPoint> {
    let mut raw: Vec<RawPiece> = Vec::with_capacity(segs.len() * 2);
    for s in segs {
        if s.kind == SegKind::Curve {
            raw.push(RawPiece {
                p0: s.p0,
                c1: s.c1,
                c2: s.c2,
                p1: s.p1,
                is_line: false,
            });
        } else {
            raw.push(RawPiece {
                p0: s.p0,
                c1: s.p0,
                c2: s.c1,
                p1: s.c1,
                is_line: true,
            });
            raw.push(RawPiece {
                p0: s.c1,
                c1: s.c1,
                c2: s.p1,
                p1: s.p1,
                is_line: true,
            });
        }
    }
    if reverse {
        raw = raw
            .into_iter()
            .rev()
            .map(|r| RawPiece {
                p0: r.p1,
                c1: r.c2,
                c2: r.c1,
                p1: r.p0,
                is_line: r.is_line,
            })
            .collect();
    }

    let n = raw.len();
    let mut pos = vec![[0.0; 2]; n];
    let mut h_out = vec![[0.0; 2]; n];
    let mut h_in = vec![[0.0; 2]; n];
    for (k, r) in raw.iter().enumerate() {
        pos[k] = r.p0;
        h_out[k] = if r.is_line {
            [0.0, 0.0]
        } else {
            sub(r.c1, r.p0)
        };
    }
    for k in 0..n {
        let r = &raw[k];
        h_in[(k + 1) % n] = if r.is_line {
            [0.0, 0.0]
        } else {
            sub(r.c2, r.p1)
        };
    }

    let mut keep = Vec::with_capacity(n);
    for k in 0..n {
        let prev_line = raw[(k + n - 1) % n].is_line;
        let next_line = raw[k].is_line;
        if prev_line && next_line && n > 3 {
            let a0 = raw[(k + n - 1) % n].p0;
            let b = raw[k].p0;
            let a1 = raw[k].p1;
            let chord = sub(a1, a0);
            // `hypot(...).powi(2)` rather than the equal-in-exact-math
            // `chord[0]*chord[0] + chord[1]*chord[1]` — a sqrt-then-square
            // round-trip rounds ever so slightly differently in f64, and
            // this feeds a strict `<` right at the collinearity threshold
            // `trace_reference.py` itself uses the same round-trip for.
            let hyp = (chord[0] * chord[0] + chord[1] * chord[1]).sqrt();
            let threshold = 1e-9 * (1.0 + hyp * hyp);
            if cross_f(sub(b, a0), sub(a1, b)).abs() < threshold {
                continue;
            }
        }
        keep.push(k);
    }

    keep.into_iter()
        .map(|k| (pos[k], h_in[k], h_out[k], classify(h_in[k], h_out[k])))
        .collect()
}

/// Stage 6: Path node data, the same shape `mc_core::Path` already uses
/// everywhere else in this app (SVG Import, the Path node's own `path`
/// param). Tile units = pixel / `max(width, height)`. Holes (`sign < 0`)
/// are reversed so filled regions and holes have opposite winding (works
/// with both nonzero and evenodd fill).
pub fn to_mc_path(contours: &[Contour], width: u32, height: u32, wrap: bool) -> mc_core::Path {
    let scale = 1.0 / f64::from(width.max(height));
    let subpaths = contours
        .iter()
        .map(|c| {
            let points = contour_to_points(&c.segs, c.sign < 0)
                .into_iter()
                .map(|(pos, h_in, h_out, kind)| mc_core::Point {
                    pos: [pos[0] * scale, pos[1] * scale],
                    h_in: [h_in[0] * scale, h_in[1] * scale],
                    h_out: [h_out[0] * scale, h_out[1] * scale],
                    kind,
                    width: 1.0,
                })
                .collect();
            mc_core::SubPath {
                points,
                closed: true,
            }
        })
        .collect();
    mc_core::Path { subpaths, wrap }
}

/// A valid, reasonably compact (not byte-identical to
/// `trace_reference.py`'s own `%g`-style formatting — this module's own
/// test re-parses both and compares geometry within tolerance instead,
/// per `TRACE_SPEC.md`'s own "SVG: text identical after parse + 1e-3
/// compare") decimal, rounded to 3 places.
fn fmt_svg_number(v: f64) -> String {
    // `python_round` (ties to even), not `f64::round` (ties away from
    // zero) — Python's own `round(v, 3)` is a banker's round, and a
    // value landing exactly on a rounding boundary (the 4th decimal
    // exactly `5`) rounds differently under the two rules.
    let rounded = python_round(v * 1000.0) as f64 / 1000.0;
    let mut s = format!("{rounded:.3}");
    if s.contains('.') {
        while s.ends_with('0') {
            s.pop();
        }
        if s.ends_with('.') {
            s.pop();
        }
    }
    if s.is_empty() || s == "-0" {
        "0".to_string()
    } else {
        s
    }
}

/// A standalone SVG: one `<path fill-rule="evenodd">` covering every
/// contour, `viewBox="0 0 width height"` (pixel units, not tile units —
/// this is meant to be re-imported or opened directly, not fed straight
/// back into the graph).
pub fn to_svg(contours: &[Contour], width: u32, height: u32) -> String {
    let mut d = String::new();
    for c in contours {
        let reversed;
        let segs: &[Seg] = if c.sign < 0 {
            reversed = c
                .segs
                .iter()
                .rev()
                .map(|s| Seg {
                    kind: s.kind,
                    p0: s.p1,
                    c1: s.c2,
                    c2: s.c1,
                    p1: s.p0,
                    alpha: s.alpha,
                    vertex: s.vertex,
                })
                .collect::<Vec<_>>();
            &reversed
        } else {
            &c.segs
        };
        let Some(first) = segs.first() else {
            continue;
        };
        d.push('M');
        d.push_str(&fmt_svg_number(first.p0[0]));
        d.push(' ');
        d.push_str(&fmt_svg_number(first.p0[1]));
        for s in segs {
            if s.kind == SegKind::Curve {
                d.push('C');
                for (i, v) in [s.c1[0], s.c1[1], s.c2[0], s.c2[1], s.p1[0], s.p1[1]]
                    .into_iter()
                    .enumerate()
                {
                    if i > 0 {
                        d.push(' ');
                    }
                    d.push_str(&fmt_svg_number(v));
                }
            } else {
                d.push('L');
                d.push_str(&fmt_svg_number(s.c1[0]));
                d.push(' ');
                d.push_str(&fmt_svg_number(s.c1[1]));
                d.push('L');
                d.push_str(&fmt_svg_number(s.p1[0]));
                d.push(' ');
                d.push_str(&fmt_svg_number(s.p1[1]));
            }
        }
        d.push('Z');
    }
    format!(
        "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 {width} {height}\" width=\"{width}\" height=\"{height}\">\n\
         <path fill=\"#000\" fill-rule=\"evenodd\" d=\"{d}\"/>\n\
         </svg>\n"
    )
}

// ---------------------------------------------------------------------------
