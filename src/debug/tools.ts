import GUI from "lil-gui";
import Stats from "stats.js";
import * as T from "three";
import { tune } from "../config/car";
import { View } from "../rendering/view";
import { route, at, length } from "../track/route";
import { gates } from "../race/progress";
export function tools(view: View) {
  const g = view.race,
    stats = new Stats(),
    gui = new GUI({ title: "Midnight • F2" });
  document.body.append(stats.dom);
  const p = document.createElement("pre");
  p.style.cssText =
    "position:fixed;left:0;top:45px;background:#000b;color:#fff;padding:8px;font:13px monospace;direction:ltr";
  document.body.append(p);
  const line = new T.LineLoop(
    new T.BufferGeometry().setFromPoints(
      route.map((r, i) => {
        const a = at(
          (i * length) / route.length,
          Math.max(-4, Math.min(4, r.k * 230)),
        );
        return new T.Vector3(a.x, 0.16, a.z);
      }),
    ),
    new T.LineBasicMaterial({ color: 0x37ffae }),
  );
  const points = [];
  for (let i = 0; i < gates; i++)
    for (const d of [-11, 11]) {
      const a = at((i * length) / gates, d);
      points.push(new T.Vector3(a.x, 0.26, a.z));
    }
  const check = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(points),
    new T.LineBasicMaterial({ color: 0xffdd13 }),
  );
  const coll = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0x40ddff }),
  );
  view.scene.add(line, check, coll);
  const displays = { colliders: false, line: true, checkpoints: true };
  for (const k of Object.keys(displays) as (keyof typeof displays)[])
    gui.add(displays, k);
  for (const [k, min, max] of [
    ["engine", 5, 25],
    ["mass", 800, 1900],
    ["steerRate", 2, 17],
    ["frontGrip", 7, 26],
    ["rearGrip", 7, 26],
    ["handbrake", 0, 12],
    ["driftGrip", 0.15, 0.95],
    ["recovery", 0.5, 7],
    ["drag", 0.0003, 0.003],
    ["turboForce", 1, 20],
  ] as const)
    gui.add(tune, k, min, max);
  gui.add(g, "hard").name("Hard AI");
  gui.add(
    {
      export() {
        const a = document.createElement("a");
        a.download = "midnight-tune.json";
        a.href = URL.createObjectURL(
          new Blob([JSON.stringify({ ...tune, hard: g.hard }, null, 2)]),
        );
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      },
    },
    "export",
  );
  let active = true;
  return {
    toggle() {
      active = !active;
      gui.show(active);
      stats.dom.hidden = p.hidden = !active;
      if (!active) {
        coll.visible = check.visible = line.visible = false;
        stats.dom.style.display = "none";
      } else stats.dom.style.display = "block";
    },
    update(ms: number) {
      if (!active) return;
      stats.update();
      line.visible = displays.line;
      check.visible = displays.checkpoints;
      coll.visible = displays.colliders;
      if (coll.visible) {
        const d = g.world.sim.debugRender();
        const a = coll.geometry.getAttribute("position");
        if (!a || a.array.length !== d.vertices.length)
          coll.geometry.setAttribute(
            "position",
            new T.BufferAttribute(d.vertices, 3),
          );
        else {
          a.array.set(d.vertices);
          a.needsUpdate = true;
        }
        coll.frustumCulled = false;
      }
      const c = g.cars[0];
      p.textContent = [
        "Physics " + ms.toFixed(3) + " ms/step",
        Math.round(c.speed * 3.6) +
          " km/h   " +
          Math.round(c.drive.rpm) +
          " RPM   G" +
          c.drive.gear,
        "Steer " +
          (c.steer * 57.3).toFixed(1) +
          "°  Slip " +
          (c.slip * 57.3).toFixed(1) +
          "°",
        "Grip " + c.gripF.toFixed(2) + " / " + c.gripR.toFixed(2),
        "Turbo " + Math.round(c.drive.energy * 100) + "%",
        ...g.pilots
          .slice(1)
          .map(
            (a, i) =>
              "AI " +
              (i + 1) +
              "  " +
              Math.round(a.target * 3.6) +
              " km/h   WP " +
              a.waypoint,
          ),
      ].join("\n");
    },
  };
}
