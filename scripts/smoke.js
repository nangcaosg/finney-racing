import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "localhost", port: 4173, strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.BROWSER,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 540 },
    hasTouch: true,
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", console.error);
  await page.goto("http://localhost:4173");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await tap("10 phút");
  await tap("Bỏ qua");

  const shot = async (name) => {
    if (process.env.SNAPSHOT) await page.screenshot({ path: name + ".png" });
  };
  await shot("topics");
  await tap("▶ PLAY!");
  await page.locator('#track[data-lane="1"]').waitFor();
  await page.waitForTimeout(280);
  await shot("race");
  await tap("Ⅱ");
  await tap("Tiếp tục");
  for (let i = 0; i < 8; i++) {
    const lane = [0, 2, 1][i % 3];
    const target = page.locator(".zones button").nth(lane);
    await target.tap();
    await page.locator('#track[data-lane="' + lane + '"]').waitFor();
    await page.locator(".ok").waitFor();
    if (i === 0) await shot("turbo");
    await page.locator(".ok").waitFor({ state: "hidden" });
  }
  await page.getByText("Round Complete!").waitFor();
  await shot("complete");
  await tap("PLAY AGAIN");
  await page.getByText("1/8", { exact: false }).waitFor();
  await tap("Ⅱ");
  await tap("TOPICS");
  await tap("Food");
  await tap("▶ PLAY!");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(450);
  await shot("portrait");
  assert.equal(await page.locator(".gates button").count(), 3);
  await page.locator(".zones button").first().tap();
  await page.locator('#track[data-lane="0"]').waitFor();
  console.log("Offline eight gates, pause, replay, topics, portrait passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
