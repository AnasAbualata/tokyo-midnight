import * as T from "three";
export type Point = [number, number, number];
export type Paint = number | string | T.Color;
export class Batch {
  positions: number[] = [];
  colors: number[] = [];
  uv: number[] = [];
  tri(a: Point, b: Point, c: Point, paint: Paint, l = 1) {
    const rgb = new T.Color(paint).multiplyScalar(l);
    this.positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.colors.push(rgb.r, rgb.g, rgb.b);
    this.uv.push(0, 0, 1, 0, 1, 1);
  }
  quad(a: Point, b: Point, c: Point, d: Point, paint: Paint, l = 1) {
    this.tri(a, b, c, paint, l);
    this.tri(a, c, d, paint, l);
    this.uv.splice(-4, 4, 1, 1, 0, 1);
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    paint: Paint,
    l = 1,
  ) {
    const p = (i: number): Point => [
      x + (i & 1 ? w : -w) / 2,
      y + (i & 2 ? h : -h) / 2,
      z + (i & 4 ? d : -d) / 2,
    ];
    for (const [a, b, c, e, k] of [
      [0, 1, 3, 2, 0.81],
      [4, 5, 7, 6, 0.69],
      [2, 3, 7, 6, 1.24],
      [0, 1, 5, 4, 0.32],
      [0, 2, 6, 4, 0.6],
      [1, 3, 7, 5, 0.8],
    ])
      this.quad(p(a), p(b), p(c), p(e), paint, l * k);
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    return g;
  }
  mesh(map?: T.Texture, opacity = 1) {
    return new T.Mesh(
      this.geometry(),
      new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        map: map || null,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
      }),
    );
  }
}
export function texture(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  paint(cv.getContext("2d")!);
  const m = new T.CanvasTexture(cv);
  m.colorSpace = T.SRGBColorSpace;
  m.magFilter = m.minFilter = T.NearestFilter;
  return m;
}
export function panel(
  map: T.Texture,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  m.position.set(x, y, z);
  return m;
}
export function random(seed: number) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export const glow = () =>
  texture(64, 64, (c) => {
    const f = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, "#fff");
    f.addColorStop(0.22, "#ffffff78");
    f.addColorStop(0.58, "#ffffff22");
    f.addColorStop(1, "#ffffff00");
    c.fillStyle = f;
    c.fillRect(0, 0, 64, 64);
  });
