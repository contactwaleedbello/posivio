// Opens the built site in a real browser, tests every kind of page, then uses it as a visitor would.
//   (cd ../server && npm run build) && npm run build && AXE=/path/to/axe-core/axe.min.js node check.cjs [folder for pictures]
//   SITE=https://posivio.fly.dev … node check.cjs tests a running site instead. Build the same version first.
// Needs playwright and axe-core.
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
const today = new Date().toISOString().slice(0, 10), after = (days) => new Date(Date.parse(today) + days * 864e5).toISOString().slice(0, 10);
const shut = (o, day = today) => (o.deadline && o.deadline < day) || o.status === "closed";
const live = (day) => listings.filter((o) => !shut(o, day)).length;

let copy, fill; // the words on the site
const problems = []; let views = 0, stops = 0, steps = 0;
const expect = (ok, what) => { steps++; if (!ok) problems.push(what); };

// The numbers are put into two pages by the server, so its own code does that here, with made-up totals. "?first" is a first day, and "?none" is before anything is counted.
const SLOT = readFileSync(join(__dirname, "../server/src/website.ts"), "utf8").match(/const SLOT = '(.*)';/)[1], counted = {};
async function numbers() {
  const { Numbers } = await import("../server/build/numbers.js"), { cards, details } = await import("../server/build/public-numbers.js");
  const some = (days) => { const n = new Numbers(); n.data.days = days; return n; }, day = (ago) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10);
  const month = some(Object.fromEntries(Array.from({ length: 45 }, (_, i) => [day(i), { new: 300 + (i * 37) % 211, returned: i % 9, copy: (i * 7) % 23, "open:claude": i % 6, "open:claude-code": i % 3, search: 40 + (i * 13) % 31, "answer:search": (i * 5) % 17, "connect:claude": i % 4, "connect:other": i % 2 }])));
  const first = some({ [day(0)]: { new: 2, copy: 1 } });
  Object.assign(counted, { "/": await cards(month), "/?first": await cards(first), "/numbers/": await details(month), "/numbers/?first": await details(first) });
}
const sent = []; // the words that pages reported to /count
// Serves out/ the way a static host does: compressed, with 404.html for an address that does not exist.
const server = http.createServer((q, s) => {
  if (q.method === "POST" && q.url === "/count") { let word = ""; q.on("data", (d) => (word += d)).on("end", () => { sent.push(word); s.writeHead(204).end(); }); return; }
  let file = normalize(join(out, decodeURIComponent(q.url.split(/[?#]/)[0]))), code = 200;
  if (file.endsWith("/")) file += "index.html";
  if (!file.startsWith(out) || !existsSync(file) || !/\.\w+$/.test(file)) { file = join(out, "404.html"); code = 404; }
  const body = zlib.gzipSync(readFileSync(file, "utf8").replace(SLOT, () => counted[q.url] ?? SLOT));
  s.writeHead(code, { "content-type": "text/html; charset=utf-8", "content-encoding": "gzip" }); s.end(body);
});
const at = (address) => (process.env.SITE?.replace(/\/$/, "") ?? `http://127.0.0.1:${server.address().port}`) + address;

const gap = listings.find((o) => !o.deadline && /\/feed/.test(o.source)), long = listings.find((o) => o.id === "doctoral-focal-award-chemical-threat-reduction-grant") ?? listings.toSorted((a, b) => b.title.length - a.title.length)[0], old = listings.find((o) => shut(o));
const pages = { home: "/", numbers: "/numbers/", ...(process.env.SITE ? {} : { first: "/?first", "numbers first": "/numbers/?first" }), browse: "/browse/", results: "/browse/?q=education", closest: "/browse/?q=scholarships+for+nigerian+women", none: "/browse/?q=volcano", record: "/opportunity/rhodes-scholarship/", gap: `/opportunity/${gap.id}/`, long: `/opportunity/${long.id}/`, closed: `/opportunity/${old.id}/`, missing: "/opportunity/no-such-listing/", privacy: "/privacy/", claude: "/#claude", chatgpt: "/#chatgpt", gemini: "/#gemini", "claude-code": "/#claude-code", cursor: "/#cursor" };

// Every file, without a browser.
function files() {
  const all = readdirSync(out, { recursive: true }).filter((f) => f.endsWith(".html")), feeds = /fundsforngos|funds for ngos|opportunity ?desk|opportunities ?for ?africans|scholars4dev|terra ?viva|grantsfornonprofits|\[read more\]|read more »|appeared (first )?on/i, titles = new Map();
  expect(listings.every((o) => existsSync(join(out, "opportunity", o.id, "index.html"))) && readdirSync(join(out, "opportunity")).length === listings.length, "a page for every listing and no other");
  for (const f of all) {
    const html = readFileSync(join(out, f), "utf8"), body = html.slice(html.indexOf("<body"));
    const text = body.replace(/<script[\s\S]*?<\/script>/g, "").replace(/ href="[^"]*"/g, "");
    if ((body.match(/<h1/g) ?? []).length !== 1) problems.push(`${f}: needs one h1`);
    if (/\{\w+\}|undefined|\[object|NaN/.test(text)) problems.push(`${f}: unfinished text ${text.match(/.{20}(\{\w+\}|undefined|\[object|NaN).{20}/)?.[0]}`);
    if (/&amp;#?\w+;/.test(text)) problems.push(`${f}: shows a code instead of a sign: ${text.match(/.{0,30}&amp;#?\w+;/)[0]}`);
    const title = html.match(/<title>(.*?)<\/title>/)?.[1]; if (!title || (titles.has(title) && !f.startsWith("404"))) problems.push(`${f}: no title of its own: ${title}`); titles.set(title, f);
    if (feeds.test(text)) problems.push(`${f}: names a collection source: ${text.match(new RegExp(`.{30}(${feeds.source}).{20}`, "i"))?.[0]}`);
    if (/<(script|link|img)[^>]*(src|href)=/.test(html)) problems.push(`${f}: loads another file`);
    if (!text.includes(copy.footer.replace("'", "&#x27;"))) problems.push(`${f}: no reminder to check the funder's page`);
    if (/<(?:h\d|p|li|a|dt|dd|span)[^>]*><\/(?:h\d|li|a|dt|dd|span)>/.test(text)) problems.push(`${f}: an empty piece of text`);
    for (const [, link] of body.matchAll(/ href="(\/[^"]*)"/g)) { const [path, hash] = link.replace(/\?[^#]*/, "").split("#"); const target = join(out, path, "index.html"); if (!existsSync(target)) problems.push(`${f}: broken link ${link}`); else if (hash && !readFileSync(target, "utf8").includes(`id="${hash}"`)) problems.push(`${f}: nothing at ${link}`); }
  }
  for (const o of listings) { // what each page says about its facts
    const html = readFileSync(join(out, "opportunity", o.id, "index.html"), "utf8").replaceAll("&#x27;", "'"), feed = o.added_by === "collector" && /\/feed(\.xml|\/)?$/.test(o.source), says = (t) => html.includes(t);
    if (says(copy.unchecked) === !!(o.official_check || o.review)) problems.push(`${o.id}: wrong about whether it was checked`);
    if (says(copy.upcoming) !== (o.status === "upcoming")) problems.push(`${o.id}: wrong about whether it has opened`);
    if (says(copy.publicListing) !== feed || says(copy.openListing) !== feed || says(copy.openOfficial) === feed) problems.push(`${o.id}: wrong about where its link goes`);
  }
  return all.length;
}

// One page, at one size, in one theme.
async function view(b, { scheme, width, name, big }) {
  const c = await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme }), p = await c.newPage(), id = `${name} ${width} ${scheme}${big ? " double text" : ""}`; views++;
  p.on("pageerror", (e) => problems.push(`${id}: ${e}`)); p.on("console", (m) => m.type() === "error" && !/favicon|404/.test(m.location().url + m.text()) && problems.push(`${id}: ${m.text()}`));
  await p.goto(at(pages[name]));
  const windowed = /^\/#/.test(pages[name]); if (windowed) await p.waitForFunction(() => { const w = document.querySelector("dialog[open]"); return w && getComputedStyle(w).opacity === "1"; });
  if (big) await p.addStyleTag({ content: "html { font-size: 200%; }" }); await p.addScriptTag({ content: axe });
  const r = await p.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }));
  for (const v of r.violations) problems.push(`${id}: ${v.id} x${v.nodes.length} ${v.nodes[0].target} ${v.nodes[0].any?.[0]?.message ?? ""}`);
  for (const x of await p.evaluate((dark) => {
    const bad = [], vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    if (document.documentElement.scrollWidth > innerWidth) bad.push(`scrolls sideways: ${document.documentElement.scrollWidth}`);
    for (const e of document.querySelectorAll("body *")) {
      const s = getComputedStyle(e), r = e.getBoundingClientRect();
      if (vis(e) && r.right > innerWidth + 1 && !e.closest(".skip, .hush") && !e.parentElement?.closest(".wide")) bad.push(`sticks out: ${e.className || e.tagName}`);
      if (vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(s.fontSize) < 14) bad.push(`text under 14px: ${e.className}`);
      if (/Times/.test(s.fontFamily.split(",")[0])) bad.push(`wrong font: ${e.className || e.tagName}`);
    }
    for (const e of document.querySelectorAll("a, button, input")) if (vis(e) && e.getBoundingClientRect().height < 23.9 && !(e.tagName === "A" && e.parentElement.matches("p, li, .row div, .footer, .head"))) bad.push(`target too small: ${e.textContent.trim().slice(0, 30)}`);
    if (getComputedStyle(document.body).backgroundColor !== (dark ? "rgb(15, 20, 18)" : "rgb(255, 255, 255)")) bad.push("wrong theme");
    const w = document.querySelector("dialog[open]"), filled = [...(w ?? document).querySelectorAll(".filled")].filter(vis).length;
    if (filled > 1 || (w && filled !== 1)) bad.push(`${filled} filled buttons`);
    if (w) { const r = w.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight || w.scrollWidth > w.clientWidth) bad.push("the window does not fit"); }
    return [...new Set(bad)];
  }, scheme === "dark")) problems.push(`${id}: ${x}`);
  if (!big && !windowed && scheme === "light" && (width === 1280 || width === 390)) { // every control can be reached and shows the ring
    await p.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute("tabindex"); scrollTo(0, 0); });
    const n = await p.evaluate(() => [...document.querySelectorAll('a[href], button, input, summary, [tabindex="0"]')].filter((e) => e.checkVisibility({ visibilityProperty: true })).length);
    for (let i = 0; i < n; i++) {
      await p.keyboard.press("Tab"); stops++;
      const f = await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), s = getComputedStyle(e, e.closest(".card") ? "::after" : null); return { n: e.textContent.trim().slice(0, 30) || e.type, ok: s.outlineStyle === "solid" && parseFloat(s.outlineWidth) === 3 && r.width > 1 && r.bottom > 0 && r.top < innerHeight }; });
      if (!f.ok) problems.push(`${id}: no visible ring on ${f.n}`);
    }
  }
  await c.close();
  if (pictures && !big && (width === 1280 || width === 390)) { const d = await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, deviceScaleFactor: 2 }), q = await d.newPage(); await q.goto(at(pages[name])); await q.screenshot({ path: join(pictures, `${name}-${width}-${scheme}.png`), fullPage: true }); await d.close(); }
}

// A visitor: each line is one thing they do and what must be true after it.
async function visit(width) {
  const b = await chromium.launch(); // its own browser, because pages in one browser share a clipboard
  const c = await b.newContext({ viewport: { width, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] }), p = await c.newPage(), away = [];
  await c.route((url) => !["127.0.0.1", new URL(at("/")).hostname].includes(url.hostname), (route) => { away.push(route.request().url()); return route.abort(); }); // nothing here reaches an assistant
  p.on("pageerror", (e) => problems.push(`visitor ${width}: ${e}`));
  await p.addInitScript(() => { window.see = (s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility()).length; window.said = () => document.querySelector("#count").textContent; });
  const is = async (what, fn, arg) => { let ok = false, why = ""; for (let i = 0; i < 6 && !ok; i++) { if (i) await p.waitForTimeout(80); try { ok = await p.evaluate(fn, arg); } catch (e) { why = ` (${e.message.split("\n")[0]})`; } } expect(ok, `visitor ${width}: ${what}${why}`); };
  const find = async (t) => { await p.fill("#q", t); await p.keyboard.press("Enter"); }, rows = "#results li", count = (n) => (n === 1 ? copy.countOne : fill(copy.countOpen, { n }));
  const holds = (o, t) => [o.type, o.title, o.organization, o.description, o.country, o.region, o.category, { global: "global", africa: "africa" }[o.scope], ...o.theme, ...o.eligibility].some((v) => new RegExp(`(^|[^\\p{L}\\p{N}])${t}`, "iu").test(v ?? ""));

  // Search. Results appear while someone types, so typing is all these do.
  const matching = (t) => listings.filter((o) => !shut(o) && holds(o, t)).length, start = () => see(".card") === 3 && see("#results li") === 0 && said() === "" && see("#more") === 0;
  await p.goto(at("/browse/")); await is("arrival shows a search and three new listings, and no list", start); await is("the cards are open, from three funders, and matched their official page", (good) => { const c = [...document.querySelectorAll(".card")].filter((e) => e.checkVisibility()); return c.every((e) => good.includes(e.querySelector("a").textContent)) && new Set(c.map((e) => e.querySelector("p").textContent)).size === 3; }, listings.filter((o) => o.official_check && !shut(o)).map((o) => o.title));
  if (width > 1000) await is("the search is ready to type in", () => document.activeElement.id === "q");
  await p.click("#q"); await p.keyboard.type("e"); await p.waitForTimeout(200); await is("one letter changes nothing", start);
  await p.keyboard.type("ducation", { delay: 15 }); await is("typing shows every match and counts it", ([n, rows]) => said() === n && location.search === "?q=education" && see(".card") === 0 && see(rows) === 10 && document.activeElement.id === "q", [count(matching("education")), rows]);
  await p.goBack(); await is("Back returns to the start", start); await p.goForward(); await is("and Forward to the search", (n) => said() === n, count(matching("education")));
  await p.click("#clear"); await is("the clear button empties it and is ready to type in", () => document.activeElement.id === "q" && see("#clear") === 0 && location.search === ""); await is("and shows the cards again", start);
  for (const [t, type] of [["fellowships", "fellowship"], ["grants", "grant"], ["Seminars", "seminar"], ["events", "event"]]) { await find(t); await is(`"${t}" finds every ${type}`, ([rows, type, n]) => [...document.querySelectorAll(rows)].slice(0, parseInt(said())).filter((r) => r.dataset.type === type).length === n, [rows, type, listings.filter((o) => o.type === type && !shut(o)).length]); }
  await find("ngo"); await is("a search matches the start of words only", (rows) => parseInt(said()) > 0 && [...document.querySelectorAll(rows)].slice(0, parseInt(said())).every((r) => /\bngo/.test(r.dataset.text)), rows);
  for (const [t, country] of [["UK", "United Kingdom"], ["USA", "United States"], ["Nigerian", "Nigeria"]]) { await find(t); await is(`"${t}" finds every listing for ${country}`, ([rows, titles]) => { const r = [...document.querySelectorAll(rows)].slice(0, parseInt(said())).map((x) => x.querySelector("a").textContent); return titles.length > 0 && titles.every((x) => r.includes(x)); }, [rows, listings.filter((o) => o.country === country && !shut(o)).map((o) => o.title)]); }
  await find("grants for education in the UK"); const small = await p.textContent("#count"); await find("grants education UK"); await is("small words do not narrow a search", (was) => said() === was, small);
  await find("grants"); await p.click("#more"); await is("more adds 10 and focuses the first of them", (rows) => see(rows) === 20 && [...document.querySelectorAll(rows)].indexOf(document.activeElement.closest("li")) === 10, rows);
  await p.click(`${rows} >> nth=2 >> a`); await p.waitForURL(/opportunity/); await p.goBack(); await is("Back from a listing returns to the same search", (rows) => document.querySelector("#q").value === "grants" && see(rows) >= 10, rows);
  const none = "volcano"; await find(none); await is("no match names the search and says what to try", ([rows, text]) => said() === text && see(rows) === 0 && see("#more") === 0 && see(".card") === 0, [rows, fill(copy.countNothing, { term: none })]);
  await find("women volcano"); await is("a search that nothing fully matches offers the closest and says so", ([rows, text]) => said() === text && see(rows) > 0 && /\bwomen/.test(document.querySelector(rows).dataset.text), [rows, fill(copy.countClosest, { term: "women volcano" })]);
  await find('<img src=x onerror="window.hit=1">'); await is("typed text is shown as text", () => !window.hit && !document.querySelector("#count img") && /<img/.test(said()));
  await find(old.title); await is("a search that only a closed listing matches shows it and says so", ([rows, text]) => said() === text && see(rows) > 0 && [...document.querySelectorAll(rows)].filter((r) => r.checkVisibility()).every((r) => /Closed/.test(r.textContent)), [rows, fill(copy.countNone, { term: old.title })]);
  await find("  "); await is("an empty search returns to the start", start);

  // Home: the link, then the logos.
  const main = ".hero [data-copy]", home = () => p.goto(at("/")), label = (s, text) => p.waitForFunction(([s, text]) => document.querySelector(s).textContent === text, [s, text], { timeout: 4000 }).catch(() => problems.push(`visitor ${width}: ${s} never says ${text}`));
  await home(); await is("the logos come directly after the hero", () => { const [hero, next] = document.querySelectorAll("main > section"); return hero.matches(".hero") && next.querySelectorAll(".logos svg").length === 5; });
  await p.click(main); await label(main, copy.copied); await is("the link is copied", async (link) => (await navigator.clipboard.readText()) === link, LINK); await label(main, copy.copyLink);
  await p.evaluate(() => { navigator.clipboard.real = navigator.clipboard.writeText; navigator.clipboard.writeText = () => Promise.reject(new Error("blocked")); }); await p.click(main); await is("a blocked copy selects the link and explains", ([link, text]) => document.querySelector(".hero [role=status]").textContent === text && getSelection().toString() === link, [LINK, copy.copyFailed]);
  const goes = { claude: "https://claude.ai/customize/connectors", chatgpt: "https://chatgpt.com/plugins", gemini: "https://gemini.google.com/", cursor: "cursor://anysphere.cursor-deeplink/mcp/install" };
  for (const id of ["claude", "chatgpt", "gemini", "claude-code", "cursor"]) {
    const logo = `[data-window="${id}"]`, box = `#${id}`, command = `claude mcp add --transport http posivio ${LINK}`; await home();
    const name = (await p.textContent(logo)).trim(); await p.click(logo);
    await is(`the ${id} logo opens one window, named for it, with the link`, ([box, name, text]) => { const w = document.querySelector(box); return w.open && document.querySelectorAll("dialog[open]").length === 1 && w.querySelector("h2").textContent === `Add to ${name}` && w.querySelector("code").textContent === text && document.activeElement === w.querySelector(".filled"); }, [box, name, id === "claude-code" ? command : LINK]);
    await p.click(`${box} [data-copy]`); await label(`${box} [data-copy]`, copy.copied); await is(`the ${id} window copies it`, async (text) => (await navigator.clipboard.readText()) === text, id === "claude-code" ? command : LINK);
    const seen = new Set(); for (let i = 0; i < 6; i++) { await p.keyboard.press("Tab"); const f = await p.evaluate((box) => { const e = document.activeElement; return { page: e === document.body, inside: !!e.closest(box), ring: getComputedStyle(e).outlineWidth === "3px", what: e.outerHTML.slice(0, 40) }; }, box); if (!f.page) { stops++; seen.add(f.what); expect(f.inside && f.ring, `visitor ${width}: Tab in the ${id} window reaches ${f.what}`); } }
    expect(seen.size >= 3, `visitor ${width}: Tab reaches every control in the ${id} window: ${seen.size}`);
    await p.keyboard.press("Escape"); await is(`Escape closes the ${id} window and returns to its logo`, (logo) => !document.querySelector("dialog[open]") && document.activeElement === document.querySelector(logo), logo);
    if (!goes[id]) continue;
    const url = new URL(await p.getAttribute(`${box} a.filled`, "href")); expect(url.href.startsWith(goes[id]) && url.search.length > 0 === ["claude", "cursor"].includes(id), `${id} opens ${url.href}`);
    if (id === "claude") expect(url.searchParams.get("modal") === "add-custom-connector" && url.searchParams.get("connectorName") === "Posivio" && url.searchParams.get("connectorUrl") === LINK, "Claude opens with the link filled in");
    if (id === "cursor") { expect(url.searchParams.get("name") === "posivio" && Buffer.from(url.searchParams.get("config"), "base64").toString() === JSON.stringify({ url: LINK }), "Cursor opens with the link filled in"); continue; }
    await p.evaluate(() => navigator.clipboard.writeText("something else")); await p.keyboard.press("Space"); await is(`Space opens the ${id} window`, (box) => document.querySelector(box).open, box);
    const [tab] = await Promise.all([c.waitForEvent("page"), p.click(`${box} a.filled`)]); await p.waitForTimeout(100); expect(away.some((x) => x.startsWith(goes[id])), `visitor ${width}: the button opens ${id} in a new tab`); await tab.close(); await p.bringToFront();
    if (id !== "claude") await is(`the link goes with the visitor to ${id}`, async (link) => (await navigator.clipboard.readText()) === link, LINK);
    await p.click(`${box} [data-close]`); await is(`the close button closes the ${id} window`, () => !document.querySelector("dialog[open]"));
  }
  await p.goto(at("/#gemini")); await is("an address can open a window", () => document.querySelector("#gemini").open); await p.mouse.click(5, 5); await is("a click beside the window closes it and clears the address", () => !document.querySelector("dialog[open]") && location.hash === "");
  await p.click('[data-window="gemini"]'); await p.click("#gemini h2"); await is("a click inside keeps it open", () => document.querySelector("#gemini").open); await p.keyboard.press("Escape");
  // How it works
  await p.goto(at("/")); await is("the character waits for the link", () => document.querySelector(".pet").matches(".wait:not(.eat)") && document.querySelector(".pet").getBoundingClientRect().top > innerHeight);
  const rests = async (why) => { await is(`the character eats the link ${why}`, () => document.querySelector(".pet").matches(".eat:not(.wait)")); await p.waitForFunction(() => document.querySelector(".pet").getAnimations({ subtree: true }).every((a) => a.playState === "finished")); await is("then it smiles, and has its coins", () => { const on = (s) => getComputedStyle(document.querySelector(`.pet ${s}`)); return on(".food").opacity === "0" && on(".smile").opacity === "1" && on(".eyes").opacity === "1" && on(".glad").opacity === "0" && /^matrix\(0/.test(on(".mouth").transform) && [...document.querySelectorAll(".pet .coin")].every((c) => ["none", "matrix(1, 0, 0, 1, 0, 0)"].includes(getComputedStyle(c).transform)); }); };
  await p.locator(".pet").scrollIntoViewIfNeeded(); await rests("when someone gets there");
  await p.evaluate(() => { document.querySelector(".pet").classList.remove("eat"); return navigator.clipboard.writeText("something else"); }); await p.click(".step [data-copy]"); await is("the link in the first step can be copied", async (link) => (await navigator.clipboard.readText()) === link, LINK); await rests("when someone copies it");
  await p.mouse.move(2, 2); await is("its eyes follow the pointer", () => parseFloat(document.querySelector(".pet svg").style.getPropertyValue("--x")) < 0);
  const high = await p.evaluate(() => document.querySelector(".how").offsetHeight);
  for (const [i, { chip, ask, finds }] of [...copy.questions.entries()].reverse()) {
    const fits = finds.map((id) => listings.find((o) => o.id === id)).filter((o) => o && !shut(o)).slice(0, 3).map((o) => `/opportunity/${o.id}/`);
    await p.focus(`.chip >> nth=${i}`); await p.keyboard.press("Enter"); await p.waitForFunction(() => document.querySelector(".talk.on").getAnimations({ subtree: true }).every((a) => a.playState === "finished"));
    await is(`"${chip}" shows its question and answer, and nothing jumps`, ([i, ask, fits, high]) => { const seen = [...document.querySelectorAll(".talk")].filter((t) => t.checkVisibility({ visibilityProperty: true })), links = [...seen[0].querySelectorAll("a")].filter((a) => a.checkVisibility()).map((a) => a.getAttribute("href")); return seen.length === 1 && seen[0].querySelector(".said").lastChild.textContent === ask && links.join() === fits.join() && links.length > 0 && getComputedStyle(seen[0].querySelector(".dots")).opacity === "0" && [...document.querySelectorAll('.chip[aria-pressed="true"]')].join() === [document.querySelectorAll(".chip")[i]].join() && document.querySelectorAll(".chip")[i].ariaPressed === "true" && document.querySelector(".how").offsetHeight === high; }, [i, ask, fits, high]);
  }
  await p.click('.feed a'); await is("Pick yours goes back to the logos", () => { const r = document.querySelector("[data-window]").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
  await p.click('.dig a[href="/browse/"]'); await p.waitForURL(/browse/); await is("the homepage leads to the search", start);
  if (process.env.SITE) for (const [from, open] of [["/mcp", null], ["/install/#chatgpt", "chatgpt"]]) { await p.goto(at(from)); await is(`${from} opens the homepage`, (open) => location.pathname === "/" && (document.querySelector("dialog[open]")?.id ?? null) === open, open); } // only the real server does this
  // Numbers
  await p.goto(at("/")); if (!process.env.SITE) await is("the homepage has four cards", () => see(".stat") === 4 && see('.head a[href="/numbers/"]') === 1);
  await p.click('nav a[href="/numbers/"]'); await p.waitForURL(/numbers/); await is("the tab opens the numbers and says so", () => document.querySelector("nav [aria-current]").textContent === document.querySelector("h1").textContent && see(".plot") === 4 && see(".tip") === 0);
  const shows = (i) => is(`day ${i + 1} on the chart says its number, inside its card`, (i) => { const day = document.querySelectorAll(".plot i")[i], tip = document.querySelector(".tip"), t = tip.getBoundingClientRect(), c = tip.closest(".stat").getBoundingClientRect(); return tip.textContent === `${day.dataset.n} ${day.dataset.on}` && day.matches(".on") && document.querySelectorAll(".on").length === 1 && t.left >= c.left && t.right <= c.right; }, i);
  for (const i of [0, 14, 29]) { await p.hover(`.plot i >> nth=${i}`); await shows(i); }
  await p.mouse.move(2, 2); await is("and nothing once the pointer leaves", () => see(".tip") === 0);
  await p.focus(".plot"); await p.keyboard.press("ArrowLeft"); await shows(28); await p.keyboard.press("Home"); await p.keyboard.press("ArrowLeft"); await shows(0); await p.keyboard.press("End"); await shows(29); await p.keyboard.press("Tab"); await is("and nothing once the chart loses focus", () => document.querySelector(".tip").textContent === "");
  await p.click("summary"); await is("every day on the charts is in a table too", () => { const rows = [...document.querySelectorAll("details tbody tr")].filter((r) => r.checkVisibility()), plots = [...document.querySelectorAll(".plot")]; return rows.length === 30 && rows.reverse().every((r, d) => plots.every((plot, i) => plot.children[d].dataset.n === r.cells[i + 1].textContent)); });
  const [answer] = await Promise.all([p.waitForResponse(/no-such/), p.goto(at("/opportunity/no-such-listing/"))]); expect(answer.status() === 404, "an unknown listing is a 404"); await is("and leads back to the search", (text) => document.querySelector("h1").textContent === text && see('main a[href="/browse/"]') === 1, copy.missing);
  await b.close();
}

// What is counted, for a person, for someone who says no, and for a robot. Everything else in this file runs as a robot, so it must add nothing.
async function counting(b) {
  const person = async (more = "") => {
    const c = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
    await c.route((url) => !["127.0.0.1", new URL(at("/")).hostname].includes(url.hostname), (route) => route.abort());
    await c.addInitScript(`Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }); ${more}`);
    if (process.env.SITE) { await c.exposeBinding("tell", (_, word) => { sent.push(word); }); await c.addInitScript(() => {
      // A page that is closing cannot tell the test anything, so it leaves the word for the next page to pass on.
      let leaving; addEventListener("pagehide", () => { leaving = true; });
      const left = sessionStorage.getItem("left"); if (left) { sessionStorage.removeItem("left"); left.split(" ").forEach((word) => window.tell(word)); }
      navigator.sendBeacon = (_, word) => { if (leaving) sessionStorage.setItem("left", [sessionStorage.getItem("left"), word].filter(Boolean).join(" ")); else window.tell(word); return true; };
    }); } // add nothing to a real site's numbers
    return c;
  };
  const adds = async (what, words, act) => { sent.length = 0; await act(); for (let i = 0; i < 25 && sent.length < words.length; i++) await new Promise((ok) => setTimeout(ok, 100)); await new Promise((ok) => setTimeout(ok, 150)); expect(sent.join() === words.join(), `counting: ${what} adds "${words}", not "${sent}"`); };
  let c = await person(), p = await c.newPage(); const day = (n) => p.clock.setFixedTime(new Date(`${after(n)}T12:00:00`)), says = (text) => p.waitForFunction((t) => document.querySelector("#counting p").textContent === t, text, { timeout: 2000 }).catch(() => problems.push(`counting: the privacy page never says "${text}"`));
  await adds("a first visit", ["visit", "new"], () => p.goto(at("/")));
  await adds("more pages on the same day", [], async () => { await p.reload(); await p.goto(at("/browse/")); await p.goto(at("/")); });
  await adds("copying twice", ["copy"], async () => { await p.click(".hero [data-copy]"); await p.click(".hero [data-copy]"); });
  await adds("copying in a window as well", [], async () => { await p.click('[data-window="gemini"]'); await p.click("#gemini [data-copy]"); await p.keyboard.press("Escape"); });
  await adds("opening ChatGPT", ["open:chatgpt"], async () => { await p.click('[data-window="chatgpt"]'); await Promise.all([c.waitForEvent("page"), p.click("#chatgpt a.filled")]); await p.bringToFront(); await p.keyboard.press("Escape"); });
  await adds("copying the Claude Code command", ["open:claude-code"], async () => { await p.click('[data-window="claude-code"]'); await p.click("#claude-code [data-copy]"); });
  await p.goto(at("/browse/"));
  await adds("typing a search", ["search"], () => p.type("#q", "education", { delay: 30 }));
  await adds("a search with no full match", ["search", "search-none"], () => p.fill("#q", "volcano"));
  await adds("one letter", [], async () => { await p.fill("#q", "v"); await new Promise((ok) => setTimeout(ok, 1600)); });
  await adds("a search left at once for a listing", ["search"], async () => { await p.fill("#q", "rhodes"); await p.click('#results a[href*="rhodes-scholarship"]'); await p.waitForURL(/opportunity/); });
  await adds("going on to the listing's own page", ["official"], () => Promise.all([c.waitForEvent("page"), p.click("[data-official]")]));
  await p.bringToFront();
  await adds("coming back the next day", ["visit", "returned"], async () => { await day(1); await p.goto(at("/")); });
  await adds("and the day after", ["visit"], async () => { await day(2); await p.goto(at("/")); });
  await p.goto(at("/privacy/")); await says(copy.counted); await p.click("#counting button"); await says(copy.notCounted);
  await adds("someone who said no", [], async () => { await day(3); await p.goto(at("/")); await p.click(".hero [data-copy]"); });
  expect((await p.evaluate(() => localStorage.getItem("posivio-visits"))) === '{"off":true}', "counting: saying no removes the day of the last visit");
  await p.goto(at("/privacy/")); await says(copy.notCounted); await p.click("#counting button"); await says(copy.counted);
  await adds("someone who changed their mind", ["copy"], async () => { await p.goto(at("/")); await p.click(".hero [data-copy]"); });
  await c.close();
  c = await person('Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true });'); p = await c.newPage();
  await adds("a browser that asks not to be tracked", [], async () => { await p.goto(at("/")); await p.click(".hero [data-copy]"); });
  await p.goto(at("/privacy/")); expect((await p.textContent("#counting p")) === copy.notCountedAsked && !(await p.isVisible("#counting button")) && (await p.evaluate(() => localStorage.length)) === 0, "counting: that browser is told so, and keeps nothing"); await c.close();
  c = await person('Object.defineProperty(window, "localStorage", { get: () => { throw new Error("blocked"); } });'); p = await c.newPage(); p.on("pageerror", (e) => problems.push(`counting with storage blocked: ${e}`));
  await adds("a browser that keeps nothing", ["copy"], async () => { await p.goto(at("/")); await p.click(".hero [data-copy]"); }); await c.close();
}

// The first screen of the homepage, at the size a phone's browser leaves for a page.
async function firstScreen(b) {
  { const c = await b.newContext({ reducedMotion: "reduce" }), p = await c.newPage(); await p.goto(at("/")); await p.locator(".pet").scrollIntoViewIfNeeded(); await p.click(".pet"); await p.click(".chip >> nth=1");
    const r = await p.evaluate(() => ({ moving: document.getAnimations().length, pet: document.querySelector(".pet").className, coin: getComputedStyle(document.querySelector(".coin")).transform, said: document.querySelector(".talk.on .said").lastChild.textContent })); expect(r.moving === 0 && r.pet === "pet" && r.coin === "none" && r.said === copy.questions[1].ask, `for someone who asks for less motion nothing moves, and all of it works: ${JSON.stringify(r)}`); await c.close(); }
  if (!process.env.SITE) { const p = await b.newPage(); await p.goto(at("/?none")); expect((await p.locator(".stat").count()) === 0 && !(await p.isVisible("[data-live]")), "before anything is counted the homepage has no cards"); await p.goto(at("/?first")); expect((await p.locator(".stat").count()) === 2, "a number that is still 0 has no card"); await p.close(); }
  for (const [width, height] of [[320, 454], [360, 560], [375, 553], [390, 664], [412, 785], [1280, 720]]) {
    const c = await b.newContext({ viewport: { width, height } }), p = await c.newPage(); await p.goto(at("/"));
    const r = await p.evaluate(() => { const end = (s) => Math.round(document.querySelector(s).getBoundingClientRect().bottom); return { button: end(".hero [data-copy]"), logos: end(".logos") }; });
    expect(r.button <= height, `the copy button is on the first screen at ${width} by ${height}: it ends at ${r.button}`);
    if (height > 660) expect(r.logos <= height, `the logos are on the first screen at ${width} by ${height}: they end at ${r.logos}`);
    await c.close();
  }
}

// The same build, opened on a later day.
async function later(b) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await c.newPage(), go = async (day, address) => { await p.clock.setFixedTime(new Date(`${day}T12:00:00`)); await p.goto(at(address)); };
  const soon = listings.filter((o) => !shut(o) && o.deadline > today).sort((x, y) => x.deadline.localeCompare(y.deadline))[0];
  const dayAfter = (n) => new Date(Date.parse(soon.deadline) + n * 864e5).toISOString().slice(0, 10), address = `/opportunity/${soon.id}/`;
  for (const [n, note, calendar] of [[-1, copy.oneDay, true], [0, copy.closesToday, true], [1, copy.closed, false]]) { await go(dayAfter(n), address); const r = await p.evaluate(() => [document.querySelector("dl [data-day]").textContent, document.querySelector("a[data-until]").checkVisibility()]); expect(r[0] === note && r[1] === calendar, `${n} days after a deadline: ${r}`); }
  for (const days of [10, 25]) {
    const day = after(days), n = live(day); await go(day, "/");
    const r = await p.evaluate(() => ({ lists: [...document.querySelectorAll("[data-show]")].map((l) => [...l.children].filter((e) => e.checkVisibility()).map((e) => e.dataset.until ?? "9999")), counts: [...document.querySelectorAll("[data-count]")].map((e) => +e.textContent) }));
    expect(r.lists.length === copy.questions.length + 1 && r.lists.every((l) => l.length > 0 && l.length <= 3 && l.every((d) => d >= day)) && r.counts.every((x) => x === n), `in ${days} days the homepage is still right: ${JSON.stringify(r)}, not ${n}`);
    await go(day, "/browse/"); const cards = await p.evaluate(() => [...document.querySelectorAll(".card")].filter((e) => e.checkVisibility()).map((e) => e.dataset.until ?? "9999")); expect(cards.length === 3 && cards.every((d) => d >= day), `in ${days} days the cards are still open: ${cards}`);
    const grants = listings.filter((o) => !shut(o, day) && o.type === "seminar").length; await go(day, "/browse/?q=seminar"); expect((await p.evaluate(() => [...document.querySelectorAll("#results li")].filter((r) => r.dataset.type === "seminar" && !r.dataset.closed && !r.hidden).length)) === Math.min(grants, 10), `in ${days} days a search leaves out what has closed`);
  }
  await c.close();
}

async function withoutScripts(b) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false }), p = await c.newPage(), shows = (s) => p.locator(s).first().isVisible();
  await p.goto(at("/browse/")); expect((await p.locator("#results li").count()) === listings.length && (await p.locator("#results li").last().isVisible()) && !(await shows(".search")) && !(await shows("#count")) && !(await shows("[data-day]")), "without scripts every listing is there, with no search and no day counts");
  await p.goto(at("/")); expect((await shows(".said")) && (await shows(".finds a")) && !(await shows(".chip")) && (await shows(".pet .smile")), "without scripts one example is there, with nothing to press");
  expect((await shows(".hero code")) && !(await shows("[data-copy]")) && !(await shows("dialog")) && (await p.getAttribute('[data-window="chatgpt"]', "href")) === "https://chatgpt.com/plugins", "without scripts the link can be selected and a logo leads to its assistant");
  await c.close();
}

// What Browse costs to open.
async function weigh(b) {
  const c = await b.newContext(), p = await c.newPage(), asked = []; p.on("request", (r) => !/favicon/.test(r.url()) && asked.push(r.url()));
  const page = await p.goto(at("/browse/"), { waitUntil: "networkidle" }), bytes = (await page.request().sizes()).responseBodySize;
  expect(asked.length === 1 && bytes < BUDGET, `Browse must be one request under ${BUDGET / 1000} KB: ${asked.length} requests, ${bytes} bytes`); await c.close();
  return `Browse: ${asked.length} request, ${(bytes / 1000).toFixed(0)} KB of ${BUDGET / 1000}`;
}

(async () => {
  ({ copy, fill } = await import("./lib/copy.mjs")); await numbers();
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const count = files(), b = await chromium.launch(), weight = await weigh(b);
  const names = Object.keys(pages), jobs = ["light", "dark"].flatMap((scheme) => [1280, 900, 720, 390, 320].flatMap((width) => names.map((name) => ({ scheme, width, name }))));
  jobs.push(...names.flatMap((name) => [1280, 640].map((width) => ({ scheme: "light", width, name, big: true })))); // the reader has doubled their text size
  const work = [() => visit(1280), () => visit(390), () => later(b), () => counting(b), () => firstScreen(b), () => withoutScripts(b), ...jobs.map((j) => () => view(b, j))];
  await Promise.all(Array.from({ length: Math.max(2, os.cpus().length) }, async () => { for (let job; (job = work.shift()); ) await job().catch((e) => problems.push(`stopped: ${e.message.split("\n").slice(0, 3).join(" ")}`)); }));
  await b.close(); server.close();
  console.log(`${count} files, ${views} views, ${stops} tab stops, ${steps} actions. ${weight}`);
  const groups = new Map(); // one line per fault, however many views show it
  for (const x of new Set(problems)) { const what = x.slice(x.indexOf(": ") + 2).replace(/\d+(\.\d+)?/g, "N"); groups.set(what, [...(groups.get(what) ?? []), x]); }
  for (const [, xs] of groups) console.log(`PROBLEM ${xs[0]}${xs.length > 1 ? ` (and ${xs.length - 1} more)` : ""}`);
  console.log(`${groups.size} problems`); process.exit(groups.size ? 1 : 0); // a step that stopped halfway must not keep this running
})();
