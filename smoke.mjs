import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const base = process.argv[2] || "http://localhost:4173";
const p = await b.newPage({ viewport: { width: 1040, height: 650 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("response", (r) => {
  if (r.status() >= 400) errors.push([r.status(), r.url()]);
});
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
p.setDefaultTimeout(90000);
const click = (s) => p.locator(s).first().click();
const snap = async (n) => {
  await p.waitForTimeout(550);
  await p.screenshot({ path: "screenshots/" + n + ".jpg", quality: 92 });
  console.log(n);
};
try {
  const response = await p.goto(base);
  assert.equal(response.status(), 200);
  await p.waitForSelector("#loading", { state: "detached" });
  await snap("menu");
  await click('[aria-label="Next car"]');
  await click("nav button:nth-child(2)");
  await click('[aria-label="#00dafa"]');
  await snap("garage");
  await p.keyboard.press("Escape");
  await click("nav button");
  await click(".panel .primary");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => Number(document.querySelector("#speed")?.textContent) > 60,
  );
  await snap("race");
  await p.keyboard.up("w");
  await p.keyboard.press("Escape");
  await click(".overlay .row:last-child");
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForSelector("#loading", { state: "detached" });
  await snap("phone-menu");
  await click("nav button");
  await click(".modes button:nth-child(2)");
  await p.locator("select").first().selectOption("1");
  await click(".panel .primary");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => Number(document.querySelector("#speed")?.textContent) > 10,
  );
  await snap("mobile");
  console.log("Offline driving OK");
  assert.deepEqual(errors, []);
} finally {
  console.log("errors", errors);
  await b.close();
}
