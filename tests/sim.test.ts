import { beforeAll, it, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { Race } from "../src/core/race";
import { World, Car } from "../src/physics/world";
import { neutral } from "../src/vehicles/drive";
import { Pilot } from "../src/ai/pilot";
beforeAll(async () => {
  await R.init();
});
it("slides with independent heading, counter-steers and regains grip", () => {
  const g = new Race();
  g.mode = "race";
  const c = g.cars[0];
  for (let n = 0; n < 390; n++) g.step({ ...neutral, gas: 1 });
  expect(c.off).toBeCloseTo(0);
  for (let n = 0; n < 79; n++)
    g.step({ ...neutral, gas: 1, turn: 1, slide: true });
  expect(c.drift).toBeGreaterThan(0.5);
  expect(c.u).toBeGreaterThan(21);
  for (let n = 0; n < 104; n++) g.step({ ...neutral, turn: n < 36 ? -0.7 : 0 });
  expect(Math.abs(c.slip)).toBeLessThan(0.12);
  expect(c.hand).toBeLessThan(0.2);
  expect(Math.abs(c.off)).toBeLessThan(10);
  g.world.dispose();
});
it("holds grid, pauses both phases and resets without adding bodies", () => {
  const g = new Race();
  g.reset();
  const count = g.world.sim.bodies.len();
  for (const call of ["START", "3", "2", "1"]) {
    expect(g.call).toBe(call);
    g.pause();
    g.step();
    expect(g.mode).toBe("paused");
    g.resume();
    for (let i = 0; i < 120; i++) g.step({ ...neutral, gas: 1 });
    expect(g.cars.every((c) => c.speed === 0)).toBe(true);
  }
  expect(g.call).toBe("GO!");
  for (let i = 0; i < 60; i++) g.step({ ...neutral, gas: 1, boost: true });
  const snap = () => [
    g.ticks,
    ...g.cars.flatMap((c) => [c.x, c.z, c.drive.energy, c.speed]),
  ];
  const before = snap();
  g.pause();
  for (let i = 0; i < 50; i++) g.step();
  expect(snap()).toEqual(before);
  g.resume();
  g.step();
  expect(snap()).not.toEqual(before);
  for (let i = 0; i < 12; i++) g.reset();
  expect(g.world.sim.bodies.len()).toEqual(count);
  expect(g.cars[0].drive.energy).toBe(1);
  expect(g.cars[0].s).toBe(-12);
  expect(g.entries[0].next).toBe(1);
  g.reset(true);
  g.step();
  expect(g.mode).toBe("menu");
  g.world.dispose();
});
it("recovers onto an open lane without progress or turbo credit", () => {
  const g = new Race();
  g.mode = "race";
  for (let i = 0; i < 160; i++) g.step({ ...neutral, gas: 1, boost: true });
  const c = g.cars[0],
    s = c.s,
    e = c.drive.energy;
  g.cars[1].place(s, 0);
  g.recover();
  expect(c.s).toBeLessThanOrEqual(s);
  expect(c.speed).toBe(0);
  expect(c.drive.energy).toBe(e);
  expect(Math.abs(c.off)).toBeGreaterThan(4);
  g.world.dispose();
});
it("transfers forward momentum and rejects overlap", () => {
  const w = new World(),
    a = new Car(w, 0),
    b = new Car(w, 1);
  b.place(0, 0);
  a.body.setLinvel({ x: 0, y: 0, z: -44 }, true);
  let impact = 0;
  w.impact = (_i, f) => (impact = Math.max(impact, f));
  for (let i = 0; i < 45; i++) w.step();
  a.read();
  b.read();
  expect(b.u).toBeGreaterThan(18);
  expect(a.u).toBeLessThan(24);
  expect(a.z - b.z).toBeGreaterThan(4.22);
  expect(impact).toBeGreaterThan(2);
  w.dispose();
});
it("transfers a side impact and keeps a high speed car inside the barrier", () => {
  const w = new World(),
    a = new Car(w, 0),
    b = new Car(w, 2);
  a.body.setLinvel({ x: 77, y: 0, z: 0 }, true);
  let peak = 0;
  for (let i = 0; i < 80; i++) {
    w.step();
    b.read();
    a.read();
    peak = Math.max(peak, b.v);
    expect(Math.abs(a.x)).toBeLessThan(12);
    expect(Math.abs(b.x)).toBeLessThan(12);
  }
  expect(peak).toBeGreaterThan(20);
  w.dispose();
});
it.each([false, true])(
  "both AI finish with a stationary player, hard=%s",
  (hard) => {
    const g = new Race();
    g.hard = hard;
    g.mode = "race";
    let hits = 0,
      maxOff = 0,
      rec = 0;
    g.world.impact = () => hits++;
    const original = g.recover.bind(g);
    g.recover = (id) => {
      rec++;
      original(id);
    };
    for (
      let n = 0;
      n < 120 * 240 && (!g.entries[2].place || !g.entries[1].place);
      n++
    ) {
      g.step();
      maxOff = Math.max(maxOff, ...g.cars.map((c) => Math.abs(c.off)));
    }
    console.log({ hits, maxOff, rec, times: g.entries.map((e) => e.finish) });
    expect(g.entries.slice(1).every((e) => e.place)).toBe(true);
    expect(rec).toBe(0);
    expect(maxOff).toBeLessThan(12);
    g.world.dispose();
  },
  40000,
);
it("finishes a three-car race, holds results and lets rivals finish", () => {
  const g = new Race(),
    driver = new Pilot();
  g.reset();
  let finalLap = false;
  for (let n = 0; n < 120 * 240 && !g.entries.every((e) => e.place); n++) {
    g.step(driver.input(g.cars[0], g.cars, true, g.time));
    if (g.call === "FINAL LAP") finalLap = true;
  }
  console.log(
    "Three drivers",
    g.entries.map((e) => e.finish),
  );
  expect(finalLap).toBe(true);
  expect(g.mode).toBe("results");
  expect(g.entries.map((e) => e.place).sort()).toEqual([1, 2, 3]);
  const time = g.time;
  g.step();
  expect(g.time).toBe(time);
  g.world.dispose();
}, 40000);
