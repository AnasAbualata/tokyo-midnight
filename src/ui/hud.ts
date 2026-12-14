import { playWidth, playHeight } from "../ui/touch";
import { mobile } from "./touch";
import { Race } from "../core/race";
import { route, at } from "../track/route";
import { translate, formatTime } from "../localization/text";
import { Options } from "../config/options";
import { approach, angle } from "../config/car";
export class Hud {
  canvas = document.querySelector<HTMLCanvasElement>("#hud")!;
  ctx = this.canvas.getContext("2d")!;
  rpm = 0;
  speed = 0;
  constructor(
    public game: Race,
    public o: Options,
  ) {
    this.resize();
  }
  resize() {
    this.canvas.width = playWidth() * devicePixelRatio;
    this.canvas.height = playHeight() * devicePixelRatio;
  }
  text(
    s: string,
    x: number,
    y: number,
    size: number,
    align: CanvasTextAlign = "center",
    color = "#fff",
    font = "'Russo One'",
  ) {
    const c = this.ctx;
    c.font = size + "px " + font + ', "Noto Sans Arabic", sans-serif';
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.fillText(s, x, y);
  }
  dial(x: number, y: number, r: number, tach: boolean, value: number) {
    const c = this.ctx,
      max = tach ? 10 : 280,
      n = tach ? 50 : 28;
    c.save();
    c.translate(x, y);
    const circle = (size: number, color: string) => {
      c.beginPath();
      c.arc(0, 0, size, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    };
    circle(r + 3, "#050614");
    circle(r + 1, "#96a0b3");
    circle(r - 1, "#090b12f5");
    const pos = (t: number) => Math.PI * (0.74 + 1.52 * t);
    for (let i = 0; i <= n; i++) {
      const a = pos(i / n),
        big = i % (tach ? 5 : 4) === 0;
      const u = Math.cos(a),
        v = Math.sin(a),
        color = tach && i >= 40 ? "#ff3446" : "#f7f7ed";
      c.beginPath();
      c.moveTo(u * (r - 5), v * (r - 5));
      c.lineTo(u * (r - (big ? 15 : 10)), v * (r - (big ? 15 : 10)));
      c.strokeStyle = color;
      c.lineWidth = big ? 2.7 : 1.1;
      c.stroke();
      if (big)
        this.text(
          String((i * max) / n),
          u * (r - 24),
          v * (r - 24),
          tach ? 14 : 9,
          "center",
          color,
        );
    }
    this.text(
      translate(tach ? "rpm" : "speed", this.o.lang),
      0,
      tach ? 26 : 15,
      tach ? 11 : 10,
      "center",
      "#dae0eb",
    );
    c.save();
    c.rotate(pos(Math.min(1, value / max)));
    c.beginPath();
    c.moveTo(-12, -2.6);
    c.lineTo(r - 10, 0);
    c.lineTo(-12, 2.6);
    c.fillStyle = "#ff3029";
    c.fill();
    c.restore();
    circle(6, "#a6212c");
    circle(3, "#f3a49a");
    c.restore();
  }
  draw(delta: number, fps: number) {
    const c = this.ctx,
      g = this.game,
      o = this.o,
      p = g.cars[0],
      e = g.entries[0];
    const t = (k: string) => translate(k, o.lang),
      w = this.canvas.width,
      h = this.canvas.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    const s = mobile ? Math.min(w / 680, h / 590) : Math.min(w / 960, h / 720),
      W = w / s,
      H = h / s;
    c.scale(s, s);
    if (o.fps) this.text(Math.round(fps) + " FPS", W / 2, 22, 16);
    if (g.mode === "menu") return;
    c.shadowColor = "#040510";
    c.shadowOffsetX = 2 * s;
    c.shadowOffsetY = 2 * s;
    c.shadowBlur = 2;
    const left = o.lang === "ar" ? W - 34 : 34,
      right = W - left,
      dir = left < right ? 1 : -1;
    for (const [key, val, x] of [
      ["position", g.order.indexOf(0) + 1, left],
      ["lap", e.lap, left + dir * 127],
    ] as const) {
      this.text(t(key).toUpperCase(), x + dir * 39, 33, 16);
      this.text(String(val), x + dir * 19, 70, 46);
      this.text("/ 3", x + dir * 62, 75, 21, "center", "#cbd4eb");
    }
    for (const [i, key] of ["time", "best"].entries()) {
      this.text(
        t(key).toUpperCase(),
        right - dir * 160,
        37 + i * 30,
        15,
        dir === 1 ? "right" : "left",
        i ? "#ffdc95" : "#fff",
      );
      this.text(
        formatTime(
          i
            ? e.best
            : Math.max(0, Number.isFinite(e.finish) ? e.finish : g.time),
        ),
        right - dir * 73,
        37 + i * 30,
        22,
        "center",
        i ? "#ffdc95" : "#fff",
      );
    }
    if (o.map) {
      c.save();
      c.translate(44, mobile ? 120 : H - 184);
      if (mobile) c.scale(0.8, 0.8);
      c.scale(0.225, 0.225);
      c.beginPath();
      for (const p of route) c.lineTo(p.x, p.z + 312);
      c.closePath();
      c.lineJoin = "round";
      c.strokeStyle = "#070b17";
      c.lineWidth = 29;
      c.stroke();
      c.strokeStyle = "#dfe3f0";
      c.lineWidth = 12;
      c.stroke();
      for (let i = 2; i >= 0; i--) {
        const a = g.cars[i];
        c.fillStyle = ["#ff3237", "#ffda22", "#3883ff"][i];
        c.beginPath();
        c.arc(a.x, a.z + 312, i ? 16 : 22, 0, 7);
        c.fill();
        c.lineWidth = 5;
        c.stroke();
      }
      c.restore();
    }
    c.shadowOffsetX = c.shadowOffsetY = c.shadowBlur = 0;
    if (mobile) {
      const y = H - ((playWidth() < 460 ? 176 : 35) * devicePixelRatio) / s;
      c.save();
      c.translate(W / 2, y);
      c.fillStyle = "#030718c9";
      c.fillRect(-85, -43, 170, 60);
      this.text(String(Math.round(p.speed * 3.6)), -39, -19, 30);
      this.text(t("speed"), 10, -17, 14);
      this.text(
        p.drive.gear < 0 ? "R" : String(p.drive.gear),
        60,
        -19,
        26,
        "center",
        "#ffce78",
      );
      for (let j = 0; j < 20; j++) {
        c.fillStyle = j < p.drive.energy * 20 ? "#65cfff" : "#465066";
        c.fillRect(-78 + j * 8, 5, 6, 6);
      }
      if (p.drift > 0.08)
        this.text(t("drifting"), 0, -58, 22, "center", "#ffc262");
      c.restore();
    } else {
      c.save();
      c.translate(
        0,
        (-Math.max(25, playHeight() * 0.033) * devicePixelRatio) / s,
      );
      this.rpm = approach(this.rpm, p.drive.rpm, delta * 18);
      this.speed = approach(this.speed, p.speed * 3.6, delta * 18);
      this.dial(W - 264, H - 99, 66, false, this.speed);
      this.dial(W - 104, H - 116, 91, true, this.rpm / 1000);
      this.text(
        Math.round(p.speed * 3.6)
          .toString()
          .padStart(3, "0"),
        W - 264,
        H - 55,
        19,
      );
      this.text(
        p.drive.gear === -1 ? "R" : String(p.drive.gear),
        W - 104,
        H - 60,
        34,
        "center",
        "#ffda91",
      );
      this.text(t("boost").toUpperCase(), W - 313, H - 16, 14, "left");
      for (let i = 0; i < 24; i++) {
        c.fillStyle =
          i < Math.round(24 * p.drive.energy)
            ? p.drive.turbo
              ? "#fff"
              : i < 18
                ? "#659eed"
                : "#ffaa47"
            : "#323542";
        c.fillRect(W - 246 + i * 9.1, H - 21, 7, 10);
      }
      if (p.drift > 0.08)
        this.text(t("drifting"), W - 250, H - 190, 23, "center", "#ffbb49");
      c.restore();
    }
    const call =
      g.call ||
      (p.speed > 4 &&
      Math.abs(angle(p.h + Math.atan2(p.v, p.u) - at(p.s).h)) > 2
        ? "wrong"
        : "");
    if (call) {
      c.save();
      c.translate(W / 2, H * 0.315);
      c.transform(1, 0, -0.14, 1, 0, 0);
      const size = call.length > 6 ? 46 : 79;
      this.text(t(call), 4, 5, size, "center", "#990f28");
      this.text(
        t(call),
        0,
        0,
        size,
        "center",
        call === "GO!" ? "#ffdf71" : "white",
      );
      c.restore();
    }
  }
}
