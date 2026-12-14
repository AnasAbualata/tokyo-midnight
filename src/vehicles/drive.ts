import { tune as c, dt, approach, clamp } from "../config/car";
export interface Input {
  gas: number;
  brake: number;
  turn: number;
  slide: boolean;
  boost: boolean;
}
export const neutral: Input = {
  gas: 0,
  brake: 0,
  turn: 0,
  slide: false,
  boost: false,
};
export class Drive {
  gear = 1;
  rpm = c.idle;
  shift = 0;
  energy = 1;
  turbo = false;
  empty = false;
  reverseTime = 0;
  update(u: number, i: Input, drift: number) {
    this.reverseTime = i.brake && u < 0.6 ? this.reverseTime + dt : 0;
    if (this.reverseTime > 0.22) this.gear = -1;
    if (this.gear < 0 && i.gas && u > -0.6) this.gear = 1;
    const rev = ((Math.abs(u) * 60) / (Math.PI * 2 * c.radius)) * c.finalDrive;
    this.shift = Math.max(0, this.shift - dt);
    if (!this.shift && this.gear > 0) {
      const last = this.gear;
      if (rev * c.gears[last - 1] > 8070 && last < 6) this.gear++;
      else if (last > 1 && rev * c.gears[last - 2] < 6900) this.gear--;
      if (last !== this.gear) this.shift = c.shiftDelay;
    }
    const ratio = this.gear < 0 ? 3.5 : c.gears[this.gear - 1];
    this.rpm = approach(
      this.rpm,
      clamp(
        rev * ratio + drift * i.gas * 1300,
        c.idle + Math.max(i.gas, 0) * 900,
        c.redline,
      ),
      dt * 15,
    );
    if (!i.boost || this.energy >= 0.35) this.empty = false;
    this.turbo = i.boost && !!i.gas && this.gear > 0 && !this.empty && u >= 0;
    this.energy = clamp(
      this.energy +
        dt *
          (this.turbo ? -1 / c.boostSeconds : 1 / c.recharge + drift * 0.045),
      0,
      1,
    );
    if (!this.energy) this.empty = true;
    const limit = this.turbo ? c.boostTop : c.top;
    const force =
      c.engine * (0.31 + (0.69 * ratio) / c.gears[0]) +
      (this.turbo ? c.turboForce : 0);
    return (
      (this.gear < 0
        ? -i.brake * 5 * clamp((12 + u) / 2, 0, 1)
        : i.gas * force * clamp((limit + 2 - u) / 2, 0, 1)) *
      (this.shift ? 0.14 : 1)
    );
  }
}
