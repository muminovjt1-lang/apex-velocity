import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const base = process.argv[2] || "http://localhost:4173";
const p = await browser.newPage({
  viewport: { width: 960, height: 540 },
  hasTouch: true,
});
p.setDefaultTimeout(90000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const click = (s) => p.locator(s).first().click(),
  key = (s) => p.keyboard.press(s);
const snap = async (n) => {
  await p.waitForTimeout(750);
  await p.screenshot({ path: "screenshots/" + n + ".jpg", quality: 91 });
  console.log(n);
};
const ready = () => p.waitForSelector("#loading", { state: "detached" });
try {
  await p.goto(base);
  await ready();
  await snap("menu");
  await click('[title="Fullscreen"]');
  await p.waitForFunction(() => !!document.fullscreenElement);
  await click('[title="Fullscreen"]');
  await click("nav button:nth-child(2)");
  await click('[aria-label="Next car"]');
  await click('[aria-label="#00dafa"]');
  await snap("garage");
  await key("Escape");
  await click("nav button:nth-child(4)");
  await p.locator("select").nth(1).selectOption("1");
  await p.reload();
  await ready();
  const saved = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("apex-velocity-v1")),
  );
  assert.equal(saved.car, 1);
  assert.equal(saved.custom[1].color, "#00dafa");
  assert.equal(saved.quality, 1);
  console.log("save OK");
  await click("nav button");
  await click(".panel .primary");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => Number(document.querySelector("#speed")?.textContent) > 70,
  );
  await snap("race");
  await click('[title="Pause"]');
  await click(".overlay .primary");
  await click('[title="Pause"]');
  await click(".overlay .row");
  await p.keyboard.up("w");
  await p.keyboard.down("w");
  await p.waitForSelector(".overlay h3", { timeout: 240000 });
  await p.keyboard.up("w");
  await snap("results");
  await key("Escape");
  for (const i of [1, 2, 3, 4]) {
    await click("nav button");
    await click(".modes button:nth-child(" + (i + 1) + ")");
    await p
      .locator("select")
      .first()
      .selectOption(String(i % 4));
    await click(".panel .primary");
    await p.waitForSelector("#speed");
    if (i === 1) {
      await p.setViewportSize({ width: 390, height: 844 });
      const b = await p.locator(".touch button:last-child").boundingBox();
      const c = await p.context().newCDPSession(p);
      await c.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: b.x + 8, y: b.y + 10 }],
      });
      await p.waitForFunction(
        () => Number(document.querySelector("#speed")?.textContent) > 20,
      );
      await c.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await snap("mobile");
      await p.setViewportSize({ width: 800, height: 450 });
      for (let j = 0; j < 4; j++) await click('[title="Camera"]');
    }
    await snap("mode-" + i);
    await key("Escape");
    await click(".overlay .row:last-child");
  }
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.context().setOffline(true);
  await p.reload();
  await ready();
  await click("nav button");
  await click(".modes button:nth-child(2)");
  await click(".panel .primary");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => Number(document.querySelector("#speed")?.textContent) > 10,
  );
  console.log("offline OK");
  assert.deepEqual(errors, []);
} finally {
  console.log("errors", errors);
  await browser.close();
}
