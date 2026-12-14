export const dt = 1 / 120;
export const tune = {
  mass: 1350,
  wheelbase: 2.6,
  radius: 0.325,
  engine: 11.3,
  drag: 0.00123,
  rolling: 0.38,
  brake: 17,
  frontGrip: 17.8,
  rearGrip: 18.6,
  cornering: 10.5,
  steerRate: 8,
  steerLock: 0.56,
  handbrake: 3.5,
  driftGrip: 0.43,
  recovery: 2.1,
  turboForce: 9,
  boostSeconds: 4,
  recharge: 12,
  top: 220 / 3.6,
  boostTop: 280 / 3.6,
  idle: 900,
  redline: 8500,
  finalDrive: 4.1,
  gears: [3.64, 2.47, 1.86, 1.47, 1.22, 0.97],
  shiftDelay: 0.13,
};
export const clamp = (x: number, l = -1, h = 1) => Math.max(l, Math.min(x, h));
export const angle = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
export const approach = (x: number, y: number, f: number) =>
  x + (y - x) * Math.min(1, f);
export const wrap = (s: number, n: number) => ((s % n) + n) % n;
