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
  await is("arrival: the search, three new opportunities and nothing else", () => see(".start .card") === 3 && see("main h2") === 1 && see("main select, main [type=checkbox], main .chip, main table") === 0 && see(".results") === 0);
  const matched = listings.filter((o) => o.official_check && !(o.deadline < "2026-12-24"));
  await is("the line under the search counts the listings that match an official page", (n) => new RegExp(`\\b${n} open listings match`).test(document.querySelector(".hero-search .small").textContent), matched.length);
  await is("every new card matches an official page and dates it", (titles) => [...document.querySelectorAll(".start .card")].every((c) => titles.includes(c.querySelector(".card-link").textContent) && /^Matches the official page, \d+\s\w+\s\d{4}$/.test(c.querySelector(".status").textContent) && c.querySelector(".marker-checked")), matched.map((o) => o.title));
  await is("the green marker is on the listings with an official check, and on no other", (titles) => { const got = [...document.querySelectorAll(".results tbody tr")].filter((r) => r.querySelector(".marker-checked")).map((r) => r.querySelector(".row-title").textContent).sort(); return JSON.stringify(got) === JSON.stringify([...titles].sort()); }, listings.filter((o) => o.official_check).map((o) => o.title));
  await is("search is on the first screen", () => { const r = document.querySelector("#q").getBoundingClientRect(); return r.bottom < innerHeight / 2; });
  await p.click(".searchbar button"); await is("an empty search explains itself and stays put", () => see("#hint") === 1 && document.activeElement.id === "q" && see(".start .card") === 3);
  const find = async (t) => { await p.fill("#q", t); await p.keyboard.press("Enter"); };
  const names = { grant: "grant", fellowship: "fellowship", seminar: "seminar", event: "event", other: "other" }, shut = (o) => o.deadline && o.deadline < "2026-12-24";
  const real = (t, closed) => listings.filter((o) => (closed || !shut(o)) && [names[o.type], o.scope === "country" ? o.country : o.scope, o.title, o.organization, o.description, o.country, o.region, o.category, ...(o.theme ?? []), ...(o.eligibility ?? [])].some((v) => new RegExp(`(^|[^\\p{L}\\p{N}])${t}`, "iu").test(v ?? ""))).length;
  await find("Education"); await is("a search swaps what is new for results", () => see(".start") === 0 && see(".results tbody tr") > 0 && location.search === "?q=Education");
  await is("results have no menus or checkboxes", () => see("main select, main [type=checkbox]") === 0);
  await is("the count is every open match in the dataset", (n) => said().includes(` ${n} `), real("education"));
  await p.click(".results-bar [data-show-passed]"); await is("passed deadlines come in when asked for, last", (n) => { const r = [...document.querySelectorAll(".results tbody tr")].slice(0, n); return said().includes(` ${n} `) && see(".results-bar [data-show-passed]") === 0 && r.findIndex((x) => x.dataset.closed) === r.length - r.filter((x) => x.dataset.closed).length; }, real("education", true));
  for (const [t, type] of [["fellowships", "fellowship"], ["grants", "grant"], ["Seminars", "seminar"], ["events", "event"]]) { await find(t); await is(`“${t}” finds every open ${type}, and puts type and title matches first`, ([type, n]) => { const all = [...document.querySelectorAll(".results tbody tr")], total = +said().match(/of (\d+)/)[1], m = all.slice(0, total), top = m.map((r) => `${r.dataset.type} ${r.querySelector(".row-title").textContent}`.toLowerCase().includes(type)); return m.filter((r) => r.dataset.type === type).length === n && top.lastIndexOf(true) < (top.indexOf(false) + 1 || Infinity); }, [type, listings.filter((o) => o.type === type && !shut(o)).length]); }
  for (const [t, yes] of [["arts", "\\bart(s|\\b)"], ["ngo", "\\bngo"], ["women's", "\\bwomen"]]) { await find(t); await is(`“${t}” finds whole words, not the middle of others`, (yes) => { const r = [...document.querySelectorAll(".results tbody tr")].slice(0, +(said().match(/of (\d+)/)?.[1] ?? 0)); return r.length > 0 && r.every((x) => new RegExp(yes).test(x.dataset.text)); }, yes); }
  await find("!!!"); await is("marks alone match nothing", () => see("#empty") === 1);
  await find("fellowships"); await p.click("#more button"); await is("more focuses the first new match", () => { const r = document.activeElement.closest("tr"); return r?.checkVisibility() && [...document.querySelectorAll(".results tbody tr")].filter((x) => x.checkVisibility()).indexOf(r) === 30; });
  await is("no line above the first listing on a phone", () => innerWidth > 900 || getComputedStyle([...document.querySelectorAll(".results tbody tr")].find((r) => r.checkVisibility())).borderTopWidth === "0px");
  await p.goto(at("browse.html")); await p.click(".section-head a"); await is("the link opens every open listing, 30 at a time", (n) => said().includes(` ${n} `) && see(".results tbody tr") === 30 && scrollY === 0, listings.filter((o) => !shut(o)).length);
  await p.click(".results-bar [data-show-passed]"); await is("and the whole register when asked for", (n) => said().includes(` ${n} `), listings.length);
  await find("volcano"); await is("no match says so, shows no table and offers themes", () => see("#empty") === 1 && see(".results table") === 0 && see("#empty .chip") === 6 && document.querySelector("#empty-text").textContent.includes("volcano"));
  await p.click("#empty .chip >> nth=3"); await is("a theme link searches", () => document.querySelector("#q").value === "women" && said().includes("women"));
  await p.goBack(); await is("Back returns to the search before", () => document.querySelector("#q").value === "volcano" && see("#empty") === 1);
  const gone = listings.find((o) => shut(o) && listings.filter((x) => x.title.includes(o.title)).length === 1).title;
  await find(gone); await is("a hidden match is offered", () => see("#empty-hidden") === 1); await p.click("#empty [data-show-passed]"); await is("and shown when asked for", () => see(".results tbody tr") > 0);
  await find(""); await is("an emptied search returns to what is new", () => see(".start .card") === 3 && see("#hint") === 1);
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
