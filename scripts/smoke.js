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
    viewport: { width: 390, height: 844 },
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
  await page.locator('#track[data-lane="1"]').waitFor();
  for (const [word, lane] of [
    ["apple", 0],
    ["cake", 2],
  ]) {
    const box = await page
      .getByRole("button", { name: word, exact: true })
      .boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await page.locator('#track[data-lane="' + lane + '"]').waitFor();
    assert.ok((await page.locator("output").textContent()) !== "1×");
    await page.waitForFunction(
      (w) =>
        ![...document.querySelectorAll(".gates button")].some(
          (b) => b.textContent === w,
        ),
      word,
    );
  }
  console.log("Offline tap passed", await page.locator("header").innerText());
  assert.match(await page.locator("header").innerText(), /⭐ [2-6]/);
  if (process.env.SNAPSHOT)
    await page.screenshot({ path: process.env.SNAPSHOT });
} finally {
  await browser.close();
  server.httpServer.close();
}
