import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ serviceWorkers: "block" });
  await p.route("**/assets/Scene-*.js", (route) => route.abort());
  await p.goto("http://localhost:4173");
  await p.waitForSelector("#loading button");
  assert.match(await p.locator("#loading").innerText(), /Retry/i);
  console.log("Interrupted download shows retry action");
} finally {
  await b.close();
}
