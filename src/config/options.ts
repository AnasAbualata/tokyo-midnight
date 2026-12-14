export const defaults = {
  lang: "en",
  difficulty: "medium",
  master: 75,
  engine: 65,
  music: 38,
  effects: 75,
  mute: false,
  preset: "medium",
  resolution: 480,
  snap: true,
  dither: true,
  crt: false,
  filter: false,
  shadows: "medium",
  smoke: "medium",
  distance: 380,
  map: true,
  shake: true,
  fps: false,
  limit: 60,
  sensitivity: 100,
  assist: true,
  response: 100,
};
export type Options = typeof defaults;
export const presets = {
  low: {
    resolution: 360,
    smoke: "low",
    distance: 230,
    shadows: "low",
    snap: false,
    dither: false,
  },
  medium: {
    resolution: 480,
    smoke: "medium",
    distance: 380,
    shadows: "medium",
    snap: true,
    dither: true,
  },
  high: {
    resolution: 720,
    smoke: "high",
    distance: 540,
    shadows: "high",
    snap: true,
    dither: true,
  },
};
export const storeKey = "tokyo-midnight-v1";
export function load(store: Pick<Storage, "getItem">): Options {
  const result = { ...defaults };
  try {
    const saved = JSON.parse(store.getItem(storeKey) || "{}");
    for (const k of Object.keys(defaults) as (keyof Options)[])
      if (typeof saved[k] === typeof defaults[k])
        Object.assign(result, { [k]: saved[k] });
  } catch {
    /* storage disabled */
  }
  return result;
}
export function save(store: Pick<Storage, "setItem">, o: Options) {
  try {
    store.setItem(storeKey, JSON.stringify(o));
  } catch {
    /* session only */
  }
}
