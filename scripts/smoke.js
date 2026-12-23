import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  plugins: [{
    name: "redirect-index-like-cloudflare",
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url !== "/index.html") return next();
        response.writeHead(307, { Location: "/" });
        response.end();
      });
    },
  }],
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
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error));
  await page.addInitScript(() => {
    window.musicNotes = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.musicNotes++;
      return start.apply(this, args);
    };
  });
  assert.equal((await page.request.get("http://localhost:4173/index.html", { maxRedirects: 0 })).status(), 307);
  await page.goto("http://localhost:4173");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.reload();
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await tap("10 phút");
  await tap("Bỏ qua");
  await tap("2–3 tuổi");
  await page.waitForFunction(() => window.musicNotes > 1);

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
    await page.locator(".gates").waitFor();
    const lane = [0, 2, 1][i % 3];
    const target = page.locator(".zones button").nth(lane);
    const word = await target.textContent();
    await target.tap();
    await page.locator('#track[data-lane="' + lane + '"]').waitFor();
    await page.locator(".ok").waitFor();
    assert.equal(await page.locator(".gates .highlighted").getAttribute("aria-label"), word);
    assert.equal(await page.locator(".word-feedback strong").innerText(), word);
    if (i === 0) await shot("turbo");
    await page.locator(".ok").waitFor({ state: "hidden" });
    if (i < 7) {
      await page.locator(".free").waitFor();
      if (i === 1)
        await page
          .locator(".free button")
          .nth((lane + 1) % 3)
          .tap();
      if (i === 0) {
        await page.waitForTimeout(850);
        await shot("collectibles");
      }
    }
  }
  await page.getByText("Round Complete!").waitFor();
  await shot("complete");
  await tap("PLAY AGAIN");
  await page.getByText("1/8", { exact: false }).waitFor();
  await page.locator(".word-feedback").waitFor();
  assert.equal(await page.locator(".gates .highlighted").getAttribute("aria-label"), await page.locator(".word-feedback strong").innerText());
  assert.equal(await page.locator(".ok").count(), 0);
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
  assert.deepEqual(pageErrors, []);
  console.log("Offline music, eight gates, pause, replay, topics, portrait passed");
} finally {
  await browser.close();
  server.httpServer.close();
}
