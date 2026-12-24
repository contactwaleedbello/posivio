// Opens every specimen page in a real browser, tests it, then uses it as a visitor would. Needs playwright and axe-core:
//   AXE=/path/to/axe-core/axe.min.js node verify.cjs [folder for pictures]
const { chromium } = require("playwright");
const { readFileSync } = require("node:fs");
const { join, normalize, extname } = require("node:path");
const http = require("node:http"), os = require("node:os");
const axe = readFileSync(process.env.AXE || require.resolve("axe-core/axe.min.js"), "utf8");
const out = process.argv[2];
const kinds = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
const server = http.createServer((q, s) => { const f = normalize(join(__dirname, q.url.split(/[?#]/)[0])); try { if (!f.startsWith(__dirname) || !kinds[extname(f)]) throw 0; const b = readFileSync(f); s.writeHead(200, { "content-type": kinds[extname(f)] }); s.end(b); } catch { s.writeHead(404); s.end(); } });
// Browse is tested three times: on arrival, with results, and with none.
const pages = ["home", "install", "browse", "browse?q=education", "browse?q=volcano", "record", "record-gaps", "record-long", "parts"];
const problems = []; let views = 0, stops = 0;
let steps = 0;
const data = JSON.parse(readFileSync(join(__dirname, "../../../data/opportunities.json"), "utf8")), listings = data.opportunities ?? data;

// Uses the pages: each line is one thing a visitor does and what must be true after it.
async function use(b, width) {
  const c = await b.newContext({ viewport: { width, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] }), p = await c.newPage();
  const at = (n) => `http://127.0.0.1:${server.address().port}/specimen/${n}`;
  p.on("pageerror", (e) => problems.push(`use ${width}: ${e}`));
  const is = async (what, fn, arg) => { steps++; let ok = false; try { ok = await p.evaluate(fn, arg); } catch (e) { what += ` (${e.message.split("\n")[0]})`; } if (!ok) problems.push(`use ${width}: ${what}`); };
  await p.addInitScript(() => { window.see = (s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility()).length; window.said = () => ` ${document.querySelector("#count").textContent} `; });
  await p.goto(at("browse.html"));
  await is("arrival: three new, two fellowships, five grants, no results", () => see(".start .card") === 5 && see(".start .card-feature") === 2 && see(".start tbody tr") === 5 && see(".results") === 0);
  await is("search is on the first screen", () => { const r = document.querySelector("#q").getBoundingClientRect(); return r.bottom < innerHeight / 2; });
  await p.click(".searchbar button"); await is("an empty search explains itself and stays put", () => see("#hint") === 1 && document.activeElement.id === "q" && see(".start .card") === 5);
  await p.fill("#q", "Education"); await p.keyboard.press("Enter");
  const real = (t, type) => listings.filter((o) => (!type || o.type === type) && [o.title, o.organization, o.description, o.country, o.region, o.category, ...(o.theme ?? []), ...(o.eligibility ?? [])].filter(Boolean).join(" ").toLowerCase().includes(t)).length;
  await is("a search swaps the sections for results", () => see(".start .card") === 0 && see(".results tbody tr") > 0 && location.search === "?q=Education");
  await p.uncheck("#hide"); await is("the count is every match in the dataset", (n) => said().includes(` ${n} `), real("education"));
  await is("closed listings come last", () => { const r = [...document.querySelectorAll(".results tbody tr")]; const m = r.filter((x) => x.dataset.text.includes("education")).slice(0); const first = m.findIndex((x) => x.dataset.closed); return first < 0 || m.slice(first).every((x) => x.dataset.closed); });
  await p.selectOption("#type", "grant"); await is("the type menu narrows at once", (n) => said().includes(` ${n} `) && location.search.includes("type=grant"), real("education", "grant"));
  await p.selectOption("#sort", "deadline"); await is("soonest deadline first", () => { const d = [...document.querySelectorAll(".results tbody tr:not([hidden])")].filter((x) => !x.dataset.closed).map((x) => x.dataset.deadline); return d.length > 1 && d.join() === [...d].sort().join(); });
  await p.click(".results-bar [data-clear]"); await is("clearing shows the whole register", (n) => said().includes(` ${n} `) && !document.querySelector("#hide").checked, listings.length);
  await is("30 at a time", () => see(".results tbody tr") === 30);
  await p.click("#more button"); await is("more adds 30 and moves focus to the first new one", () => see(".results tbody tr") === 60 && document.activeElement === document.querySelectorAll(".results tbody tr")[30].querySelector("a"));
  await p.fill("#q", "volcano"); await p.keyboard.press("Enter"); await is("no match says so and shows no table", () => see("#empty") === 1 && see(".results table") === 0 && document.querySelector("#empty-text").textContent.includes("volcano"));
  await p.goBack(); await is("Back returns to the results before", () => see(".results tbody tr") === 30);
  await p.goto(at("browse.html")); await p.click('a[href="browse.html?type=fellowship"]'); await is("All fellowships opens only fellowships", () => see(".results tbody tr") > 0 && [...document.querySelectorAll(".results tbody tr:not([hidden])")].every((r) => r.dataset.type === "fellowship") && scrollY === 0);
  await p.click("#more button"); await is("more, in a filtered list, focuses the first new match", () => { const r = document.activeElement.closest("tr"); return r?.checkVisibility() && r.dataset.type === "fellowship" && [...document.querySelectorAll(".results tbody tr")].filter((x) => x.checkVisibility()).indexOf(r) === 30; });
  await is("no line above the first listing on a phone", () => innerWidth > 900 || getComputedStyle([...document.querySelectorAll(".results tbody tr")].find((r) => r.checkVisibility())).borderTopWidth === "0px");
  await p.goBack(); await is("Back returns to the sections", () => see(".start .card") === 5 && see(".results") === 0);
  await p.click(".chip >> nth=3"); await is("a theme link searches", () => document.querySelector("#q").value === "women" && said().includes("women"));
  const gone = listings.find((o) => o.deadline && o.deadline < "2026-12-24" && listings.filter((x) => x.title.includes(o.title)).length === 1).title;
  await p.fill("#q", gone); await p.keyboard.press("Enter"); await is("a hidden match is offered", () => see("#empty-hidden") === 1); await p.click("[data-show-passed]"); await is("and shown when asked for", () => see(".results tbody tr") > 0);
  await p.goto(at("home.html")); await p.click(".copy-row .button"); await is("the link is copied and the page says so", async () => (await navigator.clipboard.readText()) === "https://posivio.fly.dev/mcp" && document.querySelector(".copy-row .button").textContent === "Copied to clipboard");
  await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error("blocked")); }); await p.click(".copy-row .button"); await is("a blocked copy selects the link and explains", () => see(".copy-block .message") === 1 && getSelection().toString().includes("posivio.fly.dev"));
  await p.click(".door button"); await is("an empty homepage search explains itself", () => see("#door-hint") === 1 && document.activeElement.id === "door");
  await p.fill("#door", "women"); await p.keyboard.press("Enter"); await p.waitForURL(/browse/); await is("the homepage search opens results", () => see(".results tbody tr") > 0 && said().includes("women"));
  await p.goto(at("home.html")); await p.click('.tiles a[href="install.html#a52"]'); await p.waitForURL(/install/); await is("a tile opens that assistant's steps only", () => document.querySelector("#a52").open && document.querySelectorAll("details[open]").length === 1);
  await c.close();
}
async function without(b) { // scripts off
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false }), p = await c.newPage(); steps++;
  await p.goto(`http://127.0.0.1:${server.address().port}/specimen/browse.html`);
  const seen = [await p.locator(".results tbody tr").count(), await p.locator(".results tbody tr >> nth=200").isVisible(), await p.locator(".searchbar").isVisible(), await p.locator(".results-bar").isVisible(), await p.locator("noscript .message").isVisible()];
  if (seen.join() !== `${listings.length},true,false,false,true`) problems.push(`without scripts: ${seen}`);
  await c.close();
}
(async () => {
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const at = (n) => `http://127.0.0.1:${server.address().port}/specimen/${n.replace(/\?|$/, (m) => ".html" + m)}`;
  const b = await chromium.launch();
  const jobs = ["light", "dark"].flatMap((scheme) => [1280, 900, 720, 390, 320].flatMap((width) => pages.map((name) => ({ scheme, width, name }))));
  jobs.push(...[1280, 640].flatMap((width) => pages.map((name) => ({ scheme: "light", width, name, big: true })))); // the reader has doubled their text size
  const run = async ({ scheme, width, name, big }) => {
    const c = await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, bypassCSP: true });
    const p = await c.newPage(), id = `${name} ${width} ${scheme}${big ? " double text" : ""}`; views++;
    p.on("console", (m) => m.type() === "error" && !/favicon/.test(m.location().url) && problems.push(`${id}: ${m.text()}`));
    await p.goto(at(name)); if (name === "install") await p.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.removeAttribute("name"); d.open = true; })); // test every assistant's steps
    if (big) await p.addStyleTag({ content: "html { font-size: 200%; }" }); await p.addScriptTag({ content: axe });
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
        const inline = e.tagName === "A" && e.parentElement.matches("p") ; // links inside a sentence are exempt, and a card is the target of its own link
        if (vis(e) && h < 23.9 && !inline && !e.matches(".card-link")) bad.push(`target ${h.toFixed(1)}px high: ${e.textContent.trim().slice(0, 30)}`);
      }
      if (matchMedia("(prefers-color-scheme: dark)").matches !== dark) bad.push("wrong theme");
      return [...new Set(bad)];
    }, scheme === "dark")).map((x) => `${id}: ${x}`));
    if (!big && (width === 1280 || width === 390)) { // every tab stop must show the ring
      await p.evaluate(() => { document.querySelectorAll("a").forEach((a) => a.addEventListener("click", (e) => e.preventDefault())); });
      const n = await p.evaluate(() => [...document.querySelectorAll('a[href],button,select,input,summary,[tabindex="0"]')].filter((e) => e.checkVisibility()).length);
      for (let i = 0; i < n; i++) {
        await p.keyboard.press("Tab"); stops++;
        const f = await p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e), r = e.getBoundingClientRect(); return { n: e.textContent.trim().slice(0, 30) || e.type, ok: s.outlineStyle === "solid" && parseFloat(s.outlineWidth) === 3 && r.width > 1 && r.bottom > 0 && r.top < innerHeight }; });
        if (!f.ok) problems.push(`${id}: no visible ring on ${f.n}`);
      }
    }
    if (out && !big && (width === 1280 || width === 390)) { const q = await (await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, deviceScaleFactor: 2 })).newPage(); await q.goto(at(name)); await q.screenshot({ path: join(out, `${name.replace("?q=", "-")}-${width}-${scheme}.png`), fullPage: true }); await q.close(); }
    await c.close();
  };
  // a few views at a time, one worker per processor core
  await Promise.all(Array.from({ length: Math.max(2, os.cpus().length) }, async () => { for (let j; (j = jobs.shift()); ) await run(j); }));
  await Promise.all([1280, 390].map((w) => use(b, w))); await without(b);
  await b.close(); server.close();
  console.log(`${views} views, ${stops} tab stops, ${steps} actions`); const groups = new Map(); // one line per fault, however many views show it
  for (const x of new Set(problems)) { const i = x.indexOf(": "), what = x.slice(i + 2).replace(/\d+(\.\d+)?/g, "N"); groups.set(what, [...(groups.get(what) ?? []), x]); }
  for (const [, xs] of groups) console.log(`PROBLEM ${xs[0]}${xs.length > 1 ? ` (and ${xs.length - 1} more views)` : ""}`);
  console.log(`${groups.size} problems`);
  process.exitCode = problems.length ? 1 : 0;
})();
