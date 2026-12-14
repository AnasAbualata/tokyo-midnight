import { length } from "../src/track/route";
import { test, expect } from "@playwright/test";
import type { Race } from "../src/core/race";
import type { View } from "../src/rendering/view";
declare global {
  interface Window {
    midnight: { game: Race; view: View; fps: number; ms: number };
  }
}
test("Tokyo Midnight | full keyboard and menu loop", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    console.log(e);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text());
      errors.push(m.text());
    }
  });
  const shot = async (name: string) => {
    await page.screenshot({ path: "docs/screenshots/" + name + ".png" });
  };
  const btn = (id: string) => page.locator('[data-action="' + id + '"]');
  const state = () => page.evaluate(() => window.midnight.game.mode);
  const key = (s: string) => page.keyboard.press(s);
  await page.goto("/");
  await expect(btn("start")).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1100);
  console.log(
    await page.evaluate(() => {
      const gl = window.midnight.view.renderer.getContext(),
        ext = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
      };
    }),
  );
  await shot("menu");
  await key("ArrowDown");
  await key("ArrowRight");
  await expect(btn("difficulty")).toContainText("Hard");
  await key("ArrowLeft");
  await btn("help").click();
  await expect(page.locator(".keys")).toContainText("SPACE");
  await key("Escape");
  await btn("ar").click();
  await expect(page.locator("main")).toHaveAttribute("dir", "rtl");
  await expect(btn("start")).toContainText("ابدأ");
  await page.evaluate(() => document.fonts.ready);
  await shot("arabic");
  await btn("en").click();
  await key("ArrowUp");
  await btn("start").click();
  await expect.poll(state).toBe("countdown");
  await shot("grid");
  await key("Escape");
  const tick = await page.evaluate(() => window.midnight.game.ticks);
  await shot("pause");
  await btn("settings").click();
  await shot("settings");
  await btn("@crt").click();
  await btn("tab-audio").click();
  await btn("@music").click();
  await btn("apply").click();
  await expect(btn("resume")).toBeVisible();
  expect(await page.evaluate(() => window.midnight.game.ticks)).toBe(tick);
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage["tokyo-midnight-v1"]).music,
    ),
  ).toBe(43);
  await btn("settings").click();
  await btn("@crt").click();
  await btn("apply").click();
  await key("Escape");
  await page.keyboard.down("KeyW");
  await page.waitForFunction(
    () => window.midnight.game.cars[0].speed > 14,
    null,
    { timeout: 30000 },
  );
  await page.keyboard.down("ShiftLeft");
  await page.waitForFunction(
    () => window.midnight.game.cars[0].drive.energy < 0.93,
  );
  await shot("race");
  await page.screenshot({
    path: "docs/screenshots/hud.png",
    clip: { x: 920, y: 480, width: 360, height: 240 },
  });
  console.log(
    "Running",
    await page.evaluate(() => ({
      fps: window.midnight.fps,
      physics: window.midnight.ms,
      speed: window.midnight.game.cars[0].speed * 3.6,
    })),
  );
  await page.keyboard.up("ShiftLeft");
  await page.keyboard.down("KeyD");
  await page.keyboard.down("Space");
  await page.waitForFunction(() => window.midnight.game.cars[0].drift > 0.56);
  await page.waitForTimeout(180);
  await shot("drift");
  await page.keyboard.up("Space");
  await page.keyboard.up("KeyD");
  await page.keyboard.up("KeyW");
  await key("KeyR");
  await key("KeyC");
  expect(await page.evaluate(() => window.midnight.view.mode)).toBe(1);
  await page.waitForTimeout(750);
  await shot("high");
  await key("KeyC");
  await page.waitForTimeout(1100);
  await shot("hood");
  await key("KeyC");
  await key("Escape");
  await btn("restart").click();
  await btn("cancel").click();
  await btn("restart").click();
  await btn("yesrestart").click();
  await expect.poll(state).toBe("countdown");
  expect(await page.evaluate(() => window.midnight.game.cars[0].speed)).toBe(0);
  await key("Escape");
  await btn("menu").click();
  await btn("yesmenu").click();
  await expect.poll(state).toBe("menu");
  await key("F2");
  await expect(page.locator("pre")).toContainText("Grip");
  await key("F2");
  expect(errors).toEqual([]);
});

test("three legal laps to the results panel", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  await page.locator("[data-action=start]").click();
  // Drive with the actual pilot at accelerated simulation speed, then let the live loop coast home.
  const gates = await page.evaluate((line) => {
    const g = window.midnight.game,
      driver = g.pilots[0];
    for (let i = 0; i < 240 * 120 && g.cars[0].s < line - 4; i++) {
      g.step(driver.input(g.cars[0], g.cars, true, g.time));
    }
    return g.entries[0].next;
  }, 3 * length);
  expect(gates).toBe(72);
  await expect(page.locator("h2")).toHaveText("Victory", { timeout: 15000 });
  expect(await page.evaluate(() => window.midnight.game.entries[0].place)).toBe(
    1,
  );
  await page.screenshot({ path: "docs/screenshots/results.png" });
  await page.locator("[data-action=menu]").click();
  await page.locator("[data-action=yesmenu]").click();
  await expect(page.locator("[data-action=start]")).toBeVisible();
  expect(errors).toEqual([]);
});
