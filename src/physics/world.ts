import R from "@dimforge/rapier3d-compat";
import { at, ds, count, width, project } from "../track/route";
import { tune as c, angle, clamp, approach, dt } from "../config/car";
import { Drive, type Input } from "../vehicles/drive";
export const rotation = (h: number) => ({
  x: 0,
  y: -Math.sin(h / 2),
  z: 0,
  w: Math.cos(h / 2),
});
export class World {
  sim = new R.World({ x: 0, y: 0, z: 0 });
  events = new R.EventQueue(true);
  impact = (id: number, strength: number, _x: number, _z: number) => {
    void id;
    void strength;
  };
  ids = new Map<number, number>();
  constructor() {
    const w = this.sim;
    w.timestep = dt;
    const base = w.createRigidBody(R.RigidBodyDesc.fixed());
    for (const side of [-1, 1]) {
      for (let j = 0; j < count; j += 3) {
        const a = at(j * ds, side * (width / 2 + 0.33)),
          b = at(Math.min(count, j + 3) * ds, side * (width / 2 + 0.33)),
          x = b.x - a.x,
          z = b.z - a.z;
        w.createCollider(
          R.ColliderDesc.cuboid(0.34, 1, Math.hypot(x, z) / 2 + 0.06)
            .setTranslation((a.x + b.x) / 2, 0.5, (a.z + b.z) / 2)
            .setRotation(rotation(Math.atan2(x, -z)))
            .setCollisionGroups(0x20001)
            .setFriction(0.09)
            .setRestitution(0.08),
          base,
        );
      }
      for (const s of [0, 430, 465, 500, 535, 570, 1340]) {
        const p = at(s, side * 12.25);
        w.createCollider(
          R.ColliderDesc.cuboid(0.62, 2, 0.6)
            .setTranslation(p.x, 1, p.z)
            .setRotation(rotation(p.h))
            .setCollisionGroups(0x20001),
          base,
        );
      }
    }
  }
  step() {
    this.sim.step(this.events);
    this.events.drainContactForceEvents((e) => {
      const a = this.ids.get(e.collider1()),
        b = this.ids.get(e.collider2());
      const strength = (e.totalForceMagnitude() * dt) / c.mass;
      if (strength < 0.8) return;
      const f = e.maxForceDirection();
      if (a !== undefined) this.impact(a, strength, f.x, f.z);
      if (b !== undefined) this.impact(b, strength, -f.x, -f.z);
    });
  }
  dispose() {
    this.events.free();
    this.sim.free();
  }
}
export class Car {
  body: R.RigidBody;
  shape: R.Collider;
  drive = new Drive();
  s = -12;
  off = 0;
  x = 0;
  z = 0;
  h = 0;
  prevX = 0;
  prevZ = 0;
  prevH = 0;
  u = 0;
  v = 0;
  speed = 0;
  slip = 0;
  steer = 0;
  drift = 0;
  hand = 0;
  stop = 0;
  gripF = 0;
  gripR = 0;
  load = 0;
  pitch = 0;
  roll = 0;
  bob = 0;
  spring = 0;
  spin = 0;
  constructor(
    world: World,
    public id: number,
  ) {
    this.body = world.sim.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .enabledTranslations(true, false, true)
        .enabledRotations(false, true, false)
        .setCcdEnabled(true)
        .setCanSleep(false),
    );
    this.shape = world.sim.createCollider(
      R.ColliderDesc.roundCuboid(0.87, 0.43, 2.06, 0.09)
        .setMass(c.mass)
        .setFriction(0.22)
        .setRestitution(0.13)
        .setCollisionGroups(0x10003)
        .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS)
        .setContactForceEventThreshold(40000),
      this.body,
    );
    world.ids.set(this.shape.handle, id);
    this.place(-12, [0, -5.15, 5.15][id]);
  }
  place(s: number, off: number) {
    const p = at(s, off);
    this.s = s;
    this.off = off;
    this.x = this.prevX = p.x;
    this.z = this.prevZ = p.z;
    this.h = this.prevH = p.h;
    this.body.setTranslation({ x: p.x, y: 0.55, z: p.z }, true);
    this.body.setRotation(rotation(p.h), true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.u =
      this.v =
      this.speed =
      this.slip =
      this.steer =
      this.hand =
      this.drift =
      this.stop =
      this.pitch =
      this.roll =
      this.load =
      this.bob =
      this.spring =
      this.spin =
        0;
    const energy = this.drive.energy;
    this.drive = new Drive();
    this.drive.energy = energy;
  }
  control(i: Input, assist = true, sensitivity = 1) {
    const b = this.body,
      u = this.u,
      v = this.v,
      speed = Math.abs(u),
      yaw = -b.angvel().y;
    if (Math.abs(b.mass() - c.mass) > 0.1) {
      this.shape.setMass(c.mass);
      b.recomputeMassPropertiesFromColliders();
    }
    const lock = c.steerLock / (1 + 0.046 * speed + 0.0036 * speed * speed);
    this.steer = approach(
      this.steer,
      i.turn * lock,
      dt * c.steerRate * sensitivity,
    );
    this.stop = approach(
      this.stop,
      this.drive.gear > 0 ? i.brake : i.gas,
      dt * 7,
    );
    this.hand = approach(
      this.hand,
      i.slide && speed > 9 ? 1 : 0,
      dt * (i.slide ? 6 : c.recovery),
    );
    const power = this.drive.update(u, i, this.drift);
    this.load = i.gas;
    const resistance =
      c.rolling +
      c.drag * u * u +
      (!i.gas && u > 0 ? 1.15 : 0) +
      this.stop * c.brake +
      this.hand * c.handbrake +
      (i.slide && speed <= 9 ? 9 : 0);
    const ax = power - clamp(u / (dt * resistance)) * resistance;
    const transfer = clamp(-ax * 0.011, -0.12, 0.17);
    this.gripF = c.frontGrip * (1 + transfer);
    this.gripR =
      c.rearGrip * (1 - transfer * 0.5) * (1 - this.hand * (1 - c.driftGrip));
    // Bicycle model in body space. Positive local x and positive heading turn right.
    const half = c.wheelbase / 2,
      den = Math.max(4, speed);
    const front = Math.atan2(v + half * yaw - u * Math.tan(this.steer), den);
    const rear = Math.atan2(v - half * yaw, den);
    const f = -this.gripF * Math.tanh(front * c.cornering),
      r = -this.gripR * Math.tanh(rear * c.cornering);
    const lateral = (f + r) * 0.5;
    const a = Math.sin(this.h),
      d = Math.cos(this.h),
      imp = c.mass * dt;
    b.applyImpulse(
      {
        x: (ax * a + lateral * d) * imp,
        y: 0,
        z: (-ax * d + lateral * a) * imp,
      },
      true,
    );
    // Damped yaw servo blends tire torque with a speed-limited steering target.
    const intended = clamp(
      (Math.tan(this.steer) * u) / c.wheelbase,
      -1.35,
      1.35,
    );
    const cap = Math.min(1.45, 21 / den);
    const target = clamp(intended, -cap, cap) * (1 + 0.88 * this.hand);
    const stability = assist ? 1 : 0.65;
    const excess =
      this.slip -
      clamp(this.slip, -0.095 - 0.32 * this.hand, 0.095 + 0.32 * this.hand);
    const accel =
      (f - r) * 0.27 +
      (target - yaw) * (6 + stability * 2) +
      excess * (34 * stability + 10) * clamp(speed / 8, 0, 1);
    b.applyTorqueImpulse(
      { x: 0, y: -clamp(accel, -24, 24) * b.principalInertia().y * dt, z: 0 },
      true,
    );
    this.roll = approach(this.roll, lateral * 0.0026, dt * 9);
    this.pitch = approach(this.pitch, -ax * 0.0022, dt * 8);
    this.spring +=
      dt *
      (Math.sin(this.s * 1.3) * this.speed * 0.015 -
        this.bob * 155 -
        this.spring * 12);
    this.bob += this.spring * dt;
    this.spin += (dt * u) / c.radius;
  }
  read() {
    const p = this.body.translation(),
      q = this.body.rotation(),
      vel = this.body.linvel();
    this.prevX = this.x;
    this.prevZ = this.z;
    this.prevH = this.h;
    this.x = p.x;
    this.z = p.z;
    this.h = angle(-2 * Math.atan2(q.y, q.w));
    const a = Math.sin(this.h),
      d = Math.cos(this.h);
    this.u = vel.x * a - vel.z * d;
    this.v = vel.x * d + vel.z * a;
    this.speed = Math.hypot(this.u, this.v);
    this.slip = Math.atan2(this.v, Math.max(2, Math.abs(this.u)));
    this.drift =
      clamp((Math.abs(this.slip) - 0.095) * 4, 0, 1) *
      clamp((this.speed - 8) / 5, 0, 1);
    const hit = project(this.x, this.z, this.s);
    this.s = hit.s;
    this.off = hit.off;
  }
}
