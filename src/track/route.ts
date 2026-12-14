import { CatmullRomCurve3, Vector3 } from "three";
import { angle, clamp, wrap } from "../config/car";
const knots = [
  [0, 0],
  [0, -95],
  [0, -160],
  [26, -253],
  [108, -304],
  [220, -306],
  [304, -255],
  [367, -151],
  [469, -89],
  [514, -15],
  [490, 52],
  [422, 67],
  [350, 21],
  [278, 14],
  [224, 76],
  [234, 198],
  [199, 291],
  [119, 324],
  [37, 283],
  [0, 185],
  [0, 85],
];
export const width = 24;
const spline = new CatmullRomCurve3(
  knots.map(([x, z]) => new Vector3(x, 0, z)),
  true,
);
spline.arcLengthDivisions = 6000;
export const length = spline.getLength(),
  count = Math.ceil(length / 2),
  ds = length / count;
function sample(i: number) {
  const t = i / count,
    p = spline.getPointAt(t),
    v = spline.getTangentAt(t);
  return { x: p.x, z: p.z, h: Math.atan2(v.x, -v.z), k: 0 };
}
export const route = Array.from({ length: count }, (_, i) => sample(i));
const node = (i: number) => route[wrap(i, count)];
route.forEach(
  (p, i) => (p.k = angle(node(i + 4).h - node(i - 4).h) / (8 * ds)),
);
export function at(s: number, offset = 0) {
  const f = s / ds,
    i = Math.floor(f),
    a = node(i),
    b = node(i + 1),
    t = f - i,
    h = a.h + angle(b.h - a.h) * t;
  return {
    x: a.x + (b.x - a.x) * t + Math.cos(h) * offset,
    z: a.z + (b.z - a.z) * t + Math.sin(h) * offset,
    h,
    k: a.k + (b.k - a.k) * t,
  };
}
// Project onto nearby line segments to keep distances continuous across the seam.
export function project(x: number, z: number, near: number, r = 7) {
  let min = Infinity,
    s = near,
    off = 0;
  const mid = Math.floor(near / ds);
  for (let i = mid - r; i <= mid + r; i++) {
    const a = node(i),
      b = node(i + 1),
      dx = b.x - a.x,
      dz = b.z - a.z;
    const t = clamp(
      ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz),
      0,
      1,
    );
    const u = x - a.x - dx * t,
      v = z - a.z - dz * t,
      d = u * u + v * v;
    if (d < min) {
      min = d;
      s = (i + t) * ds;
      off = (v * dx - u * dz) / ds;
    }
  }
  return { s, off };
}
