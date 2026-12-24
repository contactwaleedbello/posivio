// Tests the built site. Run `npm run build` first. Needs playwright and axe-core, which are not installed
// with the site: AXE=/path/to/axe-core/axe.min.js npm test
// Add a word to run only the tests whose names contain it: npm test -- register
import { AsyncLocalStorage } from "node:async_hooks";
import { execFile } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { strict as assert } from "node:assert";
import { serve } from "../scripts/serve.mjs";
import { reviewed } from "../lib/review.js";
import { hasReviewerEvidence } from "../../server/src/review.ts";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const axe = readFileSync(process.env.AXE || require.resolve("axe-core/axe.min.js"), "utf8");
const repo = fileURLToPath(new URL("../../", import.meta.url)), out = join(repo, "website/out");
const json = (p) => JSON.parse(readFileSync(join(repo, p), "utf8"));
const data = json("data/opportunities.json"), all = data.opportunities;
const words = Object.fromEntries([...json("project/product/experience.json").copy.map((c) => [c.id, c.text]), ...Object.entries(json("project/product/added-words.json").words)]);
const k = (id, v = {}) => words[id].replace(/\{(\w+)\}/g, (_, n) => v[n]);

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = iso(new Date()), isClosed = (o, day = today) => o.status === "closed" || (o.deadline && o.deadline < day);
const open = all.filter((o) => !isClosed(o)), LINK = "https://posivio.fly.dev/mcp";
const isPublic = (o) => o.added_by === "collector" && /\/feed(\.xml|\/)?$/.test(o.source);

const html = (root) => readdirSync(root, { recursive: true }).filter((f) => f.endsWith(".html")).map((f) => [f, readFileSync(join(root, f), "utf8")]);
const plain = (s) => s.replace(/<(style|script)[\s\S]*?<\/\1>/g, " ").replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ");

const tests = [], test = (name, run) => tests.push({ name, run });
const facts = [];
let browser, base;
const mine = new AsyncLocalStorage(); // the browser windows each test has opened
async function page(path, { width = 1280, scheme = "light", js = true, now, setup, root = base, permissions } = {}) {
  const c = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, javaScriptEnabled: js, bypassCSP: true, permissions });
  mine.getStore().push(c);
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.requests = []; p.errors = [];
  p.on("request", (r) => r.url().startsWith("http") && p.requests.push(r)); p.on("pageerror", (e) => p.errors.push(e.message));
  if (now) await p.clock.setFixedTime(now);
  if (setup) await p.addInitScript(setup);
  p.answer = await p.goto(root + path);
  return p;
}
const place = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + scrollX, r.y + scrollY, r.width, r.height].map(Math.round); });
const text = (p, selector) => p.locator(selector).innerText();
const spoken = async (p, id, want) => { await p.waitForFunction(([i, w]) => document.getElementById(i).textContent === w, [id, want], { timeout: 2000 }).catch(async () => assert.equal(await p.locator(`#${id}`).textContent(), want)); };
const titles = (p) => p.locator("#register .row-title").allInnerTexts();
const shownIds = (p) => p.locator("#register .row-title").evaluateAll((as) => as.map((a) => a.pathname.split("/")[2]));
const count = (last, matches, { term, filtered, hidden } = {}) => k(term ? "K-14" : filtered ? "K-136" : "K-12", { first: 1, last, matches, term }) + (hidden ? ` · ${k("K-134", { hidden })}` : "");

/* ---------- the files ---------- */
test("files: one page for each listing, and nothing else to load", () => {
  const pages = html(out);
  assert.deepEqual(readdirSync(join(out, "opportunity")).sort(), all.map((o) => o.id).sort());
  assert.equal(pages.length, all.length + 5);
  assert.deepEqual(readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && !f.name.endsWith(".html")).map((f) => f.name), []);
  facts.push(`${pages.length} pages`);
});
test("files: every page has one main heading, its own title, the skip link and the reminder", () => {
  const seen = new Map();
  for (const [f, h] of html(out)) {
    assert.equal(h.match(/<h1[ >]/g)?.length, 1, f); assert.match(h, /<html lang="en-GB">/); assert.match(h, /<main id="main" tabindex="-1">/);
    for (const id of ["K-21", "K-30"]) assert.ok(plain(h).includes(words[id]), `${f} lacks ${id}`);
    assert.ok(!/undefined|\[object|NaN|\{\w+\}/.test(plain(h)), `${f} shows a gap: ${plain(h).match(/.{30}(undefined|\[object|NaN|\{\w+\}).{10}/)?.[0]}`);
    assert.ok(!/<\/div>[^<\s]+<\/body>/.test(h), `${f} has stray text at the end`);
    const title = h.match(/<title[^>]*>(.*?)<\/title>/)[1]; if (!f.startsWith("404")) { assert.ok(!seen.has(title), `${f} and ${seen.get(title)} have the same title`); seen.set(title, f); }
  }
});
test("files: no collection site is named, except in the 80 links the owner accepted", () => {
  const sites = [...new Set(all.filter(isPublic).map((o) => new URL(o.source).hostname.replace(/^www\./, "")))];
  const names = new RegExp([...sites.map((s) => s.replaceAll(".", "\\.")), "fundsforNGOs", "Opportunity Desk", "Terra ?Viva", "Scholars4dev", "GrantsForNonprofits", "Opportunities ?For ?Africans", "api\\.grants\\.gov", "appeared (first )?on", "Read More", "/feed\\b"].join("|"), "i");
  const links = all.filter(isPublic).map((o) => `href="${o.application_link.replaceAll("&", "&amp;")}"`); let accepted = 0;
  for (const [f, h] of html(out)) {
    const rest = links.reduce((t, l) => { const parts = t.split(l); accepted += parts.length - 1; return parts.join(""); }, h);
    assert.ok(!names.test(rest), `${f}: ${rest.match(new RegExp(`.{0,60}(${names.source}).{0,30}`, "i"))?.[0]}`);
  }
  assert.equal(accepted, links.length * 2); // once in the register and once on the record
});
test("files: every link inside the site leads somewhere", () => {
  const files = new Map(html(out)), bad = new Set();
  for (const [f, h] of files) for (const [, to] of h.matchAll(/href="([/#][^"]*)"/g)) {
    const [path, hash] = to.split("#"), target = path ? files.get(`${path.split("?")[0].slice(1)}index.html`) : h;
    if (!target || (hash && !target.includes(`id="${hash}"`))) bad.add(`${f} -> ${to}`);
  }
  assert.deepEqual([...bad], []);
});
test("files: every approved sentence is used", () => {
  const site = html(out).map(([, h]) => plain(h) + [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join(" ") + [...h.matchAll(/(?:placeholder|aria-label|content)="([^"]*)"/g)].map((m) => m[1].replaceAll("&#x27;", "'")).join(" ")).join(" ");
  const missing = Object.entries(words).filter(([, t]) => !t.split(/\{\w+\}/).every((part) => site.includes(part.trim()))).map(([id]) => id);
  // These need a listing the data does not have today (the next group of tests makes them), or belong to the connector.
  const later = ["K-16", "K-19", "K-115", "K-154", "K-155", "K-156", "K-158"], connector = ["K-191", "K-192", "K-193"], splitByLink = ["K-95", "K-104"];
  assert.deepEqual(missing.sort(), [...later, ...connector, ...splitByLink].sort());
});
test("files: the rule for a checked listing is the same as the connector's", () => {
  const good = { reviewer: "A", date: "2026-12-20", source: "https://example.org/", fields: ["funding_amount", "deadline", "eligibility"] };
  for (const r of [null, undefined, {}, good, { ...good, reviewer: " " }, { ...good, date: "2026-02-31" }, { ...good, date: "20 Dec" }, { ...good, source: "x" }, { ...good, source: "ftp://a.b" }, { ...good, source: "https://u:p@a.b" }, { ...good, fields: ["deadline"] }, { ...good, fields: "deadline" }]) assert.equal(reviewed(r), hasReviewerEvidence(r), JSON.stringify(r));
  assert.equal(reviewed(good), true);
});

/* ---------- the build, tried on changed copies of the data ---------- */
const ready = {};
async function build(name, change) {
  const dir = mkdtempSync(join(tmpdir(), "posivio-site-"));
  try {
    for (const p of ["data", "server/src", "project/product", "project/design/system", "website"]) cpSync(join(repo, p), join(dir, p), { recursive: true, verbatimSymlinks: true, filter: (f) => !/website\/(out|\.next)$/.test(f) });
    const file = join(dir, "data/opportunities.json"), d = JSON.parse(readFileSync(file, "utf8")), changed = change(d, dir);
    if (changed !== null) writeFileSync(file, typeof changed === "string" ? changed : JSON.stringify(d));
    const r = await new Promise((done) => execFile("npm", ["run", "build"], { cwd: join(dir, "website") }, (error, stdout, stderr) => done({ code: error?.code ?? 0, log: stdout + stderr })));
    if (!r.code) { r.root = join(dir, "website/out"); r.server = await serve(0, r.root + "/"); r.url = `http://127.0.0.1:${r.server.address().port}`; ready[name] = r; }
    return { ...r, done: () => { r.server?.close(); rmSync(dir, { recursive: true, force: true }); } };
  } catch (e) { rmSync(dir, { recursive: true, force: true }); throw e; }
}
for (const [what, change, says] of [
  ["cannot be read", () => '{"opportunities": [', /opportunities\.json/],
  ["is empty", (d) => { d.opportunities = []; }, /the list of opportunities is empty/],
  ["has a listing with no title", (d) => { d.opportunities[3].title = ""; }, /has no title/],
  ["has an unsafe link", (d) => { d.opportunities[3].application_link = "javascript:alert(1)"; }, /is not a web address/],
  ["has the same id twice", (d) => { d.opportunities[3].id = d.opportunities[4].id; }, /same id/],
  ["comes with no countable tools", (d, dir) => { writeFileSync(join(dir, "server/src/read-tools.ts"), ""); }, /No tools found/],
]) test(`build: stops with a clear reason when the data ${what}`, async () => {
  const r = await build(what, change);
  try { assert.notEqual(r.code, 0, "the build passed"); assert.match(r.log, says); } finally { r.done(); }
});
test("build: counts and unusual listings follow the data", async () => {
  const day = (n) => iso(new Date(Date.now() + n * 864e5)), blank = { ...all[0], tips: [], theme: [], eligibility: [], tags: [], description: "Example.", country: null, region: null, scope: "global", status: "active", added_by: null, deadline: day(40), funding_amount: "£5" };
  const review = { reviewer: "A", date: "2026-12-20", source: "https://example.org/", fields: ["funding_amount", "deadline", "eligibility"] };
  const extra = {
    checked: { review }, "odd-check": { review: { state: "maybe" } }, rolling: { deadline: null, rolling: true }, damaged: { deadline: "soon", funding_amount: { a: 1 } },
    "closed-early": { status: "closed" }, "closed-undated": { status: "closed", deadline: null }, odd: { type: "prize", scope: "moon", title: 'Odd <img src=x onerror="document.title=1"> & co', organization: "" }, "zebra-open": { type: "fellowship", title: "Zebra open" }, "zebra-passed": { title: "Zebra passed", type: "grant", deadline: day(-9) }, "private-save": { added_by: "local-mcp-user", title: "Private save" },
  };
  const r = await build("extra", (d) => { d.opportunities.push(...Object.entries(extra).map(([id, more]) => ({ ...blank, id: `x-${id}`, title: `Example ${id}`, ...more }))); d.updated_at = "2027-01-03"; });
  try {
    assert.equal(r.code, 0, r.log.slice(-900));
    const n = all.length + 9, p = await page("/browse/?passed=show&q=example", { root: r.url });
    const top = await text(p, "main .text >> nth=0"); assert.equal(top, `${k("K-115", { checked: 1, total: n, unchecked: n - 1 })} ${k("K-116", { updatedDate: "3 Jan 2027" })}`);
    const row = (id) => p.locator(`tr:has(a[href="/opportunity/x-${id}/"])`).innerText();
    for (const [id, ...want] of [["checked", k("K-158", { checkedDate: "20 Dec 2026" })], ["odd-check", words["K-16"]], ["rolling", words["K-154"], words["K-155"]], ["damaged", words["K-156"]], ["closed-early", words["K-175"]], ["closed-undated", words["K-175"]], ["odd", "Odd <img src=x", words["K-157"], words["N-01"].toUpperCase()]]) for (const w of want) assert.ok((await row(id)).includes(w), `${id} lacks "${w}": ${await row(id)}`);
    assert.equal(await p.locator('tr:has(a[href="/opportunity/x-damaged/"]) >> text=could not be read').count(), 2);
    assert.equal(await p.locator('tr:has(a[href="/opportunity/x-checked/"]) .marker-checked').count(), 1); assert.equal(await p.locator('tr:has(a[href="/opportunity/x-odd-check/"]) .marker-checked').count(), 0);
    assert.deepEqual(p.errors, []); assert.notEqual(await p.title(), "1");
    // "Every listing has passed" is said only when it is true of the whole register, not just of the type chosen.
    const answer = async (address) => text(await page(address, { root: r.url }), ".empty");
    assert.ok((await answer("/browse/?q=zebra+passed")).startsWith(k("N-03", { term: "zebra passed" })));
    const other = await answer("/browse/?q=zebra&type=grant"); assert.ok(other.startsWith(k("K-11", { term: "zebra" })), other); assert.ok(other.includes(k("K-162", { hidden: 1 })));
    assert.ok(!html(r.root).some(([, h]) => h.includes("Private save")), "a private listing was published");
    assert.match(await text(await page("/opportunity/x-checked/", { root: r.url }), ".check-done"), /Details checked on 20 Dec 2026\./);
    assert.equal(await text(await page("/opportunity/x-closed-early/", { root: r.url }), "#record-status dd"), `${words["K-173"]}\n${words["K-175"]}`);
    assert.equal(await text(await page("/opportunity/x-rolling/", { root: r.url }), "#record-status dd"), `${words["K-180"]}\n${words["K-181"]}`);
    assert.ok((await text(await page("/", { root: r.url }), "h1")).includes(String(n)));
  } finally { r.done(); }
});

/* ---------- copying the link ---------- */
test("copy: success is stated only once the browser confirms it, and nothing moves", async () => {
  const p = await page("/", { permissions: ["clipboard-read", "clipboard-write"], setup: () => { const real = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = (t) => new Promise((ok) => { window.letGo = () => ok(real(t)); }); } });
  const b = p.locator("[data-copy]"), before = await place(b);
  await b.click(); assert.equal(await b.innerText(), words["K-01"]);
  await p.evaluate(() => window.letGo()); await p.waitForFunction((w) => document.querySelector("[data-copy]").textContent.endsWith(w), words["K-02"]);
  await spoken(p, "status", words["K-02"]); assert.deepEqual(await place(b), before);
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), LINK);
  assert.equal(await p.evaluate(() => document.activeElement.textContent.endsWith("clipboard")), true, "focus left the button");
  await p.waitForFunction((w) => document.querySelector("[data-copy]").textContent === w, words["K-01"], { timeout: 2600 });
  // The same test, because the clipboard is shared: each button on the install page copies its own text.
  await p.goto(`${base}/install/`);
  const want = [LINK, `claude mcp add --transport http posivio ${LINK}`, `{"mcpServers":{"posivio":{"url":"${LINK}"}}}`];
  assert.equal(await p.locator("[data-copy]").count(), 3);
  for (const [i, w] of want.entries()) {
    const c = p.locator("[data-copy]").nth(i), was = await place(c); await c.click(); await p.waitForFunction(() => window.letGo); await p.evaluate(() => { window.letGo(); window.letGo = null; });
    await p.waitForFunction((n) => document.querySelectorAll("[data-copy]")[n].textContent.endsWith("clipboard"), i); assert.equal(await p.evaluate(() => navigator.clipboard.readText()), w); assert.deepEqual(await place(c), was);
  }
});
for (const [how, setup] of [["refuses", () => { navigator.clipboard.writeText = () => Promise.reject(new Error("no")); }], ["has no clipboard", () => { Object.defineProperty(navigator, "clipboard", { value: undefined }); }]]) test(`copy: when the browser ${how}, the link is selected and the page says so`, async () => {
  const p = await page("/", { setup }), b = p.locator("[data-copy]");
  await b.click(); await spoken(p, "alert", words["K-03"]);
  assert.equal(await b.innerText(), words["K-41"]); assert.equal(await p.evaluate(() => String(getSelection())), LINK); assert.equal(await text(p, ".message"), words["K-03"]);
  await p.waitForTimeout(2200); assert.equal(await b.innerText(), words["K-41"], "the message did not stay");
  await b.click(); await p.waitForTimeout(80); assert.equal(await p.locator(".message").count(), 1);
  await p.keyboard.press("Control+C"); assert.equal(await p.locator(".message").count(), 0); assert.equal(await b.innerText(), words["K-01"]);
});
/* ---------- the homepage door ---------- */
test("door: an empty search is answered in place", async () => {
  const p = await page("/"), field = p.locator("#door input");
  await field.fill("   "); await field.press("Enter"); await spoken(p, "status", words["K-08"]);
  assert.equal(new URL(p.url()).pathname, "/"); assert.equal(await text(p, "#door .message"), words["K-08"]); assert.equal(await p.evaluate(() => document.activeElement.id), "door-term"); assert.equal(await field.getAttribute("aria-describedby"), "door-hint");
  await field.fill("c"); assert.equal(await p.locator("#door .message").count(), 0);
  await field.fill("women"); await field.press("Enter"); await p.waitForURL("**/browse/?q=women"); assert.equal(await p.locator("#search input").inputValue(), "women");
});
test("door: each theme link finds listings", async () => {
  const p = await page("/"), links = await p.locator(".strip-inline a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  assert.equal(links.length, 6);
  for (const l of links) { await p.goto(base + l); assert.ok((await titles(p)).length > 0, l); }
});

/* ---------- the register ---------- */
test("register: opens with 30 listings, the true count and nothing announced", async () => {
  const p = await page("/browse/");
  assert.equal((await titles(p)).length, 30); assert.equal(await text(p, "#count"), count(30, open.length, { hidden: all.length - open.length }));
  await p.waitForTimeout(120); assert.equal(await p.locator("#status").textContent(), ""); assert.deepEqual(p.errors, []);
  assert.ok((await p.locator("#register").boundingBox()).height > 1000, "the table is not on the page");
  const curated = all.filter((o) => o.added_by !== "collector").length, first = await p.locator("#register").boundingBox(), line = p.locator("main .text").first();
  assert.ok((await line.innerText()).startsWith(k("K-114", { curated, total: all.length, collected: all.length - curated }))); assert.ok((await line.boundingBox()).y < first.y);
});
test("register: type, scope and order change the list and the count", async () => {
  const p = await page("/browse/"), n = (f) => open.filter(f).length;
  for (const type of ["grant", "fellowship", "seminar", "event", "other"]) { await p.selectOption("#type", type); const m = n((o) => o.type === type), h = all.filter((o) => o.type === type).length - m; const want = count(Math.min(30, m), m, { filtered: true, hidden: h }); assert.equal(await text(p, "#count"), want); await spoken(p, "status", want); }
  await p.selectOption("#type", "");
  for (const scope of ["global", "africa", "thematic", "country", "unknown"]) { await p.selectOption("#scope", scope); const m = n((o) => o.scope === scope), h = all.filter((o) => o.scope === scope).length - m; assert.equal(await text(p, "#count"), count(Math.min(30, m), m, { filtered: true, hidden: h })); }
  await p.selectOption("#scope", ""); await p.selectOption("#order", "deadline");
  const dates = await p.locator("#register tbody tr").evaluateAll((rs) => rs.map((r) => r.dataset.date ?? "none")); assert.deepEqual(dates, open.map((o) => o.deadline ?? "none").sort().slice(0, 30));
});
test("register: a search matches every word, in any case, with or without accents", async () => {
  const p = await page("/browse/"), search = async (t) => { await p.fill("#search input", t); await p.click("#search button"); return titles(p); };
  const some = await search("CLIMATE"); assert.ok(some.length > 2); assert.ok((await text(p, "#count")).includes("“CLIMATE”"));
  assert.ok((await search("climate Africa")).length <= some.length); assert.ok((await search("women's")).length > 0);
  assert.deepEqual(await search("rhodes trust"), ["Rhodes Scholarship"]); assert.equal((await search("ship")).length, 0, "matched the end of a word");
  const p2 = await page("/browse/?passed=show&q=united+kingdom"), uk = all.filter((o) => ["England", "Wales", "UK", "United Kingdom"].includes(o.country)).length;
  assert.ok(Number((await text(p2, "#count")).match(/of (\d+)/)[1]) >= uk, "a UK listing is missing from a search for United Kingdom");
  await search("   "); assert.equal(await text(p, "#count"), count(30, open.length, { hidden: all.length - open.length }));
});
test("register: Show more listings adds 30 and moves focus to the first new one", async () => {
  const p = await page("/browse/"), more = p.locator("#more button");
  for (let shown = 60; ; shown += 30) {
    await more.click(); const list = await titles(p), last = Math.min(shown, open.length);
    assert.equal(list.length, last); assert.equal(await p.evaluate(() => document.activeElement.textContent), list[shown - 30]);
    if (last === open.length) break;
  }
  assert.equal(await more.isVisible(), false); assert.deepEqual((await shownIds(p)).sort(), open.map((o) => o.id).sort());
});
test("register: Clear filters shows every listing, with closed ones last", async () => {
  const p = await page("/browse/?q=climate&type=grant&scope=global&sort=deadline");
  await p.click("#clear"); assert.equal(await text(p, "#count"), count(30, all.length)); assert.equal(new URL(p.url()).search, "?passed=show"); assert.equal(await p.locator("#search input").inputValue(), ""); assert.equal(await p.isChecked("#hide-passed"), false);
  while (await p.locator("#more button").isVisible()) await p.click("#more button");
  const notes = await p.locator("#register td:nth-child(3)").allInnerTexts(), closed = notes.map((t) => t.includes(words["K-151"])), first = closed.indexOf(true);
  assert.equal(notes.length, all.length); assert.equal(first, open.length); assert.ok(closed.slice(first).every(Boolean));
});
test("register: a search with no matches names the term and offers a way back", async () => {
  const term = 'zz<img src=x onerror="document.title=1">', p = await page(`/browse/?q=${encodeURIComponent(term)}`);
  assert.equal(await p.locator("#register").count(), 0); assert.equal(await text(p, ".empty .subheading"), k("K-11", { term })); assert.ok((await text(p, ".empty")).includes(k("K-161", { total: all.length })));
  assert.equal(await p.locator(".empty button").count(), 1); assert.notEqual(await p.title(), "1"); assert.equal(await p.locator("#more").isVisible(), false);
  await p.click(".empty button"); assert.equal(await text(p, "#count"), count(30, all.length)); assert.equal(await p.evaluate(() => document.activeElement.id), "clear");
  await p.fill("#search input", "zzz"); await p.keyboard.press("Tab"); await p.keyboard.press("Enter"); await spoken(p, "status", k("K-11", { term: "zzz" }));
});
test("register: matches hidden by the checkbox are counted and can be shown", async () => {
  const o = all.find((x) => isClosed(x)), p = await page(`/browse/?q=${encodeURIComponent(o.title)}`);
  assert.equal(await text(p, ".empty .subheading"), k("N-03", { term: o.title }));
  const hidden = Number((await text(p, ".empty .small")).match(/\d+$/)[0]); assert.ok(hidden >= 1);
  await p.click(`.empty button:text-is("${words["K-163"]}")`); assert.ok((await titles(p)).length === hidden); assert.equal(await p.isChecked("#hide-passed"), false); assert.equal(await p.evaluate(() => document.activeElement.id), "hide-passed");
  const q = await page("/browse/?type=event&scope=thematic"); assert.equal(await text(q, ".empty .subheading"), words["K-15"]);
});
test("register: Back from a record returns to the same list, and odd addresses do no harm", async () => {
  const p = await page("/browse/?type=grant"); await p.click("#more button"); const list = await titles(p); assert.equal(list.length, 60);
  await p.locator(".row-title").nth(40).click(); await p.waitForURL("**/opportunity/**"); await p.goBack(); await p.waitForURL("**/browse/?type=grant"); assert.deepEqual(await titles(p), list); assert.equal(await p.locator("#type").inputValue(), "grant");
  const q = await page("/browse/?type=boat&scope=moon&sort=9&passed=1"); assert.equal(await text(q, "#count"), count(30, open.length, { hidden: all.length - open.length })); assert.deepEqual(q.errors, []);
});
test("register: every row shows an amount, a deadline and a check state", async () => {
  const p = await page("/browse/?passed=show"); while (await p.locator("#more button").isVisible()) await p.click("#more button");
  const rows = await p.locator("#register tbody tr").evaluateAll((rs) => rs.map((r) => [...r.cells].map((c) => c.innerText.trim())));
  assert.equal(rows.length, all.length); for (const [a, b, c, d] of rows) { assert.ok(b && c && d, a); assert.match(a, /not yet checked — /i); }
  assert.equal(rows.filter((r) => r[1].includes(words["N-02"])).length, all.filter((o) => /\(estimated\)/.test(o.funding_amount)).length);
  assert.equal(rows.filter((r) => r[1].startsWith(words["K-13"])).length, all.filter((o) => !o.funding_amount).length); assert.equal(rows.filter((r) => r[2].startsWith(words["K-152"])).length, all.filter((o) => !o.deadline).length);
});

/* ---------- dates, scripts off, addresses, weight ---------- */
test("dates: the day count follows the visitor's own day", async () => {
  const o = open.find((x) => x.deadline && x.status === "active"), at = (n) => { const [y, m, d] = o.deadline.split("-").map(Number); return new Date(y, m - 1, d + n, 23, 30); };
  for (const [n, note, status, calendar] of [[-2, k("K-148", { days: 2 }), "K-178", 1], [-1, words["K-149"], "K-178", 1], [0, words["K-150"], "K-178", 1], [1, words["K-151"], "K-173", 0]]) {
    const p = await page(`/opportunity/${o.id}/`, { now: at(n) });
    assert.ok((await text(p, "#record")).includes(note), `${n}: ${await text(p, "#record")}`); assert.ok((await text(p, "#record-status")).includes(words[status])); assert.equal(await p.getByRole("link", { name: words["K-186"] }).count(), calendar);
    const q = await page(`/browse/?q=${encodeURIComponent(o.title)}`, { now: at(n) }); assert.equal((await titles(q)).includes(o.title), n < 1);
  }
  const p = await page(`/opportunity/${o.id}/`), to = new URL(await p.getByRole("link", { name: words["K-186"] }).getAttribute("href")), d = o.deadline.replaceAll("-", "");
  assert.equal(to.searchParams.get("text"), o.title); assert.ok(to.searchParams.get("dates").startsWith(`${d}/`)); assert.ok(to.searchParams.get("details").includes(`/opportunity/${o.id}/`));
});
test("no scripts: every listing is there with its date, and one sentence replaces the search", async () => {
  const p = await page("/browse/", { js: false }); assert.equal((await titles(p)).length, all.length); assert.equal(await p.locator("#search").isVisible(), false); assert.equal(await p.locator("#more").isVisible(), false);
  assert.ok((await text(p, "main")).includes(k("K-164", { total: all.length }))); assert.ok(!/days left|Closes today/.test(await text(p, "main")));
  const q = await page(`/opportunity/${open.find((o) => o.deadline).id}/`, { js: false }); assert.equal(await q.locator("#record-status").isVisible(), false); assert.equal(await q.locator(".button-filled").isVisible(), true);
  for (const path of ["/", "/install/"]) assert.ok((await text(await page(path, { js: false }), ".copy-row code")).includes(LINK));
});
test("addresses: a wrong one gives the not-found page", async () => {
  for (const path of ["/opportunity/no-such-listing/", "/nothing"]) { const p = await page(path); assert.equal(p.answer.status(), 404); assert.equal(await text(p, "h1"), words["K-20"]); assert.equal(await p.title(), words["K-35"]); }
  for (const path of ["/", "/install/", "/browse/", "/opportunity/rhodes-scholarship/"]) assert.equal((await page(path)).answer.status(), 200);
});
test("addresses: the skip link and How it works move focus", async () => {
  const p = await page("/browse/"); await p.keyboard.press("Tab"); await p.keyboard.press("Enter"); assert.equal(await p.evaluate(() => document.activeElement.id), "main");
  await p.click(`nav >> text=${words["K-25"]}`); await p.waitForURL("**/#how"); assert.equal(await p.evaluate(() => document.activeElement.id), "how");
  await p.click(".strip >> text=Gemini"); await p.waitForURL("**/install/#gemini"); assert.equal(await p.evaluate(() => document.activeElement.id), "gemini");
});
test("weight: one request for each page, no fonts, and the register is under 200 KB", async () => {
  for (const path of ["/", "/install/", "/browse/", "/opportunity/rhodes-scholarship/"]) {
    const p = await page(path); await p.waitForLoadState("networkidle"); assert.deepEqual(p.requests.map((r) => r.url()), [base + path]);
    const size = gzipSync(readFileSync(join(out, path, "index.html"))).length; facts.push(`${path} ${(size / 1024).toFixed(1)} KB`); if (path === "/browse/") assert.ok(size < 200 * 1024);
  }
});
test("homepage: the first screen holds the whole install and only one filled button", async () => {
  for (const [width, height] of [[1280, 720], [390, 844]]) { const p = await page("/", { width }); await p.setViewportSize({ width, height }); const b = await p.locator(".button-filled").boundingBox(); assert.ok(b.y + b.height <= height, `${width}: the button ends at ${b.y + b.height}`); assert.equal(await p.locator(".button-filled").count(), 1); }
});

/* ---------- how every page looks ---------- */
const longest = open.reduce((a, b) => (b.title.length > a.title.length ? b : a)), gaps = open.find((o) => isPublic(o) && !o.deadline), past = all.find((o) => isClosed(o));
const looks = ["/", "/install/", "/browse/", "/browse/?q=zzzz&passed=show", `/browse/?q=${encodeURIComponent(past.title)}`, "/browse/?passed=show&sort=deadline&scope=unknown", "/opportunity/rhodes-scholarship/", `/opportunity/${longest.id}/`, `/opportunity/${gaps.id}/`, `/opportunity/${past.id}/`, "/missing/"];
let views = 0, stops = 0;
const views_ = ["light", "dark"].flatMap((scheme) => [1280, 900, 720, 390, 320].map((width) => ({ scheme, width }))).concat([1280, 640].map((width) => ({ scheme: "light", width, big: true })));
for (const path of looks) for (const { scheme, width, big } of views_) test(`look: ${path.slice(0, 40)} ${width} ${scheme}${big ? " with double-size text" : ""}`, async () => {
  const p = await page(path, { width, scheme }); views++; const bad = [...p.errors];
  if (big) await p.addStyleTag({ content: "html { font-size: 200%; }" });
  await p.addScriptTag({ content: axe });
  const r = await p.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }));
  bad.push(...r.violations.map((v) => `${v.id} x${v.nodes.length} ${v.nodes[0].target} ${v.nodes[0].any?.[0]?.message ?? ""}`));
  bad.push(...await p.evaluate((dark) => {
    const bad = new Set(), seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
    if (document.documentElement.scrollWidth > innerWidth) bad.add(`scrolls sideways: ${document.documentElement.scrollWidth}`);
    for (const e of document.querySelectorAll("body *")) {
      const s = getComputedStyle(e), r = e.getBoundingClientRect();
      if (seen(e) && r.right > innerWidth + 1 && !e.closest("pre, .skip, thead")) bad.add(`sticks out: ${e.className || e.tagName}`);
      if (seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(s.fontSize) < 12) bad.add(`text under 12px: ${e.className}`);
      if (/Times/.test(s.fontFamily.split(",")[0])) bad.add(`wrong font: ${e.className || e.tagName}`);
      if (s.animationName !== "none" || s.transitionDuration !== "0s") bad.add(`moves: ${e.className}`);
      const [cr, cg, cb, ca = 1] = s.backgroundColor.match(/[\d.]+/g).map(Number); if (dark && seen(e) && ca > 0.5 && (cr + cg + cb) / 3 > 120 && !e.matches(".button-filled, .skip, .marker, input[type=checkbox]")) bad.add(`light ground in the dark theme: ${e.className || e.tagName}`);
    }
    for (const e of document.querySelectorAll("a, button, select, input")) { const h = (e.type === "checkbox" ? e.closest("label") : e).getBoundingClientRect().height; if (seen(e) && h < 23.9 && !e.matches("p > a, li:not(.crumbs li, .strip li) > a")) bad.add(`target ${h.toFixed(1)}px high: ${e.textContent.slice(0, 30)}`); }
    return [...bad];
  }, scheme === "dark"));
  if (!big && scheme === "light" && (width === 1280 || width === 390) || (!big && width === 1280)) {
    const n = await p.evaluate(() => [...document.querySelectorAll('a[href], button, select, input, [tabindex="0"]')].filter((e) => e.checkVisibility()).length);
    for (let i = 0; i < n; i++) {
      await p.keyboard.press("Tab"); stops++;
      const f = await p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e), r = e.getBoundingClientRect(); return { n: e.textContent.trim().slice(0, 30) || e.id, ok: s.outlineStyle === "solid" && parseFloat(s.outlineWidth) === 3 && r.width > 1 && r.bottom > 0 && r.top < innerHeight }; });
      if (!f.ok) bad.push(`no visible ring on ${f.n}`);
    }
  }
  assert.deepEqual(bad, []);
});

/* ---------- run them, a few at a time ---------- */
const server = await serve(); base = `http://127.0.0.1:${server.address().port}`; browser = await chromium.launch();
const only = process.argv[2], queue = tests.filter((t) => !only || t.name.includes(only)), total = queue.length, failed = [];
await Promise.all(Array.from({ length: Math.max(4, cpus().length) }, async () => {
  for (let t; (t = queue.shift()); ) await mine.run([], async () => {
    try { await t.run(); } catch (e) { failed.push([t.name, e.message.split("\n").slice(0, 12).join("\n    ")]); }
    for (const c of mine.getStore()) await c.close();
  });
}));
await browser.close(); server.close();
const groups = Map.groupBy(failed, ([, why]) => why); // one entry for each fault, however many views show it
for (const [why, all] of groups) console.log(`FAILED ${all[0][0]}${all.length > 1 ? ` (and ${all.length - 1} more)` : ""}\n    ${why}`);
console.log(`${total - failed.length} of ${total} tests passed (${views} views, ${stops} tab stops)`); if (facts.length) console.log(facts.join(", "));
process.exitCode = failed.length ? 1 : 0;
