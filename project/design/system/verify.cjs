// Opens every specimen page in a real browser and tests it. Needs playwright and axe-core:
//   AXE=/path/to/axe-core/axe.min.js node verify.cjs [folder for pictures]
const { chromium } = require("playwright");
const { readFileSync } = require("node:fs");
const { join, normalize, extname } = require("node:path");
const http = require("node:http"), os = require("node:os");
const axe = readFileSync(process.env.AXE || require.resolve("axe-core/axe.min.js"), "utf8");
const out = process.argv[2];
const kinds = { ".html": "text/html", ".css": "text/css" };
const server = http.createServer((q, s) => { const f = normalize(join(__dirname, q.url.split(/[?#]/)[0])); try { if (!f.startsWith(__dirname) || !kinds[extname(f)]) throw 0; const b = readFileSync(f); s.writeHead(200, { "content-type": kinds[extname(f)] }); s.end(b); } catch { s.writeHead(404); s.end(); } });
const pages = ["home", "install", "browse", "record", "record-gaps", "record-long", "parts"];
const problems = []; let views = 0, stops = 0;
(async () => {
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const at = (n) => `http://127.0.0.1:${server.address().port}/specimen/${n}.html`;
  const b = await chromium.launch();
  const jobs = ["light", "dark"].flatMap((scheme) => [1280, 900, 720, 390, 320].flatMap((width) => pages.map((name) => ({ scheme, width, name }))));
  jobs.push(...[1280, 640].flatMap((width) => pages.map((name) => ({ scheme: "light", width, name, big: true })))); // the reader has doubled their text size
  const run = async ({ scheme, width, name, big }) => {
    const c = await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, bypassCSP: true });
    const p = await c.newPage(), id = `${name} ${width} ${scheme}${big ? " double text" : ""}`; views++;
    p.on("console", (m) => m.type() === "error" && !/favicon/.test(m.location().url) && problems.push(`${id}: ${m.text()}`));
    await p.goto(at(name)); if (big) await p.addStyleTag({ content: "html { font-size: 200%; }" }); await p.addScriptTag({ content: axe });
    const r = await p.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }));
    for (const v of r.violations) problems.push(`${id}: ${v.id} x${v.nodes.length} ${v.nodes[0].target} ${v.nodes[0].any?.[0]?.message ?? ""}`);
    problems.push(...(await p.evaluate((dark) => {
      const bad = [], vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
      if (document.documentElement.scrollWidth > innerWidth) bad.push(`scrolls sideways: ${document.documentElement.scrollWidth}`);
      for (const e of document.querySelectorAll("body *")) {
        const s = getComputedStyle(e), r = e.getBoundingClientRect();
        if (vis(e) && r.right > innerWidth + 1 && !e.closest("pre, .skip, thead")) bad.push(`sticks out: ${e.className || e.tagName}`);
        if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(s.fontSize) < 12) bad.push(`text under 12px: ${e.className}`);
        if (/Times/.test(s.fontFamily.split(",")[0])) bad.push(`wrong font: ${e.className || e.tagName}`);
      }
      for (const e of document.querySelectorAll("a,button,select,input")) {
        const h = (e.type === "checkbox" ? e.closest("label") : e).getBoundingClientRect().height;
        const inline = e.tagName === "A" && e.parentElement.matches("p") ; // links inside a sentence are exempt
        if (vis(e) && h < 23.9 && !inline) bad.push(`target ${h.toFixed(1)}px high: ${e.textContent.trim().slice(0, 30)}`);
      }
      if (matchMedia("(prefers-color-scheme: dark)").matches !== dark) bad.push("wrong theme");
      return [...new Set(bad)];
    }, scheme === "dark")).map((x) => `${id}: ${x}`));
    if (!big && (width === 1280 || width === 390)) { // every tab stop must show the ring
      await p.evaluate(() => { document.querySelectorAll("a").forEach((a) => a.addEventListener("click", (e) => e.preventDefault())); });
      const n = await p.evaluate(() => document.querySelectorAll('a[href],button,select,input,[tabindex="0"]').length);
      for (let i = 0; i < n; i++) {
        await p.keyboard.press("Tab"); stops++;
        const f = await p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e), r = e.getBoundingClientRect(); return { n: e.textContent.trim().slice(0, 30) || e.type, ok: s.outlineStyle === "solid" && parseFloat(s.outlineWidth) === 3 && r.width > 1 && r.bottom > 0 && r.top < innerHeight }; });
        if (!f.ok) problems.push(`${id}: no visible ring on ${f.n}`);
      }
    }
    if (out && !big && (width === 1280 || width === 390)) { const q = await (await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, deviceScaleFactor: 2 })).newPage(); await q.goto(at(name)); await q.screenshot({ path: join(out, `${name}-${width}-${scheme}.png`), fullPage: true }); await q.close(); }
    await c.close();
  };
  // a few views at a time, one worker per processor core
  await Promise.all(Array.from({ length: Math.max(2, os.cpus().length) }, async () => { for (let j; (j = jobs.shift()); ) await run(j); }));
  await b.close(); server.close();
  console.log(`${views} views, ${stops} tab stops`); const groups = new Map(); // one line per fault, however many views show it
  for (const x of new Set(problems)) { const i = x.indexOf(": "), what = x.slice(i + 2).replace(/\d+(\.\d+)?/g, "N"); groups.set(what, [...(groups.get(what) ?? []), x]); }
  for (const [, xs] of groups) console.log(`PROBLEM ${xs[0]}${xs.length > 1 ? ` (and ${xs.length - 1} more views)` : ""}`);
  console.log(`${groups.size} problems`);
  process.exitCode = problems.length ? 1 : 0;
})();
