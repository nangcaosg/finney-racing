import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const server = await preview({
  preview: { host: "localhost", port: 4175, strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.BROWSER || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const start = async () => {
    await page.getByText("10 phút", { exact: true }).click();
    await button("Bỏ qua").click();
  };
  const unlock = async () => {
    await button("🔒 Parents").click();
    const sum = (await page.locator(".sum").innerText())
      .match(/\d+/g)
      .reduce((total, n) => total + Number(n), 0);
    for (const digit of String(sum)) await button(digit).click();
    await page.locator(".keypad button").last().click();
    await page.getByRole("heading", { name: "Góc phụ huynh" }).waitFor();
  };
  await page.goto("http://localhost:4175");
  const policy = await page.request.get("http://localhost:4175/privacy.html");
  assert.equal(policy.status(), 200);
  assert.match(await policy.text(), /Privacy Policy · Finney Racing/);

  await start();
  await button("2–3 tuổi").click();
  const nature = page.locator(".rail").getByText("Nature", { exact: true });
  assert.equal(await nature.count(), 0);
  await unlock();
  await page.getByText(/54\/203 từ/).waitFor();
  await button("5–8 tuổi").click();
  await page.getByText(/203\/203 từ/).waitFor();
  const download = page.waitForEvent("download");
  await button("Xuất dữ liệu JSON").click();
  const snapshot = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  assert.equal(snapshot.settings.find(({ id }) => id === "age").level, 3);

  await page.locator(".hubtop button").click();
  await nature.waitFor();
  await page.reload();
  await start();
  await nature.waitFor();

  await unlock();
  await button("Xóa dữ liệu gia đình").click();
  await button("Hủy").click();
  assert.equal(await button("Xác nhận xóa").count(), 0);
  await button("Xóa dữ liệu gia đình").click();
  await button("Xác nhận xóa").click();
  await start();
  await page.getByRole("heading", { name: "Chọn độ tuổi của bé" }).waitFor();
  console.log(
    "Age tiers, parental gate, local export/reset and bilingual policy passed",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
