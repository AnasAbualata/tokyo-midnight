import * as T from "three";
import { Race } from "../core/race";
export class Effects {
  smoke = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({
      color: 0xd2d5df,
      transparent: true,
      opacity: 0.43,
      depthWrite: false,
    }),
    160,
  );
  sparks = new T.InstancedMesh(
    new T.BoxGeometry(0.045, 0.045, 0.33),
    new T.MeshBasicMaterial({ color: 0xffb544 }),
    70,
  );
  marks = new T.InstancedMesh(
    new T.BoxGeometry(0.225, 0.004, 1),
    new T.MeshBasicMaterial({ color: 0x101018 }),
    1200,
  );
  cloud = Array.from({ length: 160 }, () => ({ x: 0, y: 0, z: 0, t: 0, k: 0 }));
  bits = Array.from({ length: 70 }, () => ({
    p: new T.Vector3(),
    v: new T.Vector3(),
    life: 0,
  }));
  scratch = new T.Object3D();
  index = 0;
  mark = 0;
  bit = 0;
  shake = 0;
  emit = [0, 0, 0];
  constructor(
    scene: T.Scene,
    public game: Race,
  ) {
    scene.add(this.smoke, this.marks, this.sparks);
    for (const m of [this.smoke, this.marks, this.sparks]) {
      m.frustumCulled = false;
      m.count = 0;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    }
  }
  clear() {
    this.index =
      this.mark =
      this.bit =
      this.shake =
      this.marks.count =
      this.smoke.count =
      this.sparks.count =
        0;
    this.cloud.forEach((p) => (p.t = 0));
    this.bits.forEach((p) => (p.life = 0));
  }
  impact(id: number, strength: number, x: number, z: number) {
    const c = this.game.cars[id];
    if (id === 0) this.shake = Math.min(1, strength / 7);
    c.spring = Math.min(1, strength * 0.1);
    for (let j = 0; j < Math.min(18, strength * 4); j++) {
      const b = this.bits[this.bit++ % 70];
      b.life = 0.18 + 0.35 * Math.random();
      b.p.set(c.x + x, 0.4, c.z + z);
      b.v.set(Math.random() * 9 - 4, Math.random() * 6, Math.random() * 9 - 4);
    }
  }
  update(dt: number, quality: string) {
    const o = this.scratch;
    this.shake = Math.max(0, this.shake - 3 * dt);
    for (const c of this.game.cars) {
      if (c.drift <= 0) continue;
      const a = Math.sin(c.h),
        b = Math.cos(c.h);
      this.emit[c.id] +=
        dt *
        (quality === "low" ? 16 : quality === "medium" ? 32 : 58) *
        (0.4 + c.drift);
      const send = this.emit[c.id] >= 1;
      if (send) this.emit[c.id] %= 1;
      for (const d of [-0.82, 0.82]) {
        const x = c.x - a * 1.43 + d * b,
          z = c.z + b * 1.43 + d * a;
        if (send) {
          const p = this.cloud[this.index++ % 160];
          p.x = x + Math.random() * 0.18 - 0.09;
          p.z = z;
          p.y = 0.24;
          p.k = c.drift;
          p.t = 0.76;
        }
        const s = c.speed * dt;
        o.position.set(
          x - (Math.sin(c.h + c.slip) * s) / 2,
          0.019,
          z + (Math.cos(c.h + c.slip) * s) / 2,
        );
        o.rotation.set(0, -c.h - c.slip, 0);
        o.scale.set(1, 1, s + 0.19);
        o.updateMatrix();
        this.marks.setMatrixAt(this.mark++ % 1200, o.matrix);
        this.marks.count = Math.min(1200, this.mark);
        this.marks.instanceMatrix.needsUpdate = true;
      }
    }
    this.smoke.count = 0;
    for (const p of this.cloud)
      if ((p.t -= dt) > 0) {
        p.y += dt * 0.91;
        p.x += dt * Math.cos(p.z);
        o.position.set(p.x, p.y, p.z);
        o.rotation.set(p.z, p.x + p.t, p.y);
        o.scale.setScalar(
          (0.17 + p.y * 0.66) * (0.75 + 0.45 * p.k) * Math.min(1, p.t * 4),
        );
        o.updateMatrix();
        this.smoke.setMatrixAt(this.smoke.count++, o.matrix);
      }
    this.sparks.count = 0;
    for (const b of this.bits)
      if ((b.life -= dt) > 0) {
        b.v.y -= 12 * dt;
        b.p.addScaledVector(b.v, dt);
        o.position.copy(b.p);
        o.rotation.set(b.v.y, b.v.x, 0);
        o.scale.setScalar(1);
        o.updateMatrix();
        this.sparks.setMatrixAt(this.sparks.count++, o.matrix);
      }
    this.smoke.instanceMatrix.needsUpdate =
      this.sparks.instanceMatrix.needsUpdate = true;
  }
}
