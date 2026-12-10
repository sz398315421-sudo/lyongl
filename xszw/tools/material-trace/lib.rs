#![allow(dead_code)]
mod image_trace;
mod path_simplify;

mod image {
    pub struct DynamicImage<'a> {
        pub bytes: &'a [u8],
        pub width: u32,
        pub height: u32,
    }
    pub struct Pixel(pub [u8; 4]);
    impl DynamicImage<'_> {
        pub fn to_rgba8(&self) -> &Self { self }
        pub fn dimensions(&self) -> (u32, u32) { (self.width, self.height) }
        pub fn pixels(&self) -> impl Iterator<Item = Pixel> + '_ {
            self.bytes.chunks_exact(4).map(|p| Pixel([p[0], p[1], p[2], p[3]]))
        }
    }
}

mod mc_core {
    #[derive(Clone, Copy, PartialEq)]
    pub enum PointKind { Corner, Smooth, Symmetric }
    #[derive(Clone, Copy)]
    pub struct Point {
        pub pos: [f64; 2],
        pub h_in: [f64; 2],
        pub h_out: [f64; 2],
        pub kind: PointKind,
        pub width: f32,
    }
    #[derive(Clone)]
    pub struct SubPath { pub points: Vec<Point>, pub closed: bool }
    #[derive(Clone)]
    pub struct Path { pub subpaths: Vec<SubPath>, pub wrap: bool }
}

use std::cell::RefCell;
use image_trace::{TraceParams, TurnPolicy};
thread_local! {
    static INPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
    static OUTPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}
#[no_mangle]
pub extern "C" fn input(length: usize) -> *mut u8 {
    INPUT.with(|input| {
        let mut bytes = input.borrow_mut();
        bytes.resize(length.min(16 * 1024 * 1024), 0);
        bytes.as_mut_ptr()
    })
}

#[no_mangle]
pub extern "C" fn trace_image(width: u32, height: u32, threshold: f64, invert: u32,
    policy: u32, despeckle: u32, alpha_max: f64, optimize: u32, tolerance: f64) -> usize {
    OUTPUT.with(|output| {
        let mut out = output.borrow_mut();
        out.clear();
        INPUT.with(|input| {
            let bytes = input.borrow();
            if width == 0 || height == 0 || width > 2048 || height > 2048 || bytes.len() != width as usize * height as usize * 4 {
                return 0;
            }
            let params = TraceParams {
                threshold, invert: invert != 0, despeckle: i64::from(despeckle), alpha_max,
                optimize: optimize != 0, opt_tolerance: tolerance, max_starts: 16,
                turn_policy: match policy {
                    1 => TurnPolicy::Majority, 2 => TurnPolicy::Black, 3 => TurnPolicy::White,
                    4 => TurnPolicy::Left, 5 => TurnPolicy::Right, _ => TurnPolicy::Minority,
                },
            };
            let image = image::DynamicImage { bytes: &bytes, width, height };
            let (contours, _) = image_trace::trace(&image, &params);
            let path = image_trace::to_mc_path(&contours, width, height, true);
            write_path(&mut out, &path);
            out.len()
        })
    })
}

fn write_path(out: &mut Vec<u8>, path: &mc_core::Path) {
    out.push(u8::from(path.wrap));
    out.extend_from_slice(&(path.subpaths.len() as u32).to_le_bytes());
    for subpath in &path.subpaths {
        out.push(u8::from(subpath.closed));
        out.extend_from_slice(&(subpath.points.len() as u32).to_le_bytes());
        for point in &subpath.points {
            for v in point.pos.into_iter().chain(point.h_in).chain(point.h_out) {
                out.extend_from_slice(&v.to_le_bytes());
            }
            out.push(match point.kind { mc_core::PointKind::Corner => 0, mc_core::PointKind::Smooth => 1, mc_core::PointKind::Symmetric => 2 });
            out.extend_from_slice(&point.width.to_le_bytes());
        }
    }
}

fn read_path(input: &[u8]) -> Option<mc_core::Path> {
    let wrap = *input.first()? != 0;
    let count = u32::from_le_bytes(input.get(1..5)?.try_into().ok()?);
    let mut offset = 5;
    let mut subpaths = Vec::new();
    for _ in 0..count {
        let closed = *input.get(offset)? != 0;
        let size = u32::from_le_bytes(input.get(offset + 1..offset + 5)?.try_into().ok()?);
        offset += 5;
        let mut points = Vec::new();
        for _ in 0..size {
            let read_f64 = |i| input.get(offset + i..offset + i + 8)
                .and_then(|bytes| bytes.try_into().ok()).map(f64::from_le_bytes);
            let pos = [read_f64(0)?, read_f64(8)?];
            let h_in = [read_f64(16)?, read_f64(24)?];
            let h_out = [read_f64(32)?, read_f64(40)?];
            let kind = match *input.get(offset + 48)? {
                1 => mc_core::PointKind::Smooth, 2 => mc_core::PointKind::Symmetric,
                _ => mc_core::PointKind::Corner,
            };
            let width = f32::from_le_bytes(input.get(offset + 49..offset + 53)?.try_into().ok()?);
            points.push(mc_core::Point { pos, h_in, h_out, kind, width });
            offset += 53;
        }
        subpaths.push(mc_core::SubPath { points, closed });
    }
    Some(mc_core::Path { subpaths, wrap })
}

#[no_mangle]
pub extern "C" fn simplify_path(tolerance: f64) -> usize {
    let path = INPUT.with(|input| read_path(&input.borrow()));
    OUTPUT.with(|output| {
        let mut bytes = output.borrow_mut();
        bytes.clear();
        if let Some(path) = path {
            write_path(&mut bytes, &path_simplify::simplify(&path, tolerance));
        }
        bytes.len()
    })
}

#[no_mangle]
pub extern "C" fn output() -> *const u8 {
    OUTPUT.with(|output| output.borrow().as_ptr())
}
