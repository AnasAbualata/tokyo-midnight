import * as T from "three";
import { at, length, count, ds } from "../track/route";
import { Batch, random, texture, type Point } from "../rendering/mesh";
const warm = 0xffe6b5,
  steel = 0x8c8b91;
export const lightPeriod = length / 62;
export const brightness = (s: number) =>
  0.72 + 0.39 * Math.cos(((s + 10) / lightPeriod) * Math.PI) ** 6;
export function road(scene: T.Scene, halo: T.Texture) {
  const rand = random(43);
  const asphalt = texture(128, 128, (c) => {
    for (let i = 0; i < 16384; i++) {
      const v = 30 + Math.floor(rand() * 17);
      c.fillStyle = "rgb(" + v + "," + (v + 1) + "," + (v + 10) + ")";
      c.fillRect(i % 128, i >> 7, 1, 1);
    }
  });
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping;
  function point(s: number, x: number, y: number): Point {
    const p = at(s, x);
    return [p.x, y, p.z];
  }
  const glows = new Batch(),
    pools = new Batch();
  for (let start = 0; start < count; start += 48) {
    const base = new Batch(),
      edges = new Batch();
    for (let i = start; i < Math.min(count, start + 48); i++) {
      const a = i * ds,
        b = a + ds;
      const strip = (
        l: number,
        r: number,
        y: number,
        h: number,
        col: number,
        u = a,
        v = b,
      ) =>
        edges.quad(
          point(u, l, y),
          point(u, r, h),
          point(v, r, h),
          point(v, l, y),
          col,
        );
      const light = (s: number) =>
        0.66 + 0.48 * Math.cos(((s + 10) / lightPeriod) * Math.PI) ** 4;
      for (let j = -12; j < 12; j += 4) {
        base.quad(
          point(a, j, 0),
          point(a, j + 4, 0),
          point(b, j + 4, 0),
          point(b, j, 0),
          0xffffff,
        );
        const u = light(a),
          v = light(b);
        base.colors.splice(
          -18,
          18,
          ...[u, u, v, u, v, v].flatMap((f) => [f, f, f]),
        );
        base.uv.splice(-12, 12, 0, 0, 1, 0, 1, 0.5, 0, 0, 1, 0.5, 0, 0.5);
      }
      for (const d of [-1, 1]) {
        if (i % 6 < 3) strip(d * 3.56, d * 3.77, 0.011, 0.011, 0xd9d8cd);
        strip(d * 10.89, d * 11.08, 0.012, 0.012, 0xd7d6ce);
        strip(d * 11.87, d * 12, 0, 0.97, 0x656671);
        strip(d * 11.87, d * 11.93, 0.07, 0.36, 0x393a44);
        strip(d * 11.93, d * 11.93, 0.36, 0.97, 0x7a7b83);
        strip(d * 11.93, d * 12.72, 0.97, 0.97, 0xaaa8a8);
        strip(d * 12.72, d * 12.72, 0.96, -2, 0x464657);
        strip(d * 12.07, d * 12.07, 1.17, 1.31, 0x8e8e96);
        strip(d * 12.06, d * 12.29, 1.31, 1.31, 0xa7a5a1);
        if (i % 3 === 0)
          strip(d * 12.1, d * 12.1, 0.97, 1.21, steel, a, a + 0.14);
        if (i % 4 === 0)
          strip(d * 11.91, d * 11.91, 0.68, 0.81, 0xffac43, a, a + 0.22);
        if (i % 4 === 0)
          strip(d * 11.922, d * 11.922, 0.36, 0.97, 0x494a51, a, a + 0.055);
        if (Math.abs(at(a).k) > 0.01 && at(a).k * d < 0 && i % 4 === 0) {
          const P = (x: number, y: number) => point(a + x, 12.03 * d, y);
          edges.quad(
            P(-1, 1.34),
            P(1, 1.34),
            P(1, 2.36),
            P(-1, 2.36),
            0xece5d8,
          );
          for (const k of [-1, 0])
            for (const t of [-1, 1])
              edges.quad(
                point(a + k, 12 * d, 1.85 + t * 0.49),
                point(a + k + 0.49, 12 * d, 1.85 + t * 0.49),
                point(a + k + 1, 12 * d, 1.85),
                point(a + k + 0.5, 12 * d, 1.85),
                0xd72e21,
              );
        }
        if (i % 5 === 0 && rand() > 0.46) {
          const p = point(a, 16 * d, -0.6);
          edges.box(...p, 0.29, 4, 0.34, 0x252327);
          for (let j = 0; j < 6; j++)
            edges.tri(
              [p[0] - 2.1, 1, p[2] + rand()],
              [p[0] + 1.9, 1, p[2] + rand() * 2],
              [p[0] + rand() * 3 - 1.5, 1.3 + rand() * 1.7, p[2] + rand()],
              0x203733,
              rand() + 0.33,
            );
        }
      }
      if ((a >= 429 && a < 572) || (a >= 1334 && a <= 1356)) {
        strip(-14, 14, 6.4, 6.4, 0x38353c);
        strip(-14, 14, 8, 8, 0x49495a);
        if (i % 4 === 0)
          for (const d of [-1, 1]) strip(7 * d, 7.5 * d, 6.36, 6.36, warm);
        if (a < 572)
          for (const d of [-1, 1]) {
            strip(d * 12.8, d * 12.8, 0.95, 6.41, 0x4e4750);
            strip(d * 12.77, d * 12.77, 2, 2.35, 0xbd722e);
          }
      }
    }
    scene.add(base.mesh(asphalt), edges.mesh());
  }
  const furniture = new Batch();
  for (let i = 0; i < 62; i++)
    for (const d of [-1, 1]) {
      const s = i * lightPeriod - 10;
      if ((s > 425 && s < 575) || (s > 1325 && s < 1360)) continue;
      const arm = [
        [12.4, 0],
        [12.4, 6.8],
        [12.29, 7.52],
        [11.94, 8.03],
        [11.36, 8.43],
        [10.53, 8.59],
        [9.11, 8.62],
      ];
      for (let j = 1; j < arm.length; j++) {
        const [x, y] = arm[j - 1],
          [X, Y] = arm[j];
        for (let k = 0; k < 5; k++) {
          const dx = X - x,
            dy = Y - y,
            norm = Math.hypot(dx, dy);
          const P = (x: number, y: number, k: number): Point => {
            const r = (k * 2 * Math.PI) / 5;
            return point(
              s + 0.097 * Math.cos(r),
              d * (x + (0.097 * Math.sin(r) * dy) / norm),
              y - (0.097 * Math.sin(r) * dx) / norm,
            );
          };
          furniture.quad(
            P(x, y, k),
            P(x, y, k + 1),
            P(X, Y, k + 1),
            P(X, Y, k),
            steel,
            0.55 + 0.4 * Math.sin(k),
          );
        }
      }
      const [x, y, z] = point(s, 9.21 * d, 8.54);
      furniture.box(x, y, z, 1.28, 0.19, 0.64, warm, 2);
      glows.quad(
        point(s + 0.3, 6 * d, y - 3.2),
        point(s + 0.3, 12.4 * d, y - 3.2),
        point(s + 0.3, 12.4 * d, y + 3.2),
        point(s + 0.3, 6 * d, y + 3.2),
        warm,
      );
      pools.quad(
        point(s - 10, 0, 0.014),
        point(s - 10, 11.9 * d, 0.014),
        point(s + 10, 11.9 * d, 0.014),
        point(s + 10, 0, 0.014),
        warm,
      );
    }
  for (let i = -24; i < 24; i++)
    for (let j = 0; j < 3; j++)
      furniture.quad(
        point(j * 0.5, i * 0.5, 0.024),
        point(j * 0.5, i * 0.5 + 0.5, 0.024),
        point(j * 0.5 + 0.5, i * 0.5 + 0.5, 0.024),
        point(j * 0.5 + 0.5, i * 0.5, 0.024),
        (i + j) % 2 ? 0xe2e0d9 : 0x090910,
      );
  for (const [m, a] of [
    [glows, 0.48],
    [pools, 0.17],
  ] as const) {
    const mesh = m.mesh(halo, a);
    mesh.material.blending = T.AdditiveBlending;
    mesh.material.forceSinglePass = true;
    scene.add(mesh);
  }
  scene.add(furniture.mesh());
}
