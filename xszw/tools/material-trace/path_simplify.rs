// SPDX-License-Identifier: MIT OR Apache-2.0
//! Path Simplify — reduces a Path's own point count via Ramer-Douglas-
//! Peucker vertex decimation, independent of where the path came from
//! (hand-drawn, SVG Import, or Image Trace). Points marked
//! `PointKind::Corner` always survive regardless of Tolerance (the
//! owner's own call: a deliberate sharp corner shouldn't get silently
//! rounded off just because it's geometrically "redundant" within
//! tolerance) — the standard distance-to-chord test is overridden to
//! force a split at the first corner found whenever the plain test alone
//! would otherwise have left a range unsplit.
//!
//! A closed subpath has no natural start/end for the classic
//! open-polyline algorithm, so it's split first: an anchor (the
//! subpath's own first corner if it has one, else its first point —
//! always kept) and the point farthest from it (also always kept)
//! divide the loop into two open arcs, each independently run through
//! the same algorithm.
//!
//! Kept points retain their *original* position, handles, and kind
//! unchanged — no curve re-fitting. That's the cheapest, most
//! predictable approximation, and it keeps a moderately-simplified curve
//! looking like itself rather than going polygonal.

use crate::mc_core::{Path, Point, PointKind, SubPath};

fn sub(a: [f64; 2], b: [f64; 2]) -> [f64; 2] {
    [a[0] - b[0], a[1] - b[1]]
}

/// Perpendicular distance from `p` to the line through `a`/`b` — falls
/// back to plain point-to-point distance if `a` and `b` coincide (a
/// zero-length chord has no well-defined perpendicular).
fn perpendicular_distance(p: [f64; 2], a: [f64; 2], b: [f64; 2]) -> f64 {
    let ab = sub(b, a);
    let len = (ab[0] * ab[0] + ab[1] * ab[1]).sqrt();
    let ap = sub(p, a);
    if len < 1e-12 {
        return (ap[0] * ap[0] + ap[1] * ap[1]).sqrt();
    }
    (ab[0] * ap[1] - ab[1] * ap[0]).abs() / len
}

/// Ramer-Douglas-Peucker over `idx[lo..=hi]` (indices into `points`),
/// with `idx[lo]`/`idx[hi]` already marked kept by the caller. Splits at
/// the point farthest from the `idx[lo]`-`idx[hi]` chord when that
/// distance exceeds `tol`; otherwise, if any corner point lies in the
/// open range, splits there instead (forcing it to survive, with
/// preference for the corner farthest from the chord if there's more
/// than one) even though the plain distance test alone wouldn't have
/// kept anything.
fn dp_recurse(points: &[Point], idx: &[usize], lo: usize, hi: usize, tol: f64, keep: &mut [bool]) {
    if hi <= lo + 1 {
        return;
    }
    let a = points[idx[lo]].pos;
    let b = points[idx[hi]].pos;
    let mut max_dist = -1.0_f64;
    let mut max_at = lo + 1;
    let mut best_corner: Option<usize> = None;
    let mut best_corner_dist = -1.0_f64;
    for k in (lo + 1)..hi {
        let d = perpendicular_distance(points[idx[k]].pos, a, b);
        if d > max_dist {
            max_dist = d;
            max_at = k;
        }
        if points[idx[k]].kind == PointKind::Corner && d > best_corner_dist {
            best_corner_dist = d;
            best_corner = Some(k);
        }
    }
    let split = if max_dist > tol {
        max_at
    } else if let Some(k) = best_corner {
        k
    } else {
        return;
    };
    keep[idx[split]] = true;
    dp_recurse(points, idx, lo, split, tol, keep);
    dp_recurse(points, idx, split, hi, tol, keep);
}

/// Indices walking the ring from `from` to `to` inclusive, forward
/// (wrapping mod `n`) — one of the two arcs a closed subpath's anchor/far
/// split divides it into.
fn ring_range(from: usize, to: usize, n: usize) -> Vec<usize> {
    let mut out = Vec::new();
    let mut i = from;
    loop {
        out.push(i);
        if i == to {
            break;
        }
        i = (i + 1) % n;
    }
    out
}

fn keep_mask(sp: &SubPath, tolerance: f64) -> Vec<bool> {
    let n = sp.points.len();
    // Nothing meaningful to simplify below 4 points either way.
    if n <= 3 {
        return vec![true; n];
    }

    let mut keep = vec![false; n];
    if !sp.closed {
        keep[0] = true;
        keep[n - 1] = true;
        let idx: Vec<usize> = (0..n).collect();
        dp_recurse(&sp.points, &idx, 0, n - 1, tolerance, &mut keep);
        return keep;
    }

    let anchor = sp
        .points
        .iter()
        .position(|p| p.kind == PointKind::Corner)
        .unwrap_or(0);
    let mut far = (anchor + 1) % n;
    let mut far_dist = -1.0_f64;
    for i in 0..n {
        if i == anchor {
            continue;
        }
        let diff = sub(sp.points[i].pos, sp.points[anchor].pos);
        let d = (diff[0] * diff[0] + diff[1] * diff[1]).sqrt();
        if d > far_dist {
            far_dist = d;
            far = i;
        }
    }
    keep[anchor] = true;
    keep[far] = true;

    let arc1 = ring_range(anchor, far, n);
    dp_recurse(&sp.points, &arc1, 0, arc1.len() - 1, tolerance, &mut keep);
    let arc2 = ring_range(far, anchor, n);
    dp_recurse(&sp.points, &arc2, 0, arc2.len() - 1, tolerance, &mut keep);

    keep
}

/// Simplifies every subpath of `path` independently — see this module's
/// own doc comment for the algorithm.
pub fn simplify(path: &Path, tolerance: f64) -> Path {
    let subpaths = path
        .subpaths
        .iter()
        .map(|sp| {
            let keep = keep_mask(sp, tolerance);
            let points: Vec<Point> = sp
                .points
                .iter()
                .zip(keep)
                .filter_map(|(p, k)| k.then_some(*p))
                .collect();
            SubPath {
                points,
                closed: sp.closed,
            }
        })
        .collect();
    Path {
        subpaths,
        wrap: path.wrap,
    }
}
