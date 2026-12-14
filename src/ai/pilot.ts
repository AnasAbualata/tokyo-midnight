import { Car } from "../physics/world";
import { at, length } from "../track/route";
import { angle, clamp, approach, dt, tune } from "../config/car";
export class Pilot {
  target = 0;
  lane = 0;
  stuck = 0;
  waypoint = 0;
  pass = 0;
  input(c: Car, others: Car[], hard: boolean, time: number) {
    const attack = c.id === 1,
      s = c.s,
      v = Math.max(0, c.u),
      look = 9 + 0.49 * v;
    const curve = at(s + look + 5).k;
    let lane = clamp(curve * 230, -4, 4);
    let target = hard ? 76 : attack ? 56 : 54;
    for (let d = 0; d < 166; d += 9) {
      const k = Math.abs(at(s + d).k);
      const safe = Math.sqrt(
        (hard ? 14.6 : attack ? 11.8 : 11.1) / Math.max(0.0001, k) +
          Math.max(0, d - 12) * (hard ? 24 : 20),
      );
      target = Math.min(target, safe);
    }
    if (!hard) {
      const lapse = Math.max(0, Math.sin(time * 0.43 + c.id * 2) - 0.9) * 10;
      lane += Math.sin(time * 0.87) * (0.65 + lapse * 1.5);
      target -= 3 * lapse;
    }
    this.pass = Math.max(0, this.pass - dt);
    if (this.pass > 0) lane = this.lane;
    for (const other of others) {
      if (other === c) continue;
      const gap = other.s - s - Math.round((other.s - s) / length) * length;
      if (
        gap < -5 ||
        gap > (attack ? 34 : 26) + Math.max(0, v - other.u) * 0.55
      )
        continue;
      if (
        Math.abs(other.off - lane) < 3.3 ||
        Math.abs(other.off - c.off) < 2.8
      ) {
        const sign =
          other.off > 3
            ? -1
            : other.off < -3
              ? 1
              : c.off === other.off
                ? attack
                  ? -1
                  : 1
                : Math.sign(c.off - other.off);
        lane = clamp(other.off + sign * (hard ? 3.8 : 4.4), -8, 8);
        this.pass = 0.55;
        if (gap > 0 && gap < 9 && Math.abs(other.off - c.off) < 2.4)
          target = Math.min(target, Math.max(10, other.u - 3));
      }
    }
    this.lane = approach(this.lane, lane, dt * 3);
    const p = at(s + look, this.lane),
      err = angle(Math.atan2(p.x - c.x, c.z - p.z) - c.h);
    const lock = tune.steerLock / (1 + 0.046 * v + 0.0036 * v * v);
    const turn = clamp(
      (((2 * tune.wheelbase * Math.sin(err)) / look) * 1.22) / lock +
        err * 0.65 -
        c.slip * 0.32,
    );
    this.target = target;
    this.waypoint = Math.floor(s / 2);
    this.stuck = v < 2 || Math.abs(err) > 1.45 ? this.stuck + dt : 0;
    const boost =
      target > (hard ? 59 : 52) &&
      Math.abs(err) < 0.19 &&
      v > (attack ? 16 : 26) &&
      c.drive.energy > (c.drive.turbo ? 0.001 : hard ? 0.35 : 0.72);
    return {
      turn,
      gas: clamp((target - v) * 0.55 + 0.34, 0, 1),
      brake: clamp((v - target) * 0.24, 0, 1),
      boost,
      slide: false,
    };
  }
}
