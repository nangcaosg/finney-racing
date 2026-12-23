import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.context().setOffline(true);
  await page.addInitScript(() => {
    window.targets = [];
    window.notes = 0;
    window.words = 0;
    const gain = AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime = function (...a) {
      window.targets.push(a[0]);
      return gain.apply(this, a);
    };
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...a) {
      window.notes++;
      return start.apply(this, a);
    };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener("playing", () => window.words++, { once: true });
      return play.call(this);
    };
    window.SpeechRecognition = class {
      processLocally = false;
      start() {
        window.listener = this;
        this.onstart();
      }
      abort() {
        window.listener = null;
      }
    };
  });
  await page.goto(new URL("../Finney-Racing.html", import.meta.url).href);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("10 phút");
  await click("Bỏ qua");
  await click("2–3 tuổi");
  await click("▶ PLAY!");
  await page.waitForFunction(() => window.notes > 1);
  await click("☝ TAP → MIC");
  await click("Bật mic");
  await page.waitForFunction(
    () => window.listener && window.targets.at(-1) === 0.15,
  );
  await page.evaluate(() => {
    window.targets = [];
    window.listener.onresult({
      results: [
        Object.assign(
          [{ transcript: document.querySelector(".gates button").textContent }],
          { isFinal: false },
        ),
      ],
    });
  });
  await page.waitForFunction(
    () => window.words === 1 && window.targets.includes(0.15),
  );
  await page.waitForFunction(() => window.targets.at(-1) === 1);
  await page.locator(".free").waitFor();
  await click("Âm thanh");
  await page.waitForFunction(() => window.targets.at(-1) === 0);
  const notes = await page.evaluate(() => window.notes);
  await page.waitForTimeout(1500);
  assert.equal(await page.evaluate(() => window.notes), notes);
  await click("Âm thanh");
  await page.waitForFunction((n) => window.notes > n, notes);
  assert.deepEqual(errors, []);
  console.log(
    "Offline standalone: music, simulated interim speech, word playback, duck/restore and mute passed",
  );
} finally {
  await browser.close();
}
