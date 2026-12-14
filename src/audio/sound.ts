import { Howl, Howler } from "howler";
import { Options } from "../config/options";
import { Race } from "../core/race";
// Tiny PCM samples for Howler's one-shot voices.
function sample(freq: number, seconds: number, noise = false) {
  const n = Math.floor(22050 * seconds),
    data = new Uint8Array(44 + n),
    v = new DataView(data.buffer);
  const str = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) data[at + i] = s.charCodeAt(i);
  };
  str(0, "RIFF");
  v.setUint32(4, n + 36, true);
  str(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  for (const [pos, val] of [
    [20, 1],
    [22, 1],
    [24, 22050],
    [28, 22050],
    [32, 1],
    [34, 8],
  ])
    v.setUint16(pos, val, true);
  str(36, "data");
  v.setUint32(40, n, true);
  for (let j = 0; j < n; j++) {
    const t = j / 22050,
      k = j / n;
    const y = noise
      ? (Math.random() - 0.5) * 0.97 + Math.sin(t * freq * (8 - 4 * k)) * 0.48
      : Math.sin(t * freq * 6.283) * 0.6 + Math.sin(t * freq * 12.566) * 0.16;
    data[44 + j] =
      128 + 122 * y * Math.min(1, j / 50) * (1 - k) ** (noise ? 3 : 1);
  }
  return "data:audio/wav;base64," + btoa(String.fromCharCode(...data));
}
export class Sound {
  ctx?: AudioContext;
  voices: Howl[] = [];
  loops: { osc: OscillatorNode; gain: GainNode }[] = [];
  bus?: GainNode;
  music?: GainNode;
  fx?: GainNode;
  noise?: AudioBuffer;
  step = 0;
  next = 0;
  gear = 1;
  last = "";
  hit = 0;
  constructor(
    public o: Options,
    public game: Race,
  ) {}
  wake() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    Howler.autoSuspend = false;
    this.voices = [
      [930, 0.085],
      [460, 0.34],
      [1020, 0.49],
      [120, 0.41],
      [180, 0.12],
      [1480, 0.41],
    ].map(
      ([f, s], i) =>
        new Howl({ src: [sample(f, s, i === 3 || i === 4)], format: ["wav"] }),
    );
    const c = (this.ctx = Howler.ctx);
    if (!c) return;
    const gain = () => {
      const g = c.createGain();
      g.gain.value = 0;
      g.connect(Howler.masterGain);
      return g;
    };
    this.bus = gain();
    this.music = gain();
    this.fx = gain();
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const low = c.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 680;
    low.connect(this.bus);
    for (let i = 0; i < 7; i++) {
      const osc = c.createOscillator(),
        gain = c.createGain();
      osc.type = i === 0 ? "sawtooth" : i === 3 ? "triangle" : "sine";
      gain.gain.value = 0;
      osc.connect(gain);
      gain.connect(i < 4 ? low : this.fx);
      osc.start();
      this.loops.push({ osc, gain });
    }
    this.apply();
  }
  apply() {
    if (!this.ctx) return;
    Howler.volume(this.o.mute ? 0 : this.o.master / 100);
    this.voices.forEach((v) => v.volume(this.o.effects / 120));
  }
  play(i: number, rate = 1, vol = 1) {
    const sound = this.voices[i];
    if (!sound || !this.o.effects) return;
    const id = sound.play();
    sound.rate(rate, id);
    sound.volume((vol * this.o.effects) / 120, id);
  }
  impact(strength: number, dist: number) {
    if (!this.ctx || this.ctx.currentTime < this.hit || dist > 42) return;
    this.hit = this.ctx.currentTime + 0.095;
    this.play(
      3,
      0.78 + Math.random() * 0.46,
      Math.min(1, strength * 0.16) / (1 + dist * 0.12),
    );
  }
  pause() {
    this.voices.forEach((v) => v.stop());
    this.update();
  }
  update() {
    const c = this.ctx;
    if (!c) return;
    const g = this.game,
      p = g.cars[0],
      o = this.o,
      now = c.currentTime;
    const running = g.mode === "countdown" || g.mode === "race";
    const smooth = (a: AudioParam, v: number) =>
      a.setTargetAtTime(v, now, 0.035);
    smooth(this.bus!.gain, running ? o.engine / 100 : 0);
    smooth(this.fx!.gain, running ? o.effects / 100 : 0);
    smooth(this.music!.gain, g.mode === "paused" ? 0 : o.music / 100);
    if (this.last !== g.call && running) {
      this.last = g.call;
      if (g.call) this.play(g.call === "GO!" || g.call === "FINAL LAP" ? 2 : 1);
    }
    if (running && this.gear !== p.drive.gear) {
      this.gear = p.drive.gear;
      this.play(4, 1, 0.6);
    }
    const f = p.drive.rpm / 60,
      load = (0.48 + p.load * 0.44) * (p.drive.shift ? 0.28 : 1);
    const set = (i: number, freq: number, v: number) => {
      const l = this.loops[i];
      smooth(l.osc.frequency, freq);
      smooth(l.gain.gain, v);
    };
    set(0, 1.5 * f, 0.19 * load);
    set(1, 3 * f, 0.22 * load);
    set(2, 6.02 * f, 0.067 * load);
    set(3, 3 * f + 2, 0.12 * load);
    set(4, 803 + Math.sin(now * 31) * 50 + p.speed * 3, p.drift * 0.108);
    set(5, 1050 + Math.cos(now * 77) * 80, p.drift * 0.052);
    set(6, 605 + f * 6, p.drive.turbo ? 0.075 : 0);
    if (g.mode === "paused") return;
    if (this.next < now) this.next = now + 0.02;
    while (this.next < now + 0.16) {
      this.beat(this.next, this.step++);
      this.next += 60 / 138 / 4;
    }
  }
  beat(time: number, n: number) {
    const c = this.ctx!;
    const voice = (
      midi: number,
      len: number,
      vol: number,
      type: OscillatorType | "hat",
      fall = false,
    ) => {
      const env = c.createGain(),
        node = type === "hat" ? c.createBufferSource() : c.createOscillator();
      if ("frequency" in node) {
        node.type = type as OscillatorType;
        node.frequency.value = 440 * 2 ** ((midi - 69) / 12);
        if (fall) {
          node.frequency.setValueAtTime(147, time);
          node.frequency.exponentialRampToValueAtTime(39, time + 0.086);
        }
      } else node.buffer = this.noise!;
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(vol, time + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, time + len);
      node.connect(env);
      env.connect(this.music!);
      node.start(time);
      node.stop(time + len + 0.02);
    };
    const root = [38, 34, 41, 36, 38, 34, 36, 33][(n >> 4) % 8],
      j = n % 16;
    if (j % 4 === 0) voice(36, 0.29, 0.51, "sine", true);
    if (j % 8 === 4) voice(0, 0.19, 0.144, "hat");
    if (j % 2 === 0) voice(0, 0.069, j % 4 === 2 ? 0.068 : 0.033, "hat");
    if (j % 4 !== 0)
      voice(root + (j % 4 === 3 ? 12 : 0), 0.18, 0.128, "triangle");
    if ([0, 3, 6, 8, 11, 14].includes(j))
      voice(
        root + 24 + [7, 12, 15, 19, 12, 10, 7, 3][(n >> 1) % 8],
        0.31,
        0.039,
        "square",
      );
    if (n % 64 >= 32 && j % 4 === 2)
      voice(root + 24 + (root === 38 ? 3 : 4), 0.48, 0.054, "triangle");
  }
  finish() {
    const win = this.game.entries[0].place === 1;
    this.play(5, 0.5);
    if (this.ctx)
      for (const [j, n] of (win
        ? [62, 66, 69, 74, 78]
        : [62, 65, 69]
      ).entries())
        this.voiceFinish(n, j);
  }
  voiceFinish(n: number, j: number) {
    const c = this.ctx!,
      osc = c.createOscillator(),
      a = c.createGain(),
      t = c.currentTime + j * 0.12;
    osc.frequency.value = 440 * 2 ** ((n - 69) / 12);
    a.gain.setValueAtTime(this.o.effects * 0.0015 + 0.00001, t);
    a.gain.exponentialRampToValueAtTime(0.00001, t + 0.58);
    osc.connect(a);
    a.connect(Howler.masterGain);
    osc.start(t);
    osc.stop(t + 0.6);
  }
}
