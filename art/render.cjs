// Renders art/ink.js to src/assets/*.webp with Playwright's Chromium (needs `playwright` installed globally or locally).
const { chromium } = require("playwright");
const { writeFileSync } = require("fs");
const { join } = require("path");
const pieces = { paper: [1100, 1100, 0.5], ronin: [900, 1240, 0.72], enso: [520, 520, 0.6], slash: [900, 200, 0.6] };
(async () => {
  const only = process.argv.slice(2);
  const b = await chromium.launch();
  await Promise.all(Object.entries(pieces).filter(([n]) => !only.length || only.includes(n)).map(async ([name, [w, h, q]]) => {
    const p = await b.newPage();
    p.on("pageerror", (e) => { console.error(name, e.message); process.exitCode = 1; });
    await p.addScriptTag({ path: join(__dirname, "ink.js") });
    const url = await p.evaluate(([n, w, h, q]) => { const c = document.createElement("canvas"); ink(n, w, h, c); return c.toDataURL("image/webp", q); }, [name, w, h, q]);
    const buf = Buffer.from(url.split(",")[1], "base64");
    writeFileSync(join(__dirname, "../src/assets", `${name}.webp`), buf);
    console.log(name, Math.round(buf.length / 1024) + " KB");
  }));
  await b.close();
})();
