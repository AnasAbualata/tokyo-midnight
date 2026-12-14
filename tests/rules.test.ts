import { expect, it } from "vitest";
import { Entry, rank, gates } from "../src/race/progress";
import { at, length, route } from "../src/track/route";
import { tune, dt } from "../src/config/car";
import { load, save, defaults } from "../src/config/options";
import { strings, formatTime, translate } from "../src/localization/text";
import { Drive, neutral } from "../src/vehicles/drive";
it("makes a continuous, non-intersecting expressway with a safe bend radius", () => {
  expect(length).toBeGreaterThan(1500);
  expect(length).toBeLessThan(2500);
  expect(at(0)).toEqual(at(length));
  let closest = Infinity;
  for (let j = 0; j < route.length; j++) {
    const p = route[j];
    for (let k = j + 25; k < route.length + j - 25; k++) {
      const q = route[k % route.length];
      closest = Math.min(closest, (p.x - q.x) ** 2 + (p.z - q.z) ** 2);
    }
  }
  expect(closest).toBeGreaterThan(24 ** 2);
  expect(Math.max(...route.map((p) => Math.abs(p.k)))).toBeLessThan(0.03);
});
it("requires all gates, counts exactly three laps and interpolates a sub-step finish", () => {
  const e = new Entry();
  for (let i = -23; i <= Math.ceil(length * 6) + 4; i++)
    e.advance(i / 2, (i + 24) * dt, dt);
  expect(e.lap).toBe(3);
  expect(e.next).toBe(3 * gates + 1);
  expect(e.finish).toBeCloseTo((length * 6 + 24) * dt, 6);
  expect(e.best).toBeCloseTo(length * 2 * dt, 5);
});
it("rejects skipped gates, backwards and repeated finish crossings", () => {
  const e = new Entry();
  for (const s of [
    0,
    length / 2,
    length - 1,
    length,
    length + 0.3,
    length - 0.2,
    length + 0.1,
  ])
    e.advance(s, 100, dt);
  expect(e.next).toBe(1);
  expect(e.lap).toBe(1);
  for (let i = 0; i < length + 1; i++) e.advance(i, 200 + i * dt, dt);
  for (const s of [length - 2, length - 1, length, length - 0.5, length + 0.5])
    e.advance(s, 300, dt);
  expect(e.lap).toBe(2);
  expect(e.next).toBe(gates + 1);
});
it("sorts distance then locks exact finishes even after the cars move", () => {
  const a = new Entry(),
    b = new Entry(),
    c = new Entry();
  a.previous = 62;
  b.previous = 68;
  c.previous = 56;
  expect(rank([a, b, c])).toEqual([1, 0, 2]);
  b.finish = 120.003;
  a.finish = 120.001;
  expect(rank([a, b, c])).toEqual([0, 1, 2]);
  a.previous = -1;
  c.finish = 120.01;
  rank([a, b, c]);
  expect([a.place, b.place, c.place]).toEqual([1, 2, 3]);
});
it("validates vehicle parameters", () => {
  expect(tune.mass).toBe(1350);
  expect(tune.redline).toBeGreaterThan(tune.idle);
  expect(tune.gears).toHaveLength(6);
  expect(tune.gears).toEqual([...tune.gears].sort((a, b) => b - a));
  expect(tune.driftGrip).toBeLessThan(1);
  expect(tune.boostTop).toBeGreaterThan(tune.top);
  for (const v of Object.values(tune).flat()) expect(v).toBeGreaterThan(0);
});
it("uses four seconds of energy then recharges over twelve seconds", () => {
  const d = new Drive();
  for (let n = 0; n < 482; n++)
    d.update(30, { ...neutral, boost: true, gas: 1 }, 0);
  expect(d.energy).toBeLessThan(0.003);
  expect(d.turbo).toBe(false);
  for (let n = 0; n < 720; n++) d.update(30, neutral, 0);
  expect(d.energy).toBeCloseTo(0.5, 2);
  for (let n = 0; n < 720; n++) d.update(30, neutral, 0);
  expect(d.energy).toBe(1);
});
it("shifts with a torque cut and downshifts before engaging reverse", () => {
  const d = new Drive();
  d.update(20, neutral, 0);
  expect(d.gear).toBe(2);
  expect(d.shift).toBeGreaterThan(0);
  for (let n = 0; n < 180; n++) d.update(70, neutral, 0);
  expect(d.gear).toBe(6);
  expect(d.rpm).toBeLessThanOrEqual(tune.redline);
  for (let n = 0; n < 100; n++) d.update(4, neutral, 0);
  expect(d.gear).toBe(1);
  for (let n = 0; n < 35; n++) d.update(0, { ...neutral, brake: 1 }, 0);
  expect(d.gear).toBe(-1);
});
it("uses bilingual strings, fallbacks and millisecond timers", () => {
  for (const pair of Object.values(strings))
    expect(pair.every((s) => s.length)).toBe(true);
  expect(translate("start", "ar")).toBe("ابدأ السباق");
  expect(translate("3", "ar")).toBe("3");
  expect(formatTime(185.123)).toBe("03:05.123");
});
it("persists preferences and tolerates broken storage", () => {
  let data = "?";
  const storage = {
    getItem: () => data,
    setItem: (_k: string, v: string) => {
      data = v;
    },
  };
  expect(load(storage)).toEqual(defaults);
  const o = { ...defaults, lang: "ar", snap: false, master: 55 };
  save(storage, o);
  expect(load(storage)).toEqual(o);
});
