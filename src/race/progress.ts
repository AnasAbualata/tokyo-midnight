import { length } from "../track/route";
export const gates = 24;
export class Entry {
  next = 1;
  previous = -12;
  lap = 1;
  best = Infinity;
  split = 0;
  finish = Infinity;
  place = 0;
  get progress() {
    return Math.min(this.previous, (this.next * length) / gates);
  }
  advance(s: number, time: number, dt: number) {
    if (this.place || Number.isFinite(this.finish)) return;
    const old = this.previous;
    this.previous = s;
    const line = (this.next * length) / gates;
    if (s - old > 1.5 || s < line || old >= line) return;
    this.next++;
    if ((this.next - 1) % gates) return;
    const exact = time - (dt * (s - line)) / (s - old);
    this.best = Math.min(this.best, exact - this.split);
    this.split = exact;
    if (this.lap === 3) this.finish = exact;
    else this.lap++;
  }
}
export function rank(entries: Entry[]) {
  const order = entries
    .map((_, i) => i)
    .sort(
      (a, b) =>
        entries[a].finish - entries[b].finish ||
        entries[b].progress - entries[a].progress,
    );
  order.forEach((i, n) => {
    if (Number.isFinite(entries[i].finish) && !entries[i].place)
      entries[i].place = n + 1;
  });
  return order;
}
