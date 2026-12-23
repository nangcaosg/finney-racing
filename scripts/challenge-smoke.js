import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";

const server = await preview({
  preview: { host: "localhost", port: 4174, strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.goto("http://localhost:4174");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("10 phút").click();
  await button("Bỏ qua").click();
  await button("2–3 tuổi").click();
  await button("Explore Mode").click();
  assert.equal(await button("Challenge Mode").count(), 0);
  const sum = (await page.locator(".sum").innerText())
    .match(/\d+/g)
    .reduce((total, n) => total + Number(n), 0);
  for (const digit of String(sum)) await button(digit).click();
  await page.locator(".keypad button").last().click();
  await button("Challenge Mode").click();
  await page.locator(".hubtop button").click();
  await button("▶ PLAY!").click();
  await page.getByLabel("Energy 3 of 3").waitFor();
  await page.waitForFunction(() =>
    document.querySelector(".gates").style.getPropertyValue("--gate-0"),
  );
  if (process.env.SNAPSHOT) await page.screenshot({ path: "v11-track.png" });

  const firstGate = page.locator(".zones button").first();
  await firstGate.click();
  await page.locator(".free").waitFor();
  for (let round = 1; round < 7; round++) {
    await page
      .locator(".progress")
      .getByText(new RegExp(round + 1 + "/8"))
      .waitFor();
    const hazard = page.locator(".zones button[data-hazard]");
    if (round % 2) {
      const energy = await page.locator(".energy").getAttribute("aria-label");
      await hazard.click();
      if (energy === "Energy 1 of 3") break;
    } else {
      await page.locator(".zones button").first().click();
    }
    await page
      .locator(".free")
      .or(page.getByRole("heading", { name: "Pit Stop" }))
      .waitFor();
    if (await page.getByRole("heading", { name: "Pit Stop" }).count()) break;
    if (round === 3) await page.locator(".free button").nth(1).click();
    if (round === 4) await page.locator(".free button").nth(2).click();
  }
  await page.getByRole("heading", { name: "Pit Stop" }).waitFor();
  await page.getByText(/Best streak/).waitFor();
  await button("TRY AGAIN").click();
  await page.getByLabel("Energy 3 of 3").waitFor();
  await page.locator(".progress").getByText(/1\/8/).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Explore default, parental gate, curved track, Challenge damage, Pit Stop and retry passed",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
