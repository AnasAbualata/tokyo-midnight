import { Car, World } from "../physics/world";
import { Entry, rank } from "../race/progress";
import { Pilot } from "../ai/pilot";
import { dt } from "../config/car";
import { at } from "../track/route";
import { neutral, type Input } from "../vehicles/drive";
export type Mode = "menu" | "countdown" | "race" | "paused" | "results";
export class Race {
  world = new World();
  cars = [0, 1, 2].map((i) => new Car(this.world, i));
  entries = this.cars.map(() => new Entry());
  pilots = this.cars.map(() => new Pilot());
  mode: Mode = "menu";
  before: Mode = "race";
  ticks = 0;
  order = [0, 1, 2];
  hard = false;
  assist = true;
  sensitivity = 1;
  get time() {
    return this.ticks * dt;
  }
  get call() {
    if (this.mode === "countdown")
      return ["START", "3", "2", "1"][Math.floor(this.time + 4)];
    if (this.mode === "race")
      return this.time < 1
        ? "GO!"
        : this.entries[0].lap === 3 && this.time - this.entries[0].split < 2
          ? "FINAL LAP"
          : "";
    return "";
  }
  reset(menu = false) {
    this.cars.forEach((c, i) => {
      c.place(-12, [0, -5.15, 5.15][i]);
      c.drive.energy = 1;
    });
    this.entries = this.cars.map(() => new Entry());
    this.pilots = this.cars.map(() => new Pilot());
    this.order = [0, 1, 2];
    this.ticks = -480;
    this.mode = menu ? "menu" : "countdown";
  }
  pause() {
    if (this.mode === "countdown" || this.mode === "race") {
      this.before = this.mode;
      this.mode = "paused";
    }
  }
  resume() {
    if (this.mode === "paused") this.mode = this.before;
  }
  recover(id = 0) {
    const c = this.cars[id],
      e = this.entries[id];
    if (
      (this.mode !== "race" && this.mode !== "results") ||
      (e.place && id === 0)
    )
      return;
    for (const back of [0, 6, 12, 18])
      for (const lane of [0, -5, 5, -8, 8]) {
        const s = Math.min(e.previous, c.s) - back,
          p = at(s, lane);
        if (
          this.cars.every(
            (o) => o === c || Math.hypot(o.x - p.x, o.z - p.z) > 5,
          )
        ) {
          c.place(s, lane);
          e.previous = s;
          this.pilots[id] = new Pilot();
          return;
        }
      }
  }
  step(input: Input = neutral) {
    if (this.mode === "countdown") {
      if (++this.ticks === 0) this.mode = "race";
      return;
    }
    if (
      (this.mode !== "race" && this.mode !== "results") ||
      this.entries.every((e) => e.place)
    )
      return;
    this.ticks++;
    this.cars.forEach((c, i) => {
      const player = i === 0 && !this.entries[0].place;
      const command = player
        ? input
        : this.pilots[i].input(c, this.cars, this.hard, this.time);
      if (!player && this.pilots[i].stuck > 2.6) this.recover(i);
      c.control(
        command,
        player ? this.assist : true,
        player ? this.sensitivity : 1,
      );
    });
    this.world.step();
    this.cars.forEach((c, i) => {
      c.read();
      if (Math.abs(c.off) > 12.1) this.recover(i);
      this.entries[i].advance(c.s, this.time, dt);
    });
    this.order = rank(this.entries);
    if (this.entries[0].place) this.mode = "results";
  }
}
