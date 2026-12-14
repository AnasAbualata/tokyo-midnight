import { preview } from "vite";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4186, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.PW_CHANNEL || "chrome",
  });
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("request", (r) => {
    if (!/^(http:\/\/127\.0\.0\.1:4186\/|data:|blob:)/.test(r.url()))
      errors.push(r.url());
  });
  // Observe actual post-pass draw calls, plus the signal reaching the audio output.
  await p.addInitScript(() => {
    window.samples = [];
    const draw = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      if (args[1] === 6 && !this.getParameter(this.FRAMEBUFFER_BINDING))
        window.samples.push(performance.now());
      return draw.apply(this, args);
    };
    const link = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (...args) {
      // Ignore the one-frame silent buffer Howler uses to unlock playback.
      if (this instanceof GainNode && args[0] === this.context.destination) {
        window.audioTap = this.context.createAnalyser();
        link.call(this, window.audioTap);
      }
      return link.apply(this, args);
    };
  });
  await p.goto("http://127.0.0.1:4186/");
  await p.locator("[data-action=start]").waitFor({ timeout: 15000 });
  assert.equal(await p.evaluate(() => typeof window.midnight), "undefined");
  await p.keyboard.press("Enter");
  await p.keyboard.down("KeyW");
  await p.waitForTimeout(4300);
  await p.evaluate(() => (window.samples.length = 0));
  await p.waitForTimeout(5200);
  const stats = await p.evaluate(() => {
    const t = window.samples,
      delta = t
        .slice(1)
        .map((x, i) => x - t[i])
        .sort((a, b) => a - b);
    const bins = new Float32Array(window.audioTap.fftSize);
    window.audioTap.getFloatTimeDomainData(bins);
    return {
      draws: t.length,
      fps: ((t.length - 1) * 1000) / (t.at(-1) - t[0]),
      medianMs: delta[Math.floor(delta.length * 0.5)],
      p95Ms: delta[Math.floor(delta.length * 0.95)],
      peak: Math.max(...bins),
    };
  });
  console.log(stats);
  assert.ok(stats.draws > 0);
  assert.ok(stats.peak > 0.001);
  await p.keyboard.up("KeyW");
  await p.keyboard.press("Escape");
  await p.locator("[data-action=resume]").waitFor({ timeout: 5000 });
  await p.waitForTimeout(650);
  const quiet = await p.evaluate(() => {
    const samples = new Float32Array(window.audioTap.fftSize);
    window.audioTap.getFloatTimeDomainData(samples);
    return Math.max(...samples.map((x) => Math.abs(x)));
  });
  console.log({ pausedPeak: quiet });
  assert.ok(quiet < 0.001);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.httpServer.closeAllConnections();
  await server.close();
}
