export const mobile =
  navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches;
export class TouchPad {
  root = document.createElement("div");
  pointers = new Map<number, string>();
  language = "";
  labels = [
    ["Escape", "Ⅱ", "Ⅱ", "Pause", "إيقاف"],
    ["KeyC", "◉", "◉", "Camera", "كاميرا"],
    ["KeyR", "↻", "↻", "Recover", "استعادة"],
    ["KeyA", "◀", "◀", "Left", "يسار"],
    ["KeyD", "▶", "▶", "Right", "يمين"],
    ["Space", "Drift", "درفت"],
    ["ShiftLeft", "Turbo", "توربو"],
    ["KeyS", "Brake", "فرامل"],
    ["KeyW", "Gas", "بنزين"],
  ];
  constructor(action: (code: string) => void) {
    if (!mobile) return;
    document.body.classList.add("mobile");
    this.root.id = "pad";
    this.root.hidden = true;
    document.body.append(this.root);
    this.root.oncontextmenu = (e) => e.preventDefault();
    for (const [i, [code]] of this.labels.entries()) {
      const b = document.createElement("button");
      b.dataset.key = code;
      this.root.append(b);
      b.onpointerdown = (e) => {
        e.preventDefault();
        if (i < 3) {
          action(code);
          return;
        }
        b.setPointerCapture(e.pointerId);
        this.pointers.set(e.pointerId, code);
        b.classList.add("held");
      };
      b.onlostpointercapture =
        b.onpointerup =
        b.onpointercancel =
          (e) => {
            this.pointers.delete(e.pointerId);
            if (!this.has(code)) b.classList.remove("held");
          };
    }
  }
  has(code: string) {
    for (const v of this.pointers.values()) if (v === code) return true;
    return false;
  }
  clear() {
    this.pointers.clear();
    this.root
      .querySelectorAll(".held")
      .forEach((b) => b.classList.remove("held"));
  }
  show(active: boolean, lang: string) {
    if (!mobile) return;
    if (this.root.hidden === active) {
      this.root.hidden = !active;
      this.clear();
    }
    if (this.language === lang) return;
    this.language = lang;
    const n = lang === "ar" ? 2 : 1;
    this.labels.forEach((a, i) => {
      const b = this.root.children[i];
      b.textContent = a[n];
      b.setAttribute("aria-label", a[n + 2] || a[n]);
    });
  }
}

export const playWidth = () =>
  mobile ? Math.max(innerWidth, innerHeight) : innerWidth;
export const playHeight = () =>
  mobile ? Math.min(innerWidth, innerHeight) : innerHeight;
export function fitScreen() {
  if (!mobile) return;
  const body = document.body;
  body.style.width = playWidth() + "px";
  body.style.height = playHeight() + "px";
  body.classList.toggle("turned", innerWidth < innerHeight);
}
export function setupScreen() {
  if (!mobile) return;
  fitScreen();
  // Pointer events drive the car. Cancel only native race gestures on Safari.
  const blockRaceGesture = (event: Event) => {
    if (document.querySelector("main")?.hidden && event.cancelable)
      event.preventDefault();
  };
  for (const type of [
    "gesturestart",
    "gesturechange",
    "touchstart",
    "touchmove",
    "touchend",
  ]) {
    document.addEventListener(type, blockRaceGesture, { passive: false });
  }
  const lock = async () => {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (mode: string) => Promise<void>;
    };
    try {
      await orientation?.lock?.("landscape");
    } catch {
      /* CSS rotation remains active */
    }
    fitScreen();
  };
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) void lock();
    else fitScreen();
  });
  document.addEventListener(
    "click",
    (e) => {
      if (
        (e.target as Element).closest(
          '[data-action="screen"],[data-action="getGame"],[data-action="download"],[data-action="install"]',
        )
      )
        return;
      if (document.fullscreenElement || !document.fullscreenEnabled) {
        void lock();
        return;
      }
      void document.documentElement
        .requestFullscreen({ navigationUI: "hide" })
        .catch(lock);
    },
    { once: true, capture: true },
  );
  if (matchMedia("(display-mode: standalone)").matches) void lock();
}
