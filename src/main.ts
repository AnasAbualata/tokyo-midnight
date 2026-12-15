import { setupOffline } from "./ui/offline";
import { TouchPad, setupScreen, fitScreen } from "./ui/touch";
import R from "@dimforge/rapier3d-compat";
import { Race } from "./core/race";
import { View } from "./rendering/view";
import { Hud } from "./ui/hud";
import { Menu } from "./ui/menu";
import { Sound } from "./audio/sound";
import { load } from "./config/options";
import { dt } from "./config/car";
import "./ui/style.css";
setupScreen();
setupOffline();
await R.init();
const game = new Race(),
  options = load(localStorage),
  view = new View(game, options);
const hud = new Hud(game, options),
  sound = new Sound(options, game),
  keys = new Set<string>();
let then = performance.now(),
  acc = 0,
  next = then,
  fps = 0,
  frames = 0,
  sample = then,
  ms = 0,
  clock = 0;
function configure() {
  game.hard = options.difficulty === "hard";
  game.assist = options.assist;
  game.sensitivity = options.sensitivity / 100;
  view.configure();
  hud.resize();
  sound.apply();
}
function reset(menu: boolean) {
  keys.clear();
  game.reset(menu);
  view.fx.clear();
  sound.last = "";
  acc = 0;
  view.mode = 0;
  view.heading = 0;
  view.back = 7.2;
  view.height = 2.18;
  view.pitch = 0.083;
  view.fov = 53;
  hud.rpm = 900;
  hud.speed = 0;
}
configure();
const menu = new Menu(game, options, configure, reset, () => sound.play(0));
const pad = new TouchPad((k) => {
  if (k === "Escape") {
    keys.clear();
    pad.clear();
    menu.key(k);
    sound.pause();
  }
  if (k === "KeyC") view.mode = (view.mode + 1) % 3;
  if (k === "KeyR") {
    game.recover();
    view.heading = game.cars[0].h;
  }
});
const down = (key: string) => keys.has(key) || pad.has(key);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) window.dispatchEvent(new Event("blur"));
});
window.addEventListener("touchend", () => sound.wake(), { passive: true });
game.world.impact = (id, strength, x, z) => {
  const c = game.cars[id],
    p = game.cars[0];
  view.fx.impact(id, strength, x, z);
  sound.impact(strength, Math.hypot(c.x - p.x, c.z - p.z));
};
let debug: ReturnType<typeof import("./debug/tools").tools> | undefined;
if (import.meta.env.DEV) {
  Object.assign(window, {
    midnight: {
      game,
      view,
      options,
      get fps() {
        return fps;
      },
      get ms() {
        return ms;
      },
    },
  });
  window.addEventListener("keydown", async (e) => {
    if (e.code === "F2" && !e.repeat) {
      e.preventDefault();
      if (!debug) debug = (await import("./debug/tools")).tools(view);
      else debug.toggle();
    }
  });
}
window.addEventListener("resize", () => {
  fitScreen();
  pad.clear();
  view.configure();
  hud.resize();
});
window.addEventListener("pointerdown", () => sound.wake());
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.code;
  if (
    [
      "ArrowDown",
      "ArrowUp",
      "ArrowRight",
      "ArrowLeft",
      "Enter",
      "Space",
      "Escape",
      "ShiftLeft",
      "KeyA",
      "KeyD",
      "KeyW",
      "KeyS",
      "KeyR",
      "KeyC",
    ].includes(k)
  )
    e.preventDefault();
  else return;
  sound.wake();
  if (k === "Escape" || !menu.el.hidden) {
    if (!e.repeat) {
      keys.clear();
      const wasPlaying = game.mode === "race" || game.mode === "countdown";
      menu.key(k);
      if (wasPlaying && game.mode === "paused") sound.pause();
    }
    return;
  }
  keys.add(k);
  if (!e.repeat && k === "KeyR" && game.mode === "race") {
    game.recover();
    view.heading = game.cars[0].h;
  }
  if (!e.repeat && k === "KeyC") view.mode = (view.mode + 1) % 3;
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => {
  keys.clear();
  pad.clear();
  if (game.mode === "race" || game.mode === "countdown") {
    game.pause();
    menu.open();
    sound.pause();
  }
});
const input = { gas: 0, brake: 0, turn: 0, boost: false, slide: false };
function frame(now: number) {
  requestAnimationFrame(frame);
  if (now < next - 0.7) return;
  const interval = 1000 / options.limit;
  next = Math.max(next + interval, now + interval * 0.45);
  const delta = Math.max(0, Math.min(0.25, (now - then) / 1000));
  then = now;
  frames++;
  if (now - sample > 750) {
    fps = (1000 * frames) / (now - sample);
    frames = 0;
    sample = now;
  }
  pad.show(!!menu.el.hidden, options.lang);
  const paused = game.mode === "paused";
  if (!paused) {
    clock += delta;
    acc += delta;
    input.gas = +(down("KeyW") || pad.has("ShiftLeft"));
    input.brake = +down("KeyS");
    input.turn = +down("KeyD") - +down("KeyA");
    input.boost = down("ShiftLeft");
    input.slide = down("Space");
    const t = performance.now(),
      prior = game.mode;
    let steps = 0;
    while (acc >= dt) {
      game.step(input);
      acc -= dt;
      steps++;
    }
    if (steps) ms = (performance.now() - t) / steps;
    if (prior !== game.mode && game.mode === "results") {
      keys.clear();
      sound.finish();
      menu.open();
    }
    if (!game.entries.every((e) => e.place))
      view.fx.update(delta, options.smoke);
  }
  sound.update();
  debug?.update(ms);
  view.draw(acc / dt, paused ? 0 : delta, clock);
  hud.draw(paused ? 0 : delta, fps);
}
requestAnimationFrame(frame);
window.addEventListener("pagehide", (e) => {
  if (!e.persisted) game.world.dispose();
});
