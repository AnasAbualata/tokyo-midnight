import { portable, iphone, canInstall, install, download } from "./offline";
import { mobile } from "./touch";
import { Race } from "../core/race";
import { defaults, Options, presets, save } from "../config/options";
import { translate, formatTime } from "../localization/text";
type Key = keyof Options;
const categories: Record<string, Key[]> = {
  video: [
    "preset",
    "resolution",
    "snap",
    "dither",
    "crt",
    "filter",
    "shadows",
    "smoke",
    "distance",
    "map",
    "shake",
    "fps",
    "limit",
  ],
  audio: ["master", "engine", "music", "effects", "mute"],
  controls: ["sensitivity", "assist", "response"],
  language: ["lang"],
};
const choices: Partial<Record<Key, (string | number)[]>> = {
  preset: ["low", "medium", "high"],
  resolution: [270, 360, 480, 540, 720, 900, 1080],
  smoke: ["low", "medium", "high"],
  shadows: ["low", "medium", "high"],
  distance: [180, 230, 300, 380, 460, 540, 640],
  limit: [30, 60, 90, 120, 144, 240],
  lang: ["en", "ar"],
  difficulty: ["medium", "hard"],
};
const controls = [
  ["W", "accel"],
  ["S", "brake"],
  ["A / D", "steer"],
  ["SPACE", "drift"],
  ["LEFT SHIFT", "boost"],
  ["C", "camera"],
  ["R", "recover"],
  ["ESC", "pause"],
];
export class Menu {
  el = document.querySelector("main")!;
  page = "";
  tab = "video";
  index = 0;
  draft = { ...defaults };
  constructor(
    public game: Race,
    public o: Options,
    public apply: () => void,
    public reset: (menu: boolean) => void,
    public sound: () => void,
  ) {
    this.el.addEventListener("click", (e) => {
      const button = (e.target as HTMLElement).closest("button");
      if (button) {
        const r = button.querySelector("b")?.getBoundingClientRect();
        const back =
          r &&
          e.clientX >= r.left &&
          e.clientX <= r.right &&
          (this.el.dir === "rtl"
            ? e.clientX > r.right - r.width * 0.34
            : e.clientX < r.left + r.width * 0.34);
        this.act(button.dataset.action!, back ? -1 : 1);
      }
    });
    this.el.addEventListener("pointermove", (e) => {
      const btn = (e.target as HTMLElement).closest("button");
      if (btn) this.select(this.buttons.indexOf(btn), false);
    });
    document.addEventListener("fullscreenchange", () => {
      if (this.page === "settings") this.render();
    });
    this.render();
  }
  get buttons() {
    return [...this.el.querySelectorAll("button")];
  }
  get active() {
    return this.page === "settings" ? this.draft : this.o;
  }
  t = (key: string) => translate(key, this.active.lang);
  select(i: number, scroll = true) {
    const all = this.buttons;
    if (!all.length) return;
    this.index = (i + all.length) % all.length;
    all.forEach((b, n) => b.classList.toggle("selected", n === this.index));
    if (scroll) all[this.index].scrollIntoView({ block: "nearest" });
  }
  open(page = "") {
    this.index = 0;
    this.page = page;
    this.render();
  }
  key(code: string) {
    const g = this.game;
    if (code === "Escape") {
      if (this.page) this.open();
      else if (g.mode === "paused") {
        g.resume();
        this.open();
      } else {
        g.pause();
        this.open();
      }
      this.sound();
      return;
    }
    if (!this.buttons.length) return;
    const right = code === "ArrowRight",
      left = code === "ArrowLeft";
    if (code === "ArrowUp" || code === "ArrowDown") {
      this.select(this.index + (code === "ArrowUp" ? -1 : 1));
      this.sound();
    }
    const action = this.buttons[this.index]?.dataset.action || "";
    if ((left || right) && action.startsWith("tab-")) {
      const tabs = Object.keys(categories),
        i = tabs.indexOf(this.tab);
      this.act("tab-" + tabs[(i + (right ? 1 : 3)) % 4], 1);
    } else if (
      code === "Enter" ||
      code === "Space" ||
      ((left || right) && (action.startsWith("@") || action === "difficulty"))
    )
      this.act(action, left ? -1 : 1);
  }
  act(action: string, dir: number) {
    this.sound();
    const g = this.game,
      o = this.o;
    if (action === "start" || action === "yesrestart" || action === "yesmenu") {
      this.reset(action === "yesmenu");
      this.open();
      return;
    }
    if (action === "resume") {
      g.resume();
      this.open();
      return;
    }
    if (action === "restart" || action === "menu") {
      this.open(action);
      return;
    }
    if (action === "back" || action === "cancel") {
      this.open();
      return;
    }
    if (action === "settings") {
      this.draft = { ...o };
      this.tab = "video";
      this.open("settings");
      return;
    }
    if (action === "download") {
      download();
      return;
    }
    if (action === "install") {
      install();
      this.open();
      return;
    }
    if (action === "help" || action === "getGame") {
      this.open(action);
      return;
    }
    if (action === "screen") {
      if (!document.fullscreenEnabled) return;
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen().catch(() => {});
      return;
    }
    if (action === "apply") {
      Object.assign(o, this.draft);
      save(localStorage, o);
      this.apply();
      this.open();
      return;
    }
    if (action === "defaults") this.draft = { ...defaults };
    if (action === "en" || action === "ar") {
      o.lang = action;
      save(localStorage, o);
      this.apply();
    }
    if (action.startsWith("tab-")) {
      this.tab = action.slice(4);
      this.index = Object.keys(categories).indexOf(this.tab);
    }
    if (action.startsWith("@") || action === "difficulty") {
      const k = action.replace("@", "") as Key,
        obj = this.active,
        v = obj[k],
        list = choices[k];
      let next;
      if (typeof v === "boolean") next = !v;
      else if (list)
        next = list[(list.indexOf(v) + list.length + dir) % list.length];
      else {
        const lo = k === "response" || k === "sensitivity" ? 40 : 0,
          hi = lo ? 180 : 100;
        next = +v + dir * 5;
        if (next > hi) next = lo;
        if (next < lo) next = hi;
      }
      Object.assign(obj, { [k]: next });
      if (k === "preset")
        Object.assign(obj, presets[next as keyof typeof presets]);
      else if (k in presets.low) obj.preset = "custom";
      if (obj === o) {
        save(localStorage, o);
        this.apply();
      }
    }
    this.render();
  }
  render() {
    const g = this.game,
      t = this.t,
      a = this.active;
    const btn = (id: string, text = t(id), extra = "") =>
      '<button data-action="' +
      id +
      '"><span>' +
      text +
      "</span>" +
      extra +
      "</button>";
    const controlsTable = mobile
      ? "<p>" +
        (a.lang === "ar"
          ? "وجّه بالأسهم واضغط بنزين للتسارع. اضغط فرامل باستمرار للرجوع. استخدم درفت مع الانعطاف، وتوربو للتسارع المعزز. ↻ لاستعادة السيارة و◉ للكاميرا وⅡ للإيقاف."
          : "Steer with the arrows. Hold GAS to accelerate or BRAKE to stop and reverse. Tap DRIFT while turning. Hold TURBO to boost and accelerate. ↻ recovers your car, ◉ switches camera and Ⅱ pauses.") +
        "</p>"
      : '<div class="keys">' +
        controls
          .map(
            ([key, name]) =>
              '<div><kbd dir="ltr">' + key + "</kbd>" + t(name) + "</div>",
          )
          .join("") +
        "</div><p>" +
        t("hint") +
        "</p>";
    const title = (k: string) => "<h2>" + t(k) + "</h2>";
    this.el.dir = a.lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = a.lang;
    let html = "";
    if (this.page === "settings") {
      const row = (k: Key) => {
        const v = a[k],
          unit =
            k === "resolution"
              ? "p"
              : k === "distance"
                ? " m"
                : k === "limit"
                  ? ""
                  : "%";
        const shown =
          typeof v === "boolean"
            ? t(v ? "on" : "off")
            : typeof v === "string"
              ? t(v)
              : v + unit;
        return btn(
          "@" + k,
          t(k === "lang" ? "language" : k),
          "<b>‹ " + shown + " ›</b>",
        );
      };
      html =
        title("settings") +
        "<nav>" +
        Object.keys(categories)
          .map((k) => btn("tab-" + k, t(k), k === this.tab ? "<i></i>" : ""))
          .join("") +
        "</nav><article>" +
        categories[this.tab].map(row).join("") +
        (this.tab === "video" && document.fullscreenEnabled
          ? btn(
              "screen",
              t("screen"),
              "<b>" + t(document.fullscreenElement ? "on" : "off") + "</b>",
            )
          : this.tab === "controls"
            ? controlsTable
            : "") +
        "</article><footer>" +
        btn("apply") +
        btn("defaults") +
        btn("back") +
        "</footer>";
    } else if (this.page === "getGame") {
      html =
        title("getGame") +
        "<p>" +
        t(iphone ? "iosHelp" : "otherHelp") +
        '</p><p class="offline-ok">' +
        t("ready") +
        '</p><p class="offline-wait">' +
        t("waiting") +
        "</p>" +
        (canInstall() ? btn("install") : "") +
        (iphone ? "" : btn("download")) +
        btn("back");
    } else if (this.page === "help")
      html = title("help") + controlsTable + btn("back");
    else if (this.page)
      html =
        title(this.page === "menu" ? "confirmMenu" : "confirmRestart") +
        "<p>" +
        t("lost") +
        "</p>" +
        btn("cancel") +
        btn("yes" + this.page, t(this.page));
    else if (g.mode === "paused")
      html =
        title("pause") +
        ["resume", "restart", "settings", "menu"].map((k) => btn(k)).join("");
    else if (g.mode === "results") {
      const e = g.entries[0];
      html =
        (e.place === 1 ? "<b>" + t("finish") + "</b>" : "") +
        title(e.place === 1 ? "victory" : "finish") +
        "<article>" +
        [
          ["position", e.place + " / 3"],
          ["winner", t(["red", "yellow", "blue"][g.order[0]])],
          ["time", formatTime(e.finish)],
          ["best", formatTime(e.best)],
        ]
          .map(
            ([k, v]) => "<label>" + t(k) + '<b dir="ltr">' + v + "</b></label>",
          )
          .join("") +
        "</article>" +
        btn("restart") +
        btn("menu");
    } else if (g.mode === "menu") {
      html =
        '<div class="logo"><div dir="ltr"><em>TOKYO</em><strong>MIDNIGHT</strong></div><small>' +
        t("sub") +
        "</small></div><section>" +
        btn("start") +
        btn(
          "difficulty",
          t("difficulty"),
          "<b>‹ " + t(a.difficulty) + " ›</b>",
        ) +
        btn("settings") +
        btn("help") +
        '</section><aside dir="ltr">' +
        (portable ? "" : btn("getGame")) +
        btn("en", "EN", a.lang === "en" ? "<i></i>" : "") +
        " / " +
        btn("ar", "AR", a.lang === "ar" ? "<i></i>" : "") +
        '</aside><div class="legend"><kbd>↑ ↓</kbd> ' +
        t("move") +
        " <kbd>ENTER</kbd> " +
        t("enter") +
        "</div>";
    }
    const main = g.mode === "menu" && !this.page;
    this.el.className = main
      ? "title"
      : this.page === "settings"
        ? "overlay options"
        : "overlay";
    this.el.hidden = !html;
    this.el.innerHTML =
      main || !html ? html : "<section>" + html + "</section>";
    this.select(this.index);
  }
}
