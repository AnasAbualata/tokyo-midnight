import * as T from "three";
import { at, length, route } from "../track/route";
import { Batch, random, texture, panel } from "../rendering/mesh";
const rand = random(1998);
export function skyline(scene: T.Scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(650, 40, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 p;
 void main(){
 vec3 v=normalize(p);
 float t=smoothstep(-.08,.48,v.y);
 vec3 c=mix(vec3(.042,.057,.133),vec3(.002,.004,.022),t);
 float m=distance(v,normalize(vec3(.22,.274,-1.)));
 c+=vec3(.94,.91,.78)*(1.-smoothstep(.032,.033,m))+.14*exp(-14.*m);
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  );
  sky.renderOrder = -5;
  scene.add(sky);
  const stars = new T.BufferGeometry(),
    points = [];
  for (let i = 0; i < 3300; i++) {
    const a = rand() * Math.PI * 2,
      h = rand() * 1.2;
    points.push(
      580 * Math.sin(a) * Math.cos(h),
      580 * Math.sin(h),
      580 * Math.cos(a) * Math.cos(h),
    );
  }
  stars.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const field = new T.Points(
    stars,
    new T.PointsMaterial({
      color: 0x999fae,
      size: 0.76,
      sizeAttenuation: false,
      fog: false,
    }),
  );
  field.renderOrder = -4;
  sky.add(field);
  const towers = new Batch();
  for (let k = 0; k < 5; k++) {
    const facade = texture(128, 256, (c) => {
      c.fillStyle = ["#111323", "#101221", "#151729", "#191c2b", "#101425"][k];
      c.fillRect(0, 0, 128, 256);
      for (let y = 2; y < 256; y += 8) {
        const bright = rand() > 0.82;
        for (let x = 2; x < 128; x += k % 2 ? 8 : 6) {
          const lit = rand() < (bright ? 0.72 : 0.19);
          c.fillStyle = lit
            ? ["#968e76", "#efdaa2", "#abadae", "#cedbe8", "#707f9b"][
                Math.floor(rand() * 5)
              ]
            : "#222639";
          c.fillRect(x, y, k % 2 ? 6 : 4, k === 2 ? 3 : 4);
        }
      }
    });
    const g = new T.BoxGeometry(1, 1, 1);
    const tint = new T.MeshBasicMaterial({ map: facade });
    const top = new T.MeshBasicMaterial({ color: 0x111423 });
    const blocks = new T.InstancedMesh(
      g,
      [tint, tint, top, top, tint, tint],
      400,
    );
    const transform = new T.Matrix4(),
      col = new T.Color();
    let n = 0;
    for (let x = -318 + k * 9; x <= 870; x += 45)
      for (let z = -660; z < 690; z += 45) {
        if (rand() > 0.135) continue;
        const X = x + rand() * 19,
          Z = z + rand() * 21;
        let min = Infinity;
        for (let j = 0; j < route.length; j += 5)
          min = Math.min(min, (X - route[j].x) ** 2 + (Z - route[j].z) ** 2);
        if (min < 62 ** 2) continue;
        const w = 19 + rand() * 18,
          h = 41 + rand() ** 2 * 100,
          d = 18 + rand() * 14;
        transform.makeScale(w, h, d).setPosition(X, h / 2 - 33, Z);
        blocks.setMatrixAt(n, transform);
        blocks.setColorAt(n++, col.setScalar(0.28 + rand() * 0.66));
        if (h > 104) {
          towers.box(X, h - 32, Z, 7, 2, 6, 0x20263a);
          towers.box(X, h - 27, Z, 0.43, 12, 0.43, 0x404050);
          towers.box(X, h - 21, Z, 1.02, 1.05, 1.02, 0xff251c, 2);
        }
      }
    blocks.count = n;
    scene.add(blocks);
  }
  scene.add(towers.mesh());
  return sky;
}
export function signs(scene: T.Scene) {
  const frame = new Batch();
  for (const [i, s] of [
    0,
    115,
    385,
    750,
    1080,
    1340,
    1640,
    length - 165,
  ].entries()) {
    const p = at(s),
      group = new T.Group();
    group.position.set(p.x, 0, p.z);
    group.rotation.y = -p.h;
    scene.add(group);
    const b = new Batch();
    for (const d of [-1, 1]) {
      b.box(12.25 * d, 3.87, 0, 0.65, 7.74, 0.85, 0x7f8492);
      if (!i || s === 1340) b.box(12.25 * d, 1, 0, 1.24, 2, 1.2, 0x525565);
      b.box(12.25 * d, 2.5, 0.45, 0.69, 0.24, 0.12, 0xf27c34);
    }
    for (const y of [6.4, 7.6]) b.box(0, y, 0, 25, 0.23, 0.57, 0x9394a0);
    for (let j = -12; j <= 12; j += 1.5)
      b.box(j, 7, 0, 0.14, 1.3, 0.29, 0x969caa);
    if (!i) {
      group.name = "gantry";
      const board = texture(512, 64, (c) => {
        c.fillStyle = "#161928";
        c.fillRect(0, 0, 512, 64);
        for (let y = 0; y < 4; y++)
          for (let x = 0; x < 32; x++)
            if ((x + y) % 2 && (x < 4 || x >= 28)) {
              c.fillStyle = "#efeedc";
              c.fillRect(x * 16, y * 16, 16, 16);
            }
        c.fillStyle = "#fff5d7";
        c.font = "900 44px Arial";
        c.textAlign = "center";
        c.fillText("START / FINISH", 256, 48);
        c.fillStyle = "#ee3326";
        c.fillRect(64, 0, 384, 4);
        c.fillRect(64, 60, 384, 4);
      });
      group.add(panel(board, 17, 2.14, 0, 6.9, 0.55));
      for (let j = -3; j <= 3; j++)
        b.box(j * 2.4, 8.18, 0.32, 1.39, 0.15, 0.56, 0xffedce, 2);
    } else {
      for (const d of [-1, 1]) {
        const n = (i + (d === 1 ? 1 : 0)) % 5;
        const board = texture(256, 96, (c) => {
          c.fillStyle = "#07543e";
          c.fillRect(0, 0, 256, 96);
          c.strokeStyle = "#e5ecdf";
          c.lineWidth = 3;
          c.strokeRect(3, 3, 250, 90);
          c.textAlign = "center";
          c.fillStyle = "#ebf6e6";
          c.font = "bold 37px Meiryo, sans-serif";
          c.fillText(["東京", "銀座", "渋谷", "新宿", "羽田"][n], 111, 48);
          c.font = "bold 21px Arial";
          c.fillText(
            ["Tokyo", "Ginza", "Shibuya", "Shinjuku", "Haneda"][n],
            111,
            76,
          );
          c.font = "bold 44px Arial";
          c.fillText("↑", 219, 64);
          c.beginPath();
          c.arc(31, 45, 18, 0, 7);
          c.stroke();
          c.font = "bold 18px Arial";
          c.fillText("C1", 31, 52);
        });
        group.add(panel(board, 6.7, 2.5, 3.45 * d, 7.04, 0.55));
      }
    }
    group.add(b.mesh());
  }
  for (const s of [430, 465, 500, 535, 570, 1340])
    for (const d of [-1, 1]) {
      const p = at(s, d * 12.25);
      frame.box(p.x, 3.2, p.z, 1.25, 6.4, 1.25, 0x666572);
    }
  scene.add(frame.mesh());
}
