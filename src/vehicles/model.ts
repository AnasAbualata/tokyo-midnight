import * as T from "three";
import { Batch, panel, texture, type Point } from "../rendering/mesh";
import { Car } from "../physics/world";
import { angle } from "../config/car";
const black = 0x0a0c14,
  trim = 0x242839,
  silver = 0xb9c2d2;
const paints = [0xee1929, 0xffc222, 0x2261ee];
function wheel(id: number) {
  const b = new Batch();
  const point = (x: number, r: number, t: number): Point => [
    x,
    r * Math.cos(t),
    r * Math.sin(t),
  ];
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7,
      e = ((i + 1) * Math.PI) / 7;
    for (const [x, r, y, s, col, l] of [
      [-0.15, 0.31, 0.11, 0.33, black, 1],
      [0.11, 0.33, 0.146, 0.3, 0x20222b, 1],
      [0.146, 0.3, 0.15, 0.225, 0x111019, 1],
      [0.15, 0.225, 0.155, 0.205, silver, 1],
      [0.155, 0.205, 0.135, 0.19, 0x757886, 1],
      [0.135, 0.19, 0.134, 0, trim, 0.48],
      [0.16, 0.065, 0.16, 0, silver, 0.85],
      [0.163, 0.03, 0.163, 0, trim, 1],
    ]) {
      b.quad(
        point(x, r, a),
        point(y, s, a),
        point(y, s, e),
        point(x, r, e),
        col,
        l * (0.8 + 0.26 * Math.cos(a)),
      );
    }
  }
  const n = [5, 6, 8][id];
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    b.quad(
      point(0.156, 0.04, a - 0.43),
      point(0.156, 0.04, a + 0.43),
      point(0.15, 0.207, a + 0.11),
      point(0.15, 0.207, a - 0.15),
      silver,
    );
    b.quad(
      point(0.156, 0.04, a + 0.43),
      point(0.15, 0.207, a + 0.11),
      point(0.136, 0.207, a + 0.25),
      point(0.127, 0.04, a + 0.51),
      0x636372,
    );
  }
  return b.mesh();
}
export function model(id: number, halo: T.Texture) {
  const root = new T.Group(),
    body = new T.Group(),
    hull = new Batch(),
    windows = new Batch(),
    lights = new Batch(),
    paint = paints[id];
  root.add(body);
  const rear = id === 1 ? 2.29 : 2.19,
    roof = [1.25, 1.105, 1.32][id],
    trunk = [0.86, 0.79, 0.91][id],
    nose = [0.49, 0.41, 0.565][id];
  const stations = [
    -2.21,
    -2,
    -1.72,
    -1.66,
    -1.51,
    -1.29,
    -1.07,
    -0.92,
    -0.86,
    -0.61,
    0.42,
    0.87,
    0.93,
    1.08,
    1.3,
    1.52,
    1.67,
    1.73,
    1.98,
    rear,
  ];
  const arch = [
    0.18, 0.18, 0.19, 0.51, 0.665, 0.716, 0.665, 0.51, 0.18, 0.18, 0.18, 0.18,
    0.51, 0.665, 0.716, 0.665, 0.51, 0.18, 0.18, 0.26,
  ];
  function ring(i: number, side: number): Point[] {
    const z = stations[i],
      w =
        i === 0
          ? 0.83
          : i === 19
            ? 0.9
            : i === 1
              ? 0.94
              : i > 10
                ? 1.012
                : 0.972;
    const y =
      i < 5
        ? nose + (0.768 - nose) * Math.min(1, (z + 2.21) / 0.54)
        : 0.768 + ((trunk - 0.768) * (z + 1.5)) / 3.8;
    const p = (r: number, a: number): Point => [side * r * w, a, z];
    const bottom = arch[i];
    return [
      p(0.89, bottom),
      p(0.979, bottom),
      p(1, Math.max(bottom + 0.012, y - 0.117)),
      p(0.988, y - 0.052),
      p(0.89, y),
      p(0.68, y + 0.014),
      p(0, y + 0.025),
    ];
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const a = ring(i, side),
        b = ring(i + 1, side);
      for (let q = 0; q < 6; q++)
        hull.quad(
          a[q],
          a[q + 1],
          b[q + 1],
          b[q],
          q === 0 ? black : paint,
          [0.3, 0.46, 0.82, 1.37, 1.02, 0.88][q] * (side < 0 ? 0.88 : 1),
        );
      if ([2, 3, 4, 5, 6, 7, 11, 12, 13, 14, 15, 16].includes(i)) {
        const p = a[1],
          r = b[1];
        hull.quad(
          p,
          r,
          [r[0], r[1] + 0.022, r[2]],
          [p[0], p[1] + 0.022, p[2]],
          black,
        );
      }
    }
    for (const i of [0, 19]) {
      const a = ring(i, side);
      for (let j = 1; j < 5; j++) hull.tri(a[j], a[j + 1], a[6], paint, 0.75);
      hull.tri(a[1], a[6], [0, a[1][1], a[1][2]], paint, 0.65);
    }
    // Door sills, side moldings, intakes, mirror, glass and pillars
    hull.box(side * 0.961, 0.205, 0, 0.067, 0.098, 1.74, paint, 1.12);
    hull.box(side * 0.981, 0.285, 0, 0.018, 0.016, 1.72, black);
    hull.box(side * 0.996, 0.709, 0.424, 0.024, 0.035, 0.17, black);
    const point = (y: number, z: number, x = 1.004): Point => [side * x, y, z];
    if (id === 2) {
      hull.box(side * 0.987, 0.415, 0, 0.029, 0.056, 1.74, trim);
      hull.box(side * 0.983, 0.24, 0, 0.03, 0.019, 1.64, 0x7285b3);
    } else
      hull.quad(
        point(0.34, 0.76),
        point(0.35, id === 1 ? -0.58 : 0.35),
        point(0.61, 0.59),
        point(0.628, 0.78),
        black,
      );
    hull.box(side * 0.955, 0.878, -0.51, 0.19, 0.04, 0.06, black);
    hull.box(side * 1.05, 0.92, -0.53, 0.18, 0.092, 0.177, paint);
    hull.box(side * 1.05, 0.922, -0.438, 0.152, 0.066, 0.01, 0x8291ad);
    const a = point(0.802, -1.06, 0.875),
      b = point(roof, -0.264, 0.677),
      c = point(roof, 0.49, 0.682),
      d = point(trunk + 0.012, id === 1 ? 1.18 : id === 2 ? 1.28 : 1.62, 0.856);
    const centre = (p: Point): Point => [0, p[1] + 0.015, p[2]];
    windows.quad(a, b, centre(b), centre(a), 0x44567a);
    windows.quad(a, b, c, d, 0x1f3046);
    windows.quad(c, d, centre(d), centre(c), 0x344463);
    hull.quad(b, c, centre(c), centre(b), paint, 1.12);
    function strip(p: Point, q: Point, w: number, col: number) {
      const extend = (p: Point, sign: number): Point => [
        p[0] + 0.007 * side,
        p[1] + 0.007,
        p[2] + sign * w,
      ];
      hull.quad(extend(p, -1), extend(p, 1), extend(q, 1), extend(q, -1), col);
    }
    strip(a, b, 0.036, paint);
    strip(c, d, 0.102, paint);
    strip(point(0.823, 0.47, 0.89), c, 0.038, black);
    strip(b, c, 0.012, paint);
    hull.box(side * 0.35, 0.813, 0.34, 0.39, 0.5, 0.17, black);
    hull.box(side * 0.35, 1.078, 0.38, 0.29, 0.16, 0.14, trim);
    hull.box(
      side * (id === 2 ? 0.824 : 0.67),
      trunk + (id === 2 ? 0.076 : 0.136),
      rear - 0.275,
      id === 1 ? 0.12 : 0.065,
      id === 2 ? 0.128 : 0.24,
      0.134,
      id === 1 ? black : paint,
    );
    hull.box(
      side * (id === 1 ? 1.036 : 0.973),
      trunk + (id === 2 ? 0.117 : 0.241),
      rear - 0.235,
      0.036,
      id === 1 ? 0.21 : 0.13,
      0.31,
      paint,
    );
    hull.box(side * 0.656, 0.309, rear + 0.046, 0.27, 0.12, 0.1, black);
    for (const t of [-0.066, 0.066]) {
      for (let j = 0; j < 8; j++) {
        const pipe = (i: number, r: number, z: number): Point => [
          side * 0.66 + t + r * Math.sin((i * Math.PI) / 4),
          0.293 + r * Math.cos((i * Math.PI) / 4),
          rear + z,
        ];
        hull.quad(
          pipe(j, 0.056, 0.03),
          pipe(j + 1, 0.056, 0.03),
          pipe(j + 1, 0.056, 0.147),
          pipe(j, 0.056, 0.147),
          silver,
          0.44 + 0.34 * Math.cos((j * Math.PI) / 4),
        );
        hull.quad(
          pipe(j, 0.056, 0.147),
          pipe(j + 1, 0.056, 0.147),
          pipe(j + 1, 0.042, 0.147),
          pipe(j, 0.042, 0.147),
          silver,
        );
        hull.tri(
          pipe(j, 0.042, 0.147),
          pipe(j + 1, 0.042, 0.147),
          pipe(0, 0, 0.133),
          black,
        );
      }
    }
    const z = rear + 0.045;
    hull.box(side * 0.61, trunk - 0.144, z, 0.57, 0.187, 0.036, 0x290f20);
    for (let n = 0; n < (id === 2 ? 2 : 3); n++) {
      const size = id === 2 ? 0.243 : 0.164;
      lights.box(
        side * (0.35 + size * (n + 0.5)),
        trunk - 0.143,
        z + 0.023,
        size - 0.011,
        0.128,
        0.016,
        0xf11818,
      );
      lights.box(
        side * (0.35 + size * (n + 0.5)),
        trunk - 0.122,
        z + 0.035,
        size - 0.023,
        0.026,
        0.005,
        0xff7955,
      );
    }
    if (id === 1) {
      for (let v = 0; v < 5; v++)
        hull.box(
          side * 0.52,
          trunk + 0.048,
          1.33 + v * 0.109,
          0.46,
          0.023,
          0.061,
          black,
        );
      hull.box(side * 0.63, 0.669, -1.91, 0.342, 0.124, 0.18, paint);
      hull.box(side * 0.63, 0.669, -2.008, 0.297, 0.086, 0.026, 0xfffbdc, 1.6);
    }
    hull.box(
      side * 0.879,
      trunk - 0.14,
      z + 0.021,
      0.055,
      0.127,
      0.019,
      0xff7b21,
    );
    hull.box(
      side * 0.283,
      trunk - 0.16,
      z + 0.013,
      0.07,
      0.083,
      0.022,
      0xe6cfb3,
    );
    hull.box(side * 0.61, nose - 0.115, -2.213, 0.4, 0.139, 0.03, black);
    hull.box(
      side * 0.61,
      nose - 0.112,
      -2.235,
      0.36,
      0.097,
      0.021,
      0xffffdd,
      2,
    );
    hull.box(side * 0.87, 0.396, -2, 0.031, 0.05, 0.17, 0xffaf34);
  }
  hull.box(0, 0.234, 0, 1.58, 0.18, 4.18, black);
  hull.box(0, 0.277, -2.221, 0.86, 0.136, 0.049, black);
  hull.box(0, 0.175, -2.2, 1.86, 0.05, 0.161, trim);
  hull.box(0, 0.821, -0.58, 1.6, 0.136, 0.35, black);
  hull.box(
    0,
    trunk + (id === 2 ? 0.13 : 0.25),
    rear - 0.25,
    id === 1 ? 2.09 : 1.96,
    id === 1 ? 0.096 : 0.064,
    id === 1 ? 0.36 : 0.24,
    paint,
    1.29,
  );
  hull.box(
    0,
    trunk + (id === 2 ? 0.092 : 0.212),
    rear - 0.216,
    1.89,
    0.019,
    0.2,
    black,
  );
  hull.box(0, trunk - 0.15, rear + 0.019, 1.83, 0.228, 0.058, black);
  hull.box(0, trunk - 0.287, rear + 0.03, 1.83, 0.038, 0.066, paint);
  hull.box(0, 0.427, rear + 0.018, 1.88, 0.143, 0.075, paint, 0.69);
  hull.box(0, 0.245, rear + 0.036, 1.79, 0.107, 0.09, trim, 0.5);
  hull.box(0, 0.435, rear + 0.061, 0.539, 0.241, 0.011, black);
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.8) / 7;
    hull.box(
      0,
      roof * (1 - t) + (trunk + 0.012) * t + 0.02,
      0.49 + ((id === 1 ? 1.18 : id === 2 ? 1.28 : 1.62) - 0.49) * t,
      1.35 + 0.31 * t,
      id === 1 ? 0.043 : 0.008,
      0.017,
      trim,
    );
  }
  const tag = texture(64, 32, (c) => {
    c.fillStyle = "#ece7d8";
    c.fillRect(0, 0, 64, 32);
    c.fillStyle = "#162b28";
    c.textAlign = "center";
    c.font = "bold 10px sans-serif";
    c.fillText("品川  33", 32, 11);
    c.font = "bold 20px monospace";
    c.fillText(["19-98", "08-86", "32-00"][id], 32, 29);
  });
  const badge = texture(128, 16, (c) => {
    c.fillStyle = "#0a0c14";
    c.fillRect(0, 0, 128, 16);
    c.fillStyle = "#c0c1cc";
    c.textAlign = "center";
    c.font = "bold 14px monospace";
    c.fillText(["K A G E   Z", "S O L  V12", "A O I  GT"][id], 64, 13);
  });
  const lamps = lights.mesh(),
    glass = windows.mesh(undefined, 0.82),
    shell = hull.mesh();
  body.add(
    shell,
    glass,
    lamps,
    panel(tag, 0.44, 0.206, 0, 0.436, rear + 0.075),
    panel(badge, 0.46, 0.058, 0, trunk - 0.143, rear + 0.052),
  );
  const tires: T.Group[] = [],
    flares: T.Sprite[] = [],
    flames: T.Mesh[] = [];
  const tire = wheel(id);
  for (const side of [-1, 1]) {
    for (const z of [-1.29, 1.3]) {
      const g = new T.Group(),
        w = tire.clone();
      w.rotation.y = side < 0 ? Math.PI : 0;
      g.add(w);
      g.position.set(side * 0.837, 0.326, z);
      root.add(g);
      tires.push(g);
    }
    const lamp = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color: 0xff2110,
        opacity: 0.56,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    lamp.position.set(side * 0.605, trunk - 0.14, rear + 0.12);
    lamp.scale.set(0.94, 0.52, 1);
    body.add(lamp);
    flares.push(lamp);
    for (const t of [0, 1]) {
      const m = new T.Mesh(
        new T.ConeGeometry(t ? 0.066 : 0.095, 1, 6),
        new T.MeshBasicMaterial({
          color: t ? 0xff7220 : 0x204ef5,
          blending: t ? T.NormalBlending : T.AdditiveBlending,
          transparent: true,
          opacity: t ? 1 : 0.85,
        }),
      );
      m.rotation.x = Math.PI / 2;
      m.position.set(side * 0.67, 0.296, rear + 0.21);
      body.add(m);
      flames.push(m);
    }
  }
  const beam = new T.Mesh(
    new T.PlaneGeometry(9, 27),
    new T.MeshBasicMaterial({
      map: halo,
      color: 0xfff3cb,
      transparent: true,
      opacity: 0.31,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.032, -8.2);
  root.add(beam);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3.9, 7.8),
    new T.MeshBasicMaterial({
      map: halo,
      color: 0x000000,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.028;
  root.add(shadow);
  const contact = new Batch();
  contact.box(0, 0.016, 0, 1.96, 0.004, 4.31, 0x06060d);
  root.add(contact.mesh());
  return {
    root,
    shadow,
    body,
    update(c: Car, t: number, time: number, lit: number) {
      root.position.set(
        c.prevX + (c.x - c.prevX) * t,
        0,
        c.prevZ + (c.z - c.prevZ) * t,
      );
      root.rotation.y = -(c.prevH + angle(c.h - c.prevH) * t);
      body.rotation.set(-c.pitch, 0, c.roll);
      body.position.y = c.bob;
      shell.material.color.setScalar(lit);
      tires.forEach((g, i) => {
        g.rotation.y = i % 2 ? 0 : -c.steer;
        g.children[0].rotation.x = -c.spin;
      });
      lamps.material.color.setScalar(1 + c.stop * 3);
      flares.forEach((m) => (m.material.opacity = 0.46 + c.stop * 0.54));
      flames.forEach((m, i) => {
        m.visible = c.drive.turbo;
        m.scale.y =
          (i % 2 ? 0.47 : 0.77) * (0.95 + 0.3 * Math.sin(time * 89 + i));
        m.position.z = rear + 0.18 + m.scale.y / 2;
      });
    },
  };
}
