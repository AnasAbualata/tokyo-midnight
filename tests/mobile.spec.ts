import { test, expect } from "@playwright/test";
test.use({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 844, height: 390 },
});
test("phone steering, simultaneous pedals and rotation", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-action=start]").tap();
  const key = (k: string) => page.locator("[data-key=" + k + "]");
  await expect(key("KeyW")).toBeVisible();
  const session = await page.context().newCDPSession(page);
  const touch = async (type: "touchStart" | "touchEnd", ...keys: string[]) => {
    const touchPoints = await Promise.all(
      keys.map(async (k, id) => {
        const b = (await key(k).boundingBox())!;
        return { id, x: b.x + b.width / 2, y: b.y + b.height / 2 };
      }),
    );
    await session.send("Input.dispatchTouchEvent", { type, touchPoints });
  };
  await touch("touchStart", "KeyW", "ShiftLeft", "KeyD");
  await page.waitForFunction(() => window.midnight.game.cars[0].speed > 6);
  expect(
    await page.evaluate(() => window.midnight.game.cars[0].steer),
  ).toBeGreaterThan(0);
  expect(
    await page.evaluate(() => window.midnight.game.cars[0].drive.energy),
  ).toBeLessThan(1);
  await touch("touchEnd");
  await expect(page.locator(".held")).toHaveCount(0);
  await page.screenshot({ path: "release/land.png" });
  await key("Escape").tap();
  await page.locator("[data-action=resume]").tap();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.querySelector("canvas")!.width /
          document.querySelector("canvas")!.height,
      ),
    )
    .toBeGreaterThan(1.8);
  expect((await key("KeyW").boundingBox())!.width).toBeGreaterThanOrEqual(60);
  await key("KeyC").tap();
  await page.waitForTimeout(600);
  await page.screenshot({ path: "release/port.png" });
  await key("KeyR").tap();
  await key("Escape").tap();
  await expect(page.locator("[data-action=resume]")).toBeVisible();
});
