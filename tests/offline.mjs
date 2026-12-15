import { chromium, webkit, devices } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const server = await preview({ preview: { port: 4197, strictPort: true } });
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch(
      engine === chromium ? { channel: "chrome" } : {},
    );
    try {
      const ctx = await browser.newContext({
        ...devices["iPhone 13"],
        viewport: { width: 844, height: 390 },
      });
      const p = await ctx.newPage();
      p.setDefaultTimeout(11000);
      p.on("pageerror", (e) => console.log(e.message.slice(0, 120)));
      p.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 100));
      });
      const action = (k) => p.locator("[data-action=" + k + "]");
      await p.goto("http://localhost:4197/");
      await action("getGame").tap();
      await p.waitForSelector(".offline-ok");
      await action("back").tap();
      await action("start").tap();
      await p.locator("#pad").waitFor();
      for (let i = 0; i < 5; i++) {
        await p.locator("[data-key=KeyW]").tap();
        await p.touchscreen.tap(310, 225);
      }
      assert.equal(await p.evaluate(() => visualViewport.scale), 1);
      await p.locator("[data-key=Escape]").tap();
      await action("resume").tap();
      await ctx.setOffline(true);
      await p.reload();
      await action("start").waitFor();
      console.log(engine.name(), "taps, pause, offline reload passed");
      if (engine === chromium) {
        const desk = await browser.newPage();
        await desk.goto("http://localhost:4197/");
        await desk.locator("[data-action=getGame]").click();
        const download = desk.waitForEvent("download");
        await desk.locator("[data-action=download]").click();
        await (await download).saveAs("release/offline.html");
        await desk.context().setOffline(true);
        await desk.goto(pathToFileURL("release/offline.html").href);
        await desk.locator("[data-action=start]").click({ timeout: 9000 });
        await desk.keyboard.press("Escape");
        await desk.locator("[data-action=resume]").waitFor({ timeout: 4000 });
        console.log("Downloaded file runs offline");
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  await server.close();
}
