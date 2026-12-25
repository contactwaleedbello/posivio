// Opens the built site in a real browser, tests every kind of page, then uses it as a visitor would.
//   npm run build && AXE=/path/to/axe-core/axe.min.js node check.cjs [folder for pictures]
//   SITE=https://posivio.fly.dev … node check.cjs tests a running site instead. Build the same version first.
// Needs playwright and axe-core. The numbers in brackets are the requirements in project/product/product.json.
const { chromium } = require("playwright");
const { readFileSync, readdirSync, existsSync } = require("node:fs");
const { join, normalize } = require("node:path");
const http = require("node:http"), os = require("node:os"), zlib = require("node:zlib");
const axe = readFileSync(process.env.AXE || require.resolve("axe-core/axe.min.js"), "utf8");
const out = join(__dirname, "out"), pictures = process.argv[2];
const LINK = "https://posivio.fly.dev/mcp", BUDGET = 200_000;

const json = (file) => JSON.parse(readFileSync(join(__dirname, "..", file), "utf8"));
// The site shows the sign that a code such as "&ndash;" stands for.
const listings = json("data/opportunities.json").opportunities.map((o) => ({ ...o, title: o.title.replaceAll("&ndash;", "–") }));
const words = Object.fromEntries(["project/product/experience.json", "project/product/added-words.json"].flatMap((file) => json(file).copy.map((c) => [c.id, c.text])));
const today = new Date().toISOString().slice(0, 10), after = (days) => new Date(Date.parse(today) + days * 864e5).toISOString().slice(0, 10);
const shut = (o, day = today) => (o.deadline && o.deadline < day) || o.status === "closed";
const latest = listings.map((o) => o.official_check?.date).filter(Boolean).sort().at(-1);
const matched = (day) => listings.filter((o) => o.official_check?.date === latest && !shut(o, day));

const problems = []; let views = 0, stops = 0, steps = 0;
const expect = (ok, what) => { steps++; if (!ok) problems.push(what); };

// Serves out/ the way a static host does: compressed, with 404.html for an address that does not exist.
const server = http.createServer((q, s) => {
  let file = normalize(join(out, decodeURIComponent(q.url.split(/[?#]/)[0]))), code = 200;
  if (file.endsWith("/")) file += "index.html";
  if (!file.startsWith(out) || !existsSync(file) || !/\.\w+$/.test(file)) { file = join(out, "404.html"); code = 404; }
  const body = zlib.gzipSync(readFileSync(file));
  s.writeHead(code, { "content-type": "text/html; charset=utf-8", "content-encoding": "gzip" }); s.end(body);
});
const at = (address) => (process.env.SITE?.replace(/\/$/, "") ?? `http://127.0.0.1:${server.address().port}`) + address;

const gap = listings.find((o) => !o.deadline && /\/feed/.test(o.source)), long = listings.find((o) => o.id === "doctoral-focal-award-chemical-threat-reduction-grant") ?? listings.toSorted((a, b) => b.title.length - a.title.length)[0], old = listings.find((o) => shut(o));
const pages = { home: "/", install: "/install/", browse: "/browse/", results: "/browse/?q=education", none: "/browse/?q=volcano", record: "/opportunity/rhodes-scholarship/", gap: `/opportunity/${gap.id}/`, long: `/opportunity/${long.id}/`, closed: `/opportunity/${old.id}/`, missing: "/opportunity/no-such-listing/" };

// Every file, without a browser.
function files() {
  const all = readdirSync(out, { recursive: true }).filter((f) => f.endsWith(".html")), feeds = /fundsforngos|funds for ngos|opportunity ?desk|opportunities ?for ?africans|scholars4dev|terra ?viva|grantsfornonprofits|\[read more\]|read more »|appeared (first )?on/i, titles = new Map();
  expect(listings.every((o) => existsSync(join(out, "opportunity", o.id, "index.html"))) && readdirSync(join(out, "opportunity")).length === listings.length, "a page for every listing and no other (AC-10c)");
  for (const f of all) {
    const html = readFileSync(join(out, f), "utf8"), body = html.slice(html.indexOf("<body"));
    const text = body.replace(/<script[\s\S]*?<\/script>/g, "").replace(/ href="[^"]*"/g, "");
    if ((body.match(/<h1/g) ?? []).length !== 1) problems.push(`${f}: needs one h1`);
    if (/\{\w+\}|undefined|\[object|NaN/.test(text)) problems.push(`${f}: unfinished text ${text.match(/.{20}(\{\w+\}|undefined|\[object|NaN).{20}/)?.[0]}`);
    if (/&amp;#?\w+;/.test(text)) problems.push(`${f}: shows a code instead of a sign: ${text.match(/.{0,30}&amp;#?\w+;/)[0]}`);
    const title = html.match(/<title>(.*?)<\/title>/)?.[1]; if (!title || (titles.has(title) && !f.startsWith("404"))) problems.push(`${f}: no title of its own: ${title}`); titles.set(title, f);
    if (feeds.test(text)) problems.push(`${f}: names a collection source (AC-18a): ${text.match(new RegExp(`.{30}(${feeds.source}).{20}`, "i"))?.[0]}`);
    if (/<(script|link|img)[^>]*(src|href)=/.test(html)) problems.push(`${f}: loads another file (AC-09a)`);
    if (!/always confirm on the funder/.test(text)) problems.push(`${f}: no reminder to confirm (AC-05c)`);
    for (const [, link] of body.matchAll(/ href="(\/[^"]*)"/g)) { const [path, hash] = link.replace(/\?[^#]*/, "").split("#"); const target = join(out, path, "index.html"); if (!existsSync(target)) problems.push(`${f}: broken link ${link}`); else if (hash && !readFileSync(target, "utf8").includes(`id="${hash}"`)) problems.push(`${f}: nothing at ${link}`); }
  }
  // The words added in stage 09.
  const browse = readFileSync(join(out, "browse/index.html"), "utf8").replace(/<script[\s\S]*?<\/script>/g, ""), times = (t) => browse.split(t).length - 1, totals = listings.filter((o) => /\(estimated\)$/.test(o.funding_amount ?? ""));
  expect(times(words["N-02"]) === totals.length && totals.every((o) => { const html = readFileSync(join(out, "opportunity", o.id, "index.html"), "utf8"); return html.includes(words["N-02"]) && !html.includes(words["K-146"]); }), "an estimated total for a whole programme says so, and no other amount does");
  expect(listings.filter((o) => o.scope === "unknown" && !o.region).every((o) => readFileSync(join(out, "opportunity", o.id, "index.html"), "utf8").includes(`>${words["N-01"]}<`)), "a listing whose scope is not known says so");
  return all.length;
}

// One page, at one size, in one theme.
async function view(b, { scheme, width, name, big }) {
  const c = await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme }), p = await c.newPage(), id = `${name} ${width} ${scheme}${big ? " double text" : ""}`; views++;
  p.on("pageerror", (e) => problems.push(`${id}: ${e}`)); p.on("console", (m) => m.type() === "error" && !/favicon|404/.test(m.location().url + m.text()) && problems.push(`${id}: ${m.text()}`));
  await p.goto(at(pages[name]));
  if (name === "install") await p.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.removeAttribute("name"); d.open = true; })); // test every assistant's steps
  if (big) await p.addStyleTag({ content: "html { font-size: 200%; }" }); await p.addScriptTag({ content: axe });
  const r = await p.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }));
  for (const v of r.violations) problems.push(`${id}: ${v.id} x${v.nodes.length} ${v.nodes[0].target} ${v.nodes[0].any?.[0]?.message ?? ""}`);
  for (const x of await p.evaluate((dark) => {
    const bad = [], vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    if (document.documentElement.scrollWidth > innerWidth) bad.push(`scrolls sideways: ${document.documentElement.scrollWidth} (AC-07b)`);
    for (const e of document.querySelectorAll("body *")) {
      const s = getComputedStyle(e), r = e.getBoundingClientRect();
      if (vis(e) && r.right > innerWidth + 1 && !e.closest("pre, .skip, thead")) bad.push(`sticks out: ${e.className || e.tagName}`);
      if (vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(s.fontSize) < 14) bad.push(`text under 14px: ${e.className}`);
      if (/Times/.test(s.fontFamily.split(",")[0])) bad.push(`wrong font: ${e.className || e.tagName}`);
    }
    for (const e of document.querySelectorAll("a, button, input")) if (vis(e) && e.getBoundingClientRect().height < 23.9 && !(e.tagName === "A" && e.parentElement.matches("p, li")) && !e.matches(".card-link")) bad.push(`target too small: ${e.textContent.trim().slice(0, 30)}`);
    if (getComputedStyle(document.body).backgroundColor !== (dark ? "rgb(15, 20, 18)" : "rgb(255, 255, 255)")) bad.push("wrong theme (AC-12a)");
    if ([...document.querySelectorAll(".button-filled")].filter(vis).length > 1) bad.push("more than one filled button");
    return [...new Set(bad)];
  }, scheme === "dark")) problems.push(`${id}: ${x}`);
  if (!big && scheme === "light" && (width === 1280 || width === 390)) { // every control can be reached and shows the ring (AC-07c)
    await p.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0); });
    const n = await p.evaluate(() => [...document.querySelectorAll('a[href], button, input, summary, [tabindex="0"]')].filter((e) => e.checkVisibility()).length);
    for (let i = 0; i < n; i++) {
      await p.keyboard.press("Tab"); stops++;
      const f = await p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e), r = e.getBoundingClientRect(); return { n: e.textContent.trim().slice(0, 30) || e.type, ok: s.outlineStyle === "solid" && parseFloat(s.outlineWidth) === 3 && r.width > 1 && r.bottom > 0 && r.top < innerHeight }; });
      if (!f.ok) problems.push(`${id}: no visible ring on ${f.n}`);
    }
  }
  await c.close();
  if (pictures && !big && (width === 1280 || width === 390)) { const d = await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, deviceScaleFactor: 2 }), q = await d.newPage(); await q.goto(at(pages[name])); await q.screenshot({ path: join(pictures, `${name}-${width}-${scheme}.png`), fullPage: true }); await d.close(); }
}

// A visitor: each line is one thing they do and what must be true after it.
async function visit(b, width) {
  const c = await b.newContext({ viewport: { width, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] }), p = await c.newPage();
  p.on("pageerror", (e) => problems.push(`visitor ${width}: ${e}`));
  await p.addInitScript(() => { window.see = (s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility()).length; window.said = () => ` ${document.querySelector("#count").textContent} `; });
  const is = async (what, fn, arg) => { let ok = false; try { ok = await p.evaluate(fn, arg); } catch (e) { what += ` (${e.message.split("\n")[0]})`; } expect(ok, `visitor ${width}: ${what}`); };
  const find = async (t) => { await p.fill("#q", t); await p.keyboard.press("Enter"); };

  await p.goto(at("/browse/"));
  await is("arrival shows the search, three new opportunities and nothing else", () => see(".start .card") === 3 && see("main h2") === 1 && see("main select, main [type=checkbox], main .chip, main table") === 0);
  await is("the line under the search counts the listings that match an official page", (n) => new RegExp(`\\b${n} open listings match`).test(document.querySelector(".hero-search .small").textContent), matched().length);
  await is("each new card matches an official page and says when", (titles) => [...document.querySelectorAll(".start .card")].filter((e) => e.checkVisibility()).every((x) => titles.includes(x.querySelector(".card-link").textContent) && /^Matches the official page, \d+\s\w+\s\d{4}$/.test(x.querySelector(".status").textContent)), matched().map((o) => o.title));
  await is("the solid marker is on the listings with a check, and on no other", (titles) => JSON.stringify([...document.querySelectorAll(".results tbody tr")].filter((r) => r.querySelector(".marker-checked")).map((r) => r.querySelector(".row-title").textContent).sort()) === JSON.stringify(titles), listings.filter((o) => o.official_check || o.review).map((o) => o.title).sort());
  await p.click(".searchbar button"); await is("an empty search explains itself", () => see("#hint") === 1 && document.activeElement.id === "q" && see(".start .card") === 3);
  const holds = (o, t) => [o.type, o.scope === "country" ? o.country : o.scope, o.title, o.organization, o.description, o.country, o.region, o.category, ...o.theme, ...o.eligibility].some((v) => new RegExp(`(^|[^\\p{L}\\p{N}])${t}`, "iu").test(v ?? ""));
  await find("Education"); await is("a search shows every open match and counts it (AC-01a)", (n) => see(".start") === 0 && said().includes(` ${n} `) && location.search === "?q=Education", listings.filter((o) => !shut(o) && holds(o, "education")).length);
  await p.click(".results-bar [data-show-passed]"); await is("passed deadlines come in when asked for, last, and say so (AC-15b)", (n) => { const r = [...document.querySelectorAll(".results tbody tr")].slice(0, n), first = r.findIndex((x) => x.dataset.closed); return said().includes(` ${n} `) && first > 0 && r.slice(first).every((x) => x.dataset.closed && /Closed/.test(x.textContent)); }, listings.filter((o) => holds(o, "education")).length);
  for (const [t, type] of [["fellowships", "fellowship"], ["grants", "grant"], ["Seminars", "seminar"], ["events", "event"]]) { await find(t); await is(`"${t}" finds every open ${type}`, ([type, n]) => [...document.querySelectorAll(".results tbody tr")].slice(0, +said().match(/of (\d+)/)[1]).filter((r) => r.dataset.type === type).length === n, [type, listings.filter((o) => o.type === type && !shut(o)).length]); }
  await find("ngo"); await is("a search matches the start of words only", () => [...document.querySelectorAll(".results tbody tr")].slice(0, +said().match(/of (\d+)/)[1]).every((r) => /\bngo/.test(r.dataset.text)));
  await find("grants"); await p.click("#more button"); await is("more adds 30 and focuses the first of them", () => see(".results tbody tr") === 60 && [...document.querySelectorAll(".results tbody tr")].indexOf(document.activeElement.closest("tr")) === 30);
  await p.click(".results tbody tr >> nth=2 >> .row-title"); await p.waitForURL(/opportunity/); await p.goBack(); await is("Back from a listing returns to the same search", () => document.querySelector("#q").value === "grants" && see(".results tbody tr") >= 30);
  await p.goto(at("/browse/")); await p.click(".section-head a"); await is("the link opens every open listing", (n) => said().includes(` ${n} `) && see(".results tbody tr") === 30 && scrollY === 0, listings.filter((o) => !shut(o)).length);
  await p.click(".results-bar [data-show-passed]"); await is("and the whole register when asked for", (n) => said().includes(` ${n} `), listings.length);
  await find("volcano"); await is("no match names the search, shows no table and offers a way on (AC-01d)", (text) => see("#empty") === 1 && see(".results table") === 0 && see("#empty .chip") === 6 && document.querySelector("#empty-text").textContent === text, words["K-11"].replace("{term}", "volcano"));
  await find('<img src=x onerror="window.hit=1">'); await is("typed text is shown as text", () => !window.hit && !document.querySelector("#empty img") && see("#empty") === 1);
  await find("volcano"); await p.click("#empty .chip >> nth=3"); await is("a theme link searches", () => document.querySelector("#q").value === "women" && said().includes("women"));
  await p.goBack(); await is("Back returns to the search before", () => document.querySelector("#q").value === "volcano" && see("#empty") === 1);
  await find(old.title); await is("a match hidden by its deadline is offered, and the page does not say that nothing matches", (text) => see("#empty-hidden") === 1 && document.querySelector("#empty-text").textContent === text, words["N-03"].replace("{term}", old.title)); await p.click("#empty [data-show-passed]"); await is("and shown when asked for", () => see(".results tbody tr") > 0);

  await p.goto(at("/")); await p.click(".copy-row .button"); await is("the link is copied and the page says so", async (link) => (await navigator.clipboard.readText()) === link && document.querySelector(".copy-row .button").textContent === "Copied to clipboard", LINK);
  await p.waitForFunction(() => document.querySelector(".copy-row .button").textContent === "Copy link", null, { timeout: 4000 }).catch(() => problems.push("the copy button does not return to its label"));
  await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error("blocked")); }); await p.click(".copy-row .button"); await is("a blocked copy selects the link and explains", (link) => see(".copy-block .message") === 1 && getSelection().toString() === link, LINK);
  await p.keyboard.press("ControlOrMeta+c"); await is("copying by hand clears the message", () => see(".copy-block .message") === 0);
  await p.click('.copy-block a[href="#how"]'); await is("See how it works lands on that heading", () => document.activeElement.id === "how");
  await p.click(".door button"); await is("an empty homepage search explains itself", () => see("#door-hint") === 1 && document.activeElement.id === "door");
  await p.fill("#door", "women"); await p.keyboard.press("Enter"); await p.waitForURL(/browse/); await is("the homepage search opens results", () => see(".results tbody tr") > 0 && said().includes("women"));
  for (const id of ["claude", "chatgpt", "gemini", "claude-code", "cursor"]) { await p.goto(at("/")); await p.click(`.tiles a[href="/install/#${id}"]`); await p.waitForURL(/install/); await is(`the ${id} tile opens its steps only`, (id) => document.getElementById(id).open && document.querySelectorAll("details[open]").length === 1, id); }
  await p.click("#claude-code summary"); await p.click("#claude-code .button"); await is("the command is copied whole", async (link) => (await navigator.clipboard.readText()) === `claude mcp add --transport http posivio ${link}`, LINK);
  if (process.env.SITE) { await p.goto(at("/mcp")); await is("the connector link opens the install steps in a browser", () => location.pathname === "/install/" && !!document.querySelector(".copy-row .button")); } // only the real server does this
  const [answer] = await Promise.all([p.waitForResponse(/no-such/), p.goto(at("/opportunity/no-such-listing/"))]); expect(answer.status() === 404, "an unknown listing is a 404 (AC-04e)"); await is("and leads back to the register", () => /does not exist/.test(document.querySelector("h1").textContent) && see('main a[href="/browse/"]') === 1);
  await c.close();
}

// The first screen of the homepage, at the size a phone's browser leaves for a page (AC-17a, AC-17b). Phones 320 wide still have to scroll a little.
async function firstScreen(b) {
  for (const [width, height] of [[360, 560], [360, 640], [375, 553], [390, 664], [412, 785], [1280, 720]]) {
    const c = await b.newContext({ viewport: { width, height } }), p = await c.newPage(); await p.goto(at("/"));
    const r = await p.evaluate(() => { const box = (s) => document.querySelector(s).getBoundingClientRect(); return { link: box(".copy-row code").bottom, button: box(".copy-row .button").bottom, intro: box(".lede").top, copy: box(".copy-block").top }; });
    expect(r.link <= height && r.button <= height, `the link and its button are on the first screen at ${width} by ${height}: the button ends at ${Math.round(r.button)}`);
    expect(width > 720 ? r.intro < r.copy : r.intro > r.copy, `the introduction is ${width > 720 ? "above" : "below"} the copy box at ${width}`);
    await p.goto(at("/install/")); expect(await p.evaluate(() => { const top = (s) => document.querySelector(s).getBoundingClientRect().top; return top("h1") < top(".lede") && top(".lede") < top(".copy-block"); }), `Install keeps its introduction above the copy box at ${width}`);
    await c.close();
  }
}

// The same build, opened on a later day.
async function later(b) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await c.newPage(), go = async (day, address) => { await p.clock.setFixedTime(new Date(`${day}T12:00:00`)); await p.goto(at(address)); };
  const soon = listings.find((o) => o.deadline === listings.filter((x) => !shut(x) && x.deadline && x.deadline > today).map((x) => x.deadline).sort()[0]);
  const read = () => p.evaluate(() => ({ when: document.querySelector(".panel .date + .meta").textContent, state: [...document.querySelectorAll(".panel dl > div")][2].querySelector("dd").innerText.replace(/\s+/g, " "), calendar: document.querySelector(".panel [data-until]")?.checkVisibility() ?? false }));
  const dayAfter = (n) => new Date(Date.parse(soon.deadline) + n * 864e5).toISOString().slice(0, 10), address = `/opportunity/${soon.id}/`;
  await go(dayAfter(-1), address); let r = await read(); expect(r.when === "1 day left" && r.calendar, `the day before a deadline: ${JSON.stringify(r)}`);
  await go(soon.deadline, address); r = await read(); expect(r.when === "Closes today" && /^(Open|Upcoming)/.test(r.state), `the day of a deadline: ${JSON.stringify(r)}`);
  await go(dayAfter(1), address); r = await read(); expect(r.when === "Closed — this deadline has passed" && r.state === "Closed The deadline has passed" && !r.calendar, `the day after a deadline (AC-15a): ${JSON.stringify(r)}`);
  for (const days of [10, 25]) {
    const day = after(days); await go(day, "/browse/");
    const s = await p.evaluate(() => ({ cards: [...document.querySelectorAll(".start .card")].filter((e) => e.checkVisibility()).map((e) => e.dataset.until), line: document.querySelector("[data-matched-on]").textContent, all: document.querySelector("[data-all]").textContent }));
    expect(s.cards.length === 3 && s.cards.every((d) => d >= day), `in ${days} days the new cards are still open: ${s.cards}`);
    expect(s.line.includes(` ${matched(day).length} open listings`) && s.all.includes(` ${listings.filter((o) => !shut(o, day)).length} `), `in ${days} days the counts are right: ${s.line} ${s.all}`);
  }
  await c.close();
}

async function withoutScripts(b) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false }), p = await c.newPage(), shows = (s) => p.locator(s).first().isVisible();
  await p.goto(at("/browse/")); expect((await p.locator(".results tbody tr").count()) === listings.length && (await p.locator(".results tbody tr").last().isVisible()) && (await shows("noscript .message")) && !(await shows(".searchbar")) && !(await shows("[data-day]")), "without scripts every listing is there, with no search and no day counts");
  await p.goto(at(pages.record)); expect((await shows(".panel .date")) && !(await shows("[data-day]")) && !(await shows("[data-state]")), "without scripts a record shows its date and no count");
  await c.close();
}

// What Browse costs to open (AC-09a, AC-09b).
async function weigh(b) {
  const c = await b.newContext(), p = await c.newPage(), asked = []; p.on("request", (r) => !/favicon/.test(r.url()) && asked.push(r.url()));
  const page = await p.goto(at("/browse/"), { waitUntil: "networkidle" }), bytes = (await page.request().sizes()).responseBodySize;
  expect(asked.length === 1 && bytes < BUDGET, `Browse must be one request under ${BUDGET / 1000} KB: ${asked.length} requests, ${bytes} bytes`); await c.close();
  return `Browse: ${asked.length} request, ${(bytes / 1000).toFixed(0)} KB of ${BUDGET / 1000}`;
}

(async () => {
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const count = files(), b = await chromium.launch(), weight = await weigh(b);
  const names = Object.keys(pages), jobs = ["light", "dark"].flatMap((scheme) => [1280, 900, 720, 390, 320].flatMap((width) => names.map((name) => ({ scheme, width, name }))));
  jobs.push(...names.flatMap((name) => [1280, 640].map((width) => ({ scheme: "light", width, name, big: true })))); // the reader has doubled their text size
  const work = [() => visit(b, 1280), () => visit(b, 390), () => later(b), () => firstScreen(b), () => withoutScripts(b), ...jobs.map((j) => () => view(b, j))];
  await Promise.all(Array.from({ length: Math.max(2, os.cpus().length) }, async () => { for (let job; (job = work.shift()); ) await job().catch((e) => problems.push(`stopped: ${e.message.split("\n").slice(0, 3).join(" ")}`)); }));
  await b.close(); server.close();
  console.log(`${count} files, ${views} views, ${stops} tab stops, ${steps} actions. ${weight}`);
  const groups = new Map(); // one line per fault, however many views show it
  for (const x of new Set(problems)) { const what = x.slice(x.indexOf(": ") + 2).replace(/\d+(\.\d+)?/g, "N"); groups.set(what, [...(groups.get(what) ?? []), x]); }
  for (const [, xs] of groups) console.log(`PROBLEM ${xs[0]}${xs.length > 1 ? ` (and ${xs.length - 1} more)` : ""}`);
  console.log(`${groups.size} problems`); process.exitCode = groups.size ? 1 : 0;
})();
