import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
try {
  await p.goto(process.argv[2] || "http://localhost:4173");
  await p.waitForSelector("#loading", { state: "detached" });
  await p.screenshot({ path: "screenshots/phone-menu.jpg", quality: 90 });
  await p.locator('[aria-label="Next car"]').tap();
  await p.locator("nav button").first().tap();
  await p.locator(".modes button").nth(1).tap();
  await p.locator("select").first().selectOption("1");
  await p.locator(".panel .primary").tap();
  const box = await p.locator(".touch button:last-child").boundingBox();
  const c = await p.context().newCDPSession(p);
  await c.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + 8, y: box.y + 10 }],
  });
  await p.waitForFunction(
    () => Number(document.querySelector("#speed")?.textContent) > 25,
  );
  await p.screenshot({ path: "screenshots/mobile.jpg", quality: 90 });
  console.log("Mobile acceleration verified");
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await b.close();
}
