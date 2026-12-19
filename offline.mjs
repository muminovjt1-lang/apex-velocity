import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 640, height: 400 } });
const errors = [];
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
p.on("requestfailed", (r) => console.log(r.url(), r.failure()));
p.on("pageerror", (e) => errors.push(e.message));
try {
  await p.goto(process.argv[2] || "http://localhost:4173");
  await p.evaluate(() =>
    localStorage.setItem(
      "apex-velocity-v1",
      JSON.stringify({ quality: 1, scale: 60, mode: 1 }),
    ),
  );
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  await p.locator("nav button").first().click();
  await p.locator(".panel .primary").click();
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => Number(document.querySelector("#speed")?.textContent) > 12,
  );
  console.log("Offline driving verified");
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await browser.close();
}
