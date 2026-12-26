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
let ours; // what the connector finds for the same words. The site must find the same
// A running site has its own government grants, which change each day, so these checks leave them out. grants() has made-up ones.
const launch = async () => {
  const b = await chromium.launch(), make = b.newContext.bind(b);
  if (process.env.SITE) b.newContext = async (options) => { const c = await make(options); await c.route("**/more.json", (route) => route.fulfill({ json: [] })); return c; };
  return b;
};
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
// What our server says about a website that someone names. server/site-test.mjs tests the reading itself.
const named = [], TRUST = { who: "nonprofit", place: "Kenya", topics: ["health"] }, SITES = { "majitrust.org": [200, TRUST], "slow.org": [200, TRUST, 600], "vague.org": [200, { who: "", place: "Kenya", topics: [] }], "words": [400], "again.org": [429] };
// Serves out/ the way a static host does: compressed, with 404.html for an address that does not exist.
const server = http.createServer((q, s) => {
  if (q.method === "POST" && q.url === "/count") { let word = ""; q.on("data", (d) => (word += d)).on("end", () => { sent.push(word); s.writeHead(204).end(); }); return; }
  if (q.method === "POST" && q.url === "/read-site") { let typed = ""; q.on("data", (d) => (typed += d)).on("end", () => { named.push(typed); const [status, found, wait = 0] = SITES[typed] ?? [422]; setTimeout(() => { s.writeHead(status, { "content-type": "application/json" }).end(found && JSON.stringify(found)); }, wait); }); return; }
  let file = normalize(join(out, decodeURIComponent(q.url.split(/[?#]/)[0]))), code = 200;
  if (file.endsWith("/")) file += "index.html";
  if (!file.startsWith(out) || !existsSync(file) || !/\.\w+$/.test(file)) { file = join(out, "404.html"); code = 404; }
  const body = zlib.gzipSync(readFileSync(file, "utf8").replace(SLOT, () => counted[q.url] ?? SLOT));
  s.writeHead(code, { "content-type": `text/${/\.m?js$/.test(file) ? "javascript" : "html"}; charset=utf-8`, "content-encoding": "gzip" }); s.end(body);
});
const at = (address) => (process.env.SITE?.replace(/\/$/, "") ?? `http://127.0.0.1:${server.address().port}`) + address;

const gap = listings.find((o) => !o.deadline && /\/feed/.test(o.source)), long = listings.find((o) => o.id === "doctoral-focal-award-chemical-threat-reduction-grant") ?? listings.toSorted((a, b) => b.title.length - a.title.length)[0], old = listings.find((o) => shut(o));
const pages = { home: "/", numbers: "/numbers/", ...(process.env.SITE ? {} : { first: "/?first", "numbers first": "/numbers/?first" }), browse: "/browse/", asking: "/browse/", "asking where": "/browse/", "for you": "/browse/", results: "/browse/?q=education", closest: "/browse/?q=scholarships+for+nigerian+women", none: "/browse/?q=volcano", record: "/opportunity/rhodes-scholarship/", gap: `/opportunity/${gap.id}/`, long: `/opportunity/${long.id}/`, closed: `/opportunity/${old.id}/`, missing: "/opportunity/no-such-listing/", privacy: "/privacy/", claude: "/#claude", chatgpt: "/#chatgpt", gemini: "/#gemini", "claude-code": "/#claude-code", cursor: "/#cursor" };

const YOU = "posivio-you", kenya = { who: "nonprofit", place: "Kenya", topics: ["health", "arts", "media"], want: "money", only: ["women"] };
// Some pages look different once someone has begun, or finished, the five questions.
const prepare = { "for you": (p) => p.addInitScript(([name, you]) => localStorage.setItem(name, you), [YOU, JSON.stringify(kenya)]) };
const act = { "asking where": async (p) => { await p.click('#ask [data-q=""] [data-next]'); await p.click('#ask [value="nonprofit"]'); }, asking: async (p) => { await p.click('#ask [data-q=""] [data-next]'); await p.click('#ask [value="nonprofit"]'); await p.selectOption("#ask select", "Kenya"); await p.click('#ask [data-q="place"] [data-next]'); await p.click('#ask [value="health"]'); } };

// Government grants, as the server sends them. The other checks run without them, so they also show that the page works when the list does not come.
const grant = (title, more) => ({ title, link: `https://www.grants.gov/search-results-detail/${title.length}`, funder: "Agency of Rivers", on: "Grants.gov", amount: "Up to $50,000", until: after(40), type: "grant", text: "grant worldwide health", who: "nonprofit", where: "Worldwide", topics: "health", ...more });
const GRANTS = [grant("Glacier Clinics Fund", { where: "Kenya" }), grant("Glacier Trials (R01)", { who: "researcher|nonprofit", research: true, amount: undefined }), grant("Glacier Health for Ohio", { where: "United States", text: "grant United States US USA America health" }), grant("Glacier grant that closed", { until: after(-1) }), grant("Health partners for Africa", { funder: "EU Erasmus+", on: "EU Funding Portal", amount: "Up to €450,000", where: "European Union|Sub-Saharan Africa", team: "abroad", lead: "European Union", text: "grant Europe EU Africa health" }), ...Array.from({ length: 12 }, (_, i) => grant(`Education round ${"I".repeat(i + 1)}`, { text: "grant worldwide education", topics: "education", who: "researcher" }))];
const withGrants = (p, wait = 0) => p.route("**/more.json", async (route) => { if (wait) await new Promise((ok) => setTimeout(ok, wait)); return route.fulfill({ json: GRANTS }).catch(() => {}); });
if (!process.env.SITE) { pages["for you, with grants"] = "/browse/"; pages["results with grants"] = "/browse/?q=glacier"; prepare["results with grants"] = (p) => withGrants(p); prepare["for you, with grants"] = async (p) => { await withGrants(p); await prepare["for you"](p); }; }

async function grants(b) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await c.newPage(); let asked = 0; p.on("request", (r) => { asked += r.url().endsWith("/more.json"); }); p.on("pageerror", (e) => problems.push(`grants: ${e}`));
  const settles = (what, fn, arg) => p.waitForFunction(fn, arg, { timeout: 3000 }).then(() => expect(true)).catch(() => expect(false, `grants: ${what}`)), titles = (s) => p.locator(`${s}:visible a`).allTextContents();
  await withGrants(p); await p.goto(at("/browse/")); await p.waitForTimeout(200); expect(asked === 0, "grants: the page does not ask for them before they are needed");
  await p.fill("#q", "glacier"); await settles("a search finds them, and not the one that closed", (n) => document.querySelector("#count").textContent === n, fill(copy.countOpen, { n: 3 }));
  expect((await titles("#results li")).join() === "Glacier Clinics Fund,Glacier Health for Ohio,Glacier Trials (R01)", "grants: one for Africa comes first, and money for research last");
  const first = p.locator("#results li:visible").first(); expect((await first.locator("a").getAttribute("href")).startsWith("https://www.grants.gov/") && (await first.textContent()).includes(`Agency of Rivers · Grants.gov`) && (await first.textContent()).includes(fill(copy.days, { n: 40 })), "grants: each says where it was read, and leads there");
  await p.fill("#q", "education"); await settles("they join Posivio's own listings, and one of those comes first", (n) => { const from = [...document.querySelectorAll("#results li")].slice(0, parseInt(document.querySelector("#count").textContent)).map((r) => +!!r.dataset.on); return from.length > n && from.includes(1) && from[0] === 0; }, 12); expect(asked === 1 && (await p.locator("#results li[data-on]").count()) === GRANTS.length - 1, "grants: they are asked for once, and a closed one is dropped");
  await p.evaluate(([name, you]) => localStorage.setItem(name, you), [YOU, JSON.stringify({ ...kenya, only: [] })]); await p.goto(at("/browse/")); await settles("someone it knows sees one that is for them, with its reason", (why) => [...document.querySelectorAll("#you .card")].some((e) => e.textContent.includes("Glacier Clinics Fund") && e.textContent.includes("Agency of Rivers · Grants.gov") && e.querySelector(".why").textContent === why), "For nonprofits in Kenya.");
  while (await p.isVisible("#you-more")) await p.click("#you-more"); const all = await p.locator("#you .card").allTextContents(); expect(all.some((t) => t.includes("Glacier Trials") && t.includes(copy.fitsResearch) && t.includes(copy.noAmount)) && !all.some((t) => /Ohio|closed|Education round/.test(t)), "grants: a research grant says so, and one for another country stays away");
  expect(all.some((t) => t.includes("Health partners for Africa") && t.includes(`EU Erasmus+ · EU Funding Portal`) && t.includes(`For nonprofits in Sub-Saharan Africa. ${copy.fitsJoin}`)), "grants: someone who can only join a team is told so");
  await p.evaluate(([name, you]) => localStorage.setItem(name, you), [YOU, JSON.stringify({ ...kenya, place: "Germany", only: [] })]); await p.goto(at("/browse/")); await settles("someone who can lead a team is told that it takes partners", (why) => [...document.querySelectorAll("#you .card .why")].some((e) => e.textContent === why), `For nonprofits in the European Union. ${copy.fitsTeam.abroad}`);
  await c.close();
  for (const [what, wait, sees] of [["a slow list", 700, true], ["a list that never comes", 60000, false]]) { // nothing may jump, and nobody may be kept waiting
    const c = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await c.newPage(); await withGrants(p, wait); await p.addInitScript(([name, you]) => { localStorage.setItem(name, you); window.moved = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.moved += e.value; }).observe({ type: "layout-shift", buffered: true }); }, [YOU, JSON.stringify(kenya)]);
    await p.goto(at("/browse/")); await p.waitForSelector("#you .card", { timeout: 4000 }).catch(() => {}); await p.waitForTimeout(150); const r = await p.evaluate(() => ({ cards: document.querySelectorAll("#you .card").length, grant: /Glacier Clinics/.test(document.querySelector("#you").textContent), moved: window.moved }));
    expect(r.cards === 3 && r.grant === sees && r.moved < 0.05, `grants: ${what}: ${JSON.stringify(r)}`); await c.close();
  }
}

// A CV or a website, which suggests the first answers. The people are made up.
const CV = "Amina Yusuf\nNurse\nAccra, Ghana\n+233 24 000 0000\n\nWork Experience\nClinic nurse, 2020 - present. Cares for patients with malaria.\n\nEducation\nBSc Nursing\n", DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const zip = (files) => { // enough of a zip for a Word file
  const parts = [], list = []; let at = 0;
  for (const [name, text] of files) { const n = Buffer.from(name), data = zlib.deflateRawSync(text), h = Buffer.alloc(30), c = Buffer.alloc(46); h.writeUInt32LE(0x04034b50); h.writeUInt16LE(8, 8); h.writeUInt32LE(data.length, 18); h.writeUInt16LE(n.length, 26); c.writeUInt32LE(0x02014b50); c.writeUInt16LE(8, 10); c.writeUInt32LE(data.length, 20); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42); parts.push(h, n, data); list.push(c, n); at += 30 + n.length + data.length; }
  const all = Buffer.concat(list), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(all.length, 12); end.writeUInt32LE(at, 16); return Buffer.concat([...parts, all, end]);
};
const word = (body, header = "") => zip([["word/document.xml", body.split("\n").map((l) => `<w:p><w:r><w:t>${l.slice(0, 3)}</w:t></w:r><w:r><w:t xml:space="preserve">${l.slice(3)}</w:t></w:r></w:p>`).join("")], ["word/header1.xml", `<w:p><w:t>${header}</w:t></w:p>`]]);
const text = (words) => ({ name: "cv.txt", mimeType: "text/plain", buffer: Buffer.from(words) });
Object.assign(pages, { "use a CV": "/browse/", "is this you": "/browse/", "cannot read": "/browse/" });
const use = async (p) => { await p.click("#ask [data-use]"); }, feedCv = (p, file) => p.setInputFiles("#ask input[type=file]", file);
Object.assign(act, { "use a CV": use, "is this you": async (p) => { await use(p); await feedCv(p, text(CV)); await p.waitForSelector("#found:visible"); }, "cannot read": async (p) => { await use(p); await feedCv(p, { name: "cv.rtf", mimeType: "text/rtf", buffer: Buffer.from("{}") }); await p.waitForFunction((t) => document.querySelector("#ask [role=status]").textContent === t, copy.cvFailed); } });

async function suggesting(b) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await c.newPage(), asked = []; p.on("request", (r) => asked.push(r)); p.on("pageerror", (e) => problems.push(`suggesting: ${e}`));
  if (process.env.SITE) await c.route("**/read-site", async (route) => { const typed = route.request().postData(); named.push(typed); const [status, found, wait = 0] = SITES[typed] ?? [422]; await new Promise((ok) => setTimeout(ok, wait)); return route.fulfill({ status, json: found }); });
  const is = (what, fn, arg) => p.waitForFunction(fn, arg, { timeout: 8000 }).then(() => expect(true)).catch(() => expect(false, `suggesting: ${what}`)), says = (what, t) => is(what, (t) => document.querySelector("#ask [role=status]").checkVisibility() && document.querySelector("#ask [role=status]").textContent === t, t);
  const found = (what, t) => is(what, (t) => document.querySelector("#found").checkVisibility() && document.querySelector("#found").textContent === t && document.activeElement.id === "q-found", t), open = (what, name) => is(what, (name) => { const q = [...document.querySelectorAll("#ask .q")].filter((e) => e.checkVisibility()); return q.length === 1 && q[0].dataset.q === name; }, name);
  const start = async () => { await p.goto(at("/browse/")); await p.evaluate(() => localStorage.clear()); await p.reload(); await use(p); await open("the CV screen is alone", "cv"); }, kept = () => p.evaluate((name) => localStorage.getItem(name), YOU), nurse = "Just me, in Ghana. For: Health.";

  const maker = await b.newPage(); await maker.setContent(`<pre>${CV}</pre>`); const pdf = await maker.pdf(); await maker.setContent(`<div style="width: 300px; height: 300px; background: green"></div>`); const scan = await maker.pdf(); await maker.close();
  for (const [kind, file] of [["text", text(CV)], ["Word", { name: "cv.docx", mimeType: DOCX, buffer: word(CV) }], ["Word, with its name in the header", { name: "cv.docx", mimeType: DOCX, buffer: word(CV.split("\n").slice(4).join("\n"), "Amina Yusuf, Accra, Ghana") }], ["PDF", { name: "CV.PDF", mimeType: "application/pdf", buffer: pdf }]]) {
    await start(); asked.length = 0; await feedCv(p, file); await found(`a ${kind} file suggests the answers`, nurse);
    expect(asked.every((r) => r.method() === "GET" && /\/(?:read\/(?:cv|guess)\.js|read\/pdf(?:\.worker)?\.mjs|more\.json)$/.test(r.url())) && asked.some((r) => r.url().endsWith("pdf.mjs")) === (kind === "PDF"), `suggesting: a ${kind} file goes nowhere, and only a PDF needs its reader: ${asked.map((r) => r.method() + r.url())}`);
    expect((await kept()) === null, "suggesting: nothing is kept before someone says yes");
  }
  await p.click("[data-right]"); await open("only what is still unknown is asked", "want"); await p.click('#ask [value="money"]'); await open("then who it is for", "only"); await p.click('#ask [data-q="only"] [data-next]'); await is("then the listings that fit", () => document.querySelectorAll("#you:not(.wait) .card").length === 3);
  expect((await kept()) === JSON.stringify({ who: "person", place: "Ghana", topics: ["health"], want: "money", only: [] }), `suggesting: the answers are kept, and nothing else of the CV: ${await kept()} ${await p.evaluate(() => Object.keys(localStorage))}`);
  await p.click("#change"); await open("changing the answers asks from the start", "who"); await p.click('#ask [data-q="who"] [data-next]'); await open("and asks each one", "place");

  await start(); await feedCv(p, text(CV)); await found("again", nurse); await p.click("[data-wrong]"); await open("a wrong guess can be changed", "who"); await is("and the suggestion is already chosen", () => document.querySelector('#ask [value="person"]').ariaPressed === "true"); await p.click('#ask [value="student"]'); await is("with each answer filled in", () => document.querySelector("#ask select").checkVisibility() && document.querySelector("#ask select").value === "Ghana");
  await start(); await feedCv(p, text("Amina Yusuf\nWork experience\nClinic nurse. Cares for patients with malaria.\nEducation\nBSc Nursing")); await found("a place that is not clear is left out", "Just me. For: Health."); await p.click("[data-right]"); await open("and asked", "place");

  await start(); const broken = pdf.subarray(0, 900);
  for (const [what, file, t] of [["another kind of file", { name: "cv.rtf", mimeType: "text/rtf", buffer: Buffer.from("{\\rtf1}") }, copy.cvFailed], ["a broken PDF", { name: "cv.pdf", mimeType: "application/pdf", buffer: broken }, copy.cvFailed], ["a broken Word file", { name: "cv.docx", mimeType: DOCX, buffer: word(CV).subarray(0, 200) }, copy.cvFailed], ["a scan with no words", { name: "cv.pdf", mimeType: "application/pdf", buffer: scan }, copy.tooLittle], ["an empty file", text(""), copy.tooLittle], ["a file that says too little", text("Hello"), copy.tooLittle]]) { await feedCv(p, file); await says(`${what} gets a plain answer`, t); await open(`${what} leaves the screen as it is`, "cv"); }
  await feedCv(p, text(CV)); await found("and a good file still works after those", nurse);

  await start(); named.length = 0;
  for (const [typed, t] of [["words", copy.siteOdd], ["again.org", copy.siteBusy], ["gone.org", copy.siteFailed], ["vague.org", copy.tooLittle]]) { await p.fill("#site", typed); await p.keyboard.press("Enter"); await says(`"${typed}" gets a plain answer`, t); }
  await p.fill("#site", "  "); await p.click("#ask .site button"); await is("no address asks for one", () => document.activeElement.id === "site"); await p.fill("#site", " majitrust.org "); await p.click("#ask .site button"); await found("a website suggests the answers", "My nonprofit, in Kenya. For: Health."); expect(named.join() === "words,again.org,gone.org,vague.org,majitrust.org", `suggesting: the server gets the address and nothing else: ${named}`);
  await start(); await p.fill("#site", "slow.org"); await p.keyboard.press("Enter"); await says("a slow site says that it is being read", copy.reading); await p.click("#ask .close"); await p.waitForTimeout(900); await open("an answer that comes after someone has left changes nothing", ""); expect((await kept()) === null && (await p.evaluate(() => document.querySelectorAll("#ask [aria-pressed=true]").length)) === 0, "suggesting: and fills nothing in");
  await p.click("#ask [data-use]"); await says("the screen is fresh when it opens again", "").catch(() => {}); await p.fill("#site", "slow.org"); await p.keyboard.press("Enter"); await feedCv(p, text(CV)); await found("the last one given wins", nurse); await p.waitForTimeout(800); await found("and stays", nurse);
  await start(); await p.fill("#site", "slow.org"); await p.keyboard.press("Enter"); await feedCv(p, text("Hello")); await p.waitForTimeout(900); await says("even when the last one says too little", copy.tooLittle); await open("the first does not come back", "cv");
  await c.setOffline(true); await start().catch(() => {}); await c.setOffline(false); await start(); await c.route("**/read/**", (route) => route.abort()); await feedCv(p, text(CV)); await says("when the reader cannot load, it says so", copy.cvFailed); await c.close();
}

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
    if (says(copy.unchecked) === !!(o.official_check || o.review || o.added_by === "assistant") || says(copy.checkedByAssistant.split("{")[0]) !== (o.added_by === "assistant")) problems.push(`${o.id}: wrong about whether it was checked`);
    const waits = o.status === "upcoming", month = o.opens?.length === 7;
    if (says(copy.upcoming) !== (month || (waits && !o.opens && !!o.deadline)) || says(`>${copy.notOpen}<`) !== (waits && !o.opens && !o.deadline) || says(`>${copy.opening}<`) !== !!o.opens) problems.push(`${o.id}: wrong about whether it has opened`);
    if (says(copy.publicListing) !== feed || says(copy.openListing) !== feed || says(copy.openOfficial) === feed) problems.push(`${o.id}: wrong about where its link goes`);
  }
  return all.length;
}

// One page, at one size, in one theme.
async function view(b, { scheme, width, name, big }) {
  const c = await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme }), p = await c.newPage(), id = `${name} ${width} ${scheme}${big ? " double text" : ""}`; views++;
  p.on("pageerror", (e) => problems.push(`${id}: ${e}`)); p.on("console", (m) => m.type() === "error" && !/favicon|404/.test(m.location().url + m.text()) && problems.push(`${id}: ${m.text()}`));
  await prepare[name]?.(p); await p.goto(at(pages[name])); await act[name]?.(p);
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
    for (const e of document.querySelectorAll("a, button, input, select")) if (vis(e) && e.getBoundingClientRect().height < 23.9 && !(e.tagName === "A" && e.parentElement.matches("p, li, .row div, .footer, .head"))) bad.push(`target too small: ${e.textContent.trim().slice(0, 30)}`);
    if (getComputedStyle(document.body).backgroundColor !== (dark ? "rgb(15, 20, 18)" : "rgb(255, 255, 255)")) bad.push("wrong theme");
    const w = document.querySelector("dialog[open]"), filled = [...(w ?? document).querySelectorAll(".filled")].filter(vis).length;
    if (filled > 1 || (w && filled !== 1)) bad.push(`${filled} filled buttons`);
    if (w) { const r = w.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight || w.scrollWidth > w.clientWidth) bad.push("the window does not fit"); }
    return [...new Set(bad)];
  }, scheme === "dark")) problems.push(`${id}: ${x}`);
  if (!big && !windowed && scheme === "light" && (width === 1280 || width === 390)) { // every control can be reached and shows the ring
    await p.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute("tabindex"); scrollTo(0, 0); });
    const n = await p.evaluate(() => [...document.querySelectorAll('a[href], button, input, select, summary, [tabindex="0"]')].filter((e) => e.checkVisibility({ visibilityProperty: true })).length);
    for (let i = 0; i < n; i++) {
      await p.keyboard.press("Tab"); stops++;
      const f = await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), s = getComputedStyle(e, e.closest(".card") ? "::after" : null); return { n: e.textContent.trim().slice(0, 30) || e.type, ok: s.outlineStyle === "solid" && parseFloat(s.outlineWidth) === 3 && r.width > 1 && r.bottom > 0 && r.top < innerHeight }; });
      if (!f.ok) problems.push(`${id}: no visible ring on ${f.n}`);
    }
  }
  await c.close();
  if (pictures && !big && (width === 1280 || width === 390)) { const d = await b.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, deviceScaleFactor: 2 }), q = await d.newPage(); await prepare[name]?.(q); await q.goto(at(pages[name])); await act[name]?.(q); await q.screenshot({ path: join(pictures, `${name}-${width}-${scheme}.png`), fullPage: true }); await d.close(); }
}

// A visitor: each line is one thing they do and what must be true after it.
async function visit(width) {
  const b = await launch(); // its own browser, because pages in one browser share a clipboard
  const c = await b.newContext({ viewport: { width, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] }), p = await c.newPage(), away = [];
  await c.route((url) => !["127.0.0.1", new URL(at("/")).hostname].includes(url.hostname), (route) => { away.push(route.request().url()); return route.abort(); }); // nothing here reaches an assistant
  p.on("pageerror", (e) => problems.push(`visitor ${width}: ${e}`));
  await p.addInitScript(() => { window.see = (s) => [...document.querySelectorAll(s)].filter((e) => e.checkVisibility()).length; window.said = () => document.querySelector("#count").textContent; });
  const is = async (what, fn, arg) => { let ok = false, why = ""; for (let i = 0; i < 6 && !ok; i++) { if (i) await p.waitForTimeout(80); try { ok = await p.evaluate(fn, arg); } catch (e) { why = ` (${e.message.split("\n")[0]})`; } } expect(ok, `visitor ${width}: ${what}${why}`); };
  const find = async (t) => { await p.fill("#q", t); await p.keyboard.press("Enter"); }, rows = "#results li", count = (n) => (n === 1 ? copy.countOne : fill(copy.countOpen, { n })), few = (n) => (n === 1 ? copy.countFewOne : fill(copy.countFew, { n }));
  // Search. Results appear while someone types, so typing is all these do.
  const matching = (t) => ours(t).found.length, start = () => see(".card") === 3 && see("#results li") === 0 && said() === "" && see("#more") === 0;
  await p.goto(at("/browse/")); await is("arrival shows a search and three new listings, and no list", start); await is("the cards are open, from three funders, and matched their official page", (good) => { const c = [...document.querySelectorAll(".card")].filter((e) => e.checkVisibility()); return c.every((e) => good.includes(e.querySelector("a").textContent)) && new Set(c.map((e) => e.querySelector("p").textContent)).size === 3; }, listings.filter((o) => o.official_check && !shut(o)).map((o) => o.title));
  if (width > 1000) await is("the search is ready to type in", () => document.activeElement.id === "q");
  await p.click("#q"); await p.keyboard.type("e"); await p.waitForTimeout(200); await is("one letter changes nothing", start);
  await p.keyboard.type("ducation", { delay: 15 }); await is("typing shows every match and counts it", ([n, rows]) => said() === n && location.search === "?q=education" && see(".card") === 0 && see(rows) === 10 && document.activeElement.id === "q", [count(matching("education")), rows]);
  await p.goBack(); await is("Back returns to the start", start); await p.goForward(); await is("and Forward to the search", (n) => said() === n, count(matching("education")));
  await p.click("#clear"); await is("the clear button empties it and is ready to type in", () => document.activeElement.id === "q" && see("#clear") === 0 && location.search === ""); await is("and shows the cards again", start);
  for (const [t, types] of [["fellowships", ["fellowship"]], ["grants", ["grant", "other"]], ["Seminars", ["seminar"]], ["internships", ["internship"]], ["events", ["event"]]]) { await find(t); await is(`"${t}" finds every open one`, ([rows, types, n]) => [...document.querySelectorAll(rows)].slice(0, parseInt(said())).filter((r) => types.includes(r.dataset.type)).length === n && see(rows) > 0 && types.includes(document.querySelector(rows).dataset.type), [rows, types, listings.filter((o) => types.includes(o.type) && !shut(o)).length]); }
  // The same words find the same listings here and in an assistant.
  for (const t of ["grants in health", "gender based violence", "climate grants for NGOs in Kenya", "scholarships for Nigerians", "internships in health", "UK", "Côte d’Ivoire", "women-led groups", "core funding"]) { const { found, sure, near } = ours(t); expect(sure && found.length > 0, `"${t}" should find something`); await find(t); await is(`"${t}" finds what the connector finds`, ([n, rows, titles]) => said() === n && JSON.stringify([...document.querySelectorAll(rows)].slice(0, titles.length).map((r) => r.querySelector("a").textContent).toSorted()) === JSON.stringify(titles), [near ? few(found.length - near) : count(found.length), rows, found.map((o) => o.title).toSorted()]); }
  for (const [t, country] of [["UK", "United Kingdom"], ["USA", "United States"], ["Nigerian", "Nigeria"]]) { await find(t); await is(`"${t}" finds every listing for ${country}`, ([rows, titles]) => { const r = [...document.querySelectorAll(rows)].slice(0, parseInt(said())).map((x) => x.querySelector("a").textContent); return titles.length > 0 && titles.every((x) => r.includes(x)); }, [rows, listings.filter((o) => o.country === country && !shut(o)).map((o) => o.title)]); }
  await find("grants for education in the UK"); const small = await p.textContent("#count"); await find("grants education UK"); await is("small words do not narrow a search", (was) => said() === was, small);
  await find("grants for tfgbv"); await is("a subject that few listings name shows the closest too, and says so", ([rows, text]) => said() === text && see(rows) > 2 && [...document.querySelectorAll(rows)].slice(0, 3).every((r) => /violence|women|digital security/i.test(r.dataset.text)), [rows, few(ours("grants for tfgbv").found.length - ours("grants for tfgbv").near)]);
  await find("grants"); await p.click("#more"); await is("more adds 10 and focuses the first of them", (rows) => see(rows) === 20 && [...document.querySelectorAll(rows)].indexOf(document.activeElement.closest("li")) === 10, rows);
  await p.click(`${rows} >> nth=2 >> a`); await p.waitForURL(/opportunity/); await p.goBack(); await is("Back from a listing returns to the same search", (rows) => document.querySelector("#q").value === "grants" && see(rows) >= 10, rows);
  const none = "volcano"; await find(none); await is("no match names the search and says what to try", ([rows, text]) => said() === text && see(rows) === 0 && see("#more") === 0 && see(".card") === 0, [rows, fill(copy.countNothing, { term: none })]);
  await find("women volcano"); await is("a search that nothing fully matches offers the closest and says so", ([rows, text]) => said() === text && see(rows) > 0 && /\bwomen/.test(document.querySelector(rows).dataset.text), [rows, fill(copy.countClosest, { term: "women volcano" })]);
  await find('<img src=x onerror="window.hit=1">'); await is("typed text is shown as text", () => !window.hit && !document.querySelector("#count img") && /<img/.test(said()));
  await find(old.title); await is("a search that only a closed listing matches shows it and says so", ([rows, text]) => said() === text && see(rows) > 0 && [...document.querySelectorAll(rows)].filter((r) => r.checkVisibility()).every((r) => /Closed/.test(r.textContent)), [rows, fill(copy.countNone, { term: old.title })]);
  await find("  "); await is("an empty search returns to the start", start);

  // Five questions, then the listings that fit.
  const stored = () => p.evaluate((name) => JSON.parse(localStorage.getItem(name)), YOU), q = (name) => `#ask [data-q="${name}"]`, press = (name, value) => p.click(`${q(name)} [value="${value}"]`), next = (name) => p.click(`${q(name)} [data-next]`);
  const asks = (name) => is(`the question "${copy[name]}" is alone, and is where the reader is`, (name) => { const open = [...document.querySelectorAll("#ask .q")].filter((e) => e.checkVisibility()); return open.length === 1 && open[0].dataset.q === name && document.activeElement === open[0].querySelector("h2") && see(".card") === 0 && see("#ask .close") === 1; }, name);
  await is("the questions wait below the search", () => see('#ask [data-q=""]') === 1 && see("#ask .q") === 1 && see("#you") === 0 && see("#ask .close") === 0);
  await next(""); await asks("who"); await is("a question with one answer has no Next", () => see('#ask [data-q="who"] [data-next]') === 0);
  await press("who", "nonprofit"); await asks("place"); await p.click(`${q("place")} [data-back]`); await asks("who"); await is("Back keeps the answer, and offers Next", () => document.querySelector('#ask [value="nonprofit"]').ariaPressed === "true" && see('#ask [data-q="who"] [data-next]') === 1);
  await p.click("#ask .close"); await is("leaving forgets what was not finished", (name) => see('#ask [data-q=""]') === 1 && see(".card") === 3 && localStorage.getItem(name) === null && !document.querySelector("#ask [aria-pressed=true]"), YOU);
  await next(""); await press("who", "nonprofit"); await p.selectOption("#ask select", "Kenya"); await next("place"); await asks("topics");
  await press("topics", "food"); await press("topics", "health"); await press("topics", "arts|media"); await press("topics", "food"); await is("a question can have many answers, and each can be taken back", () => [...document.querySelectorAll('#ask [data-q="topics"] [aria-pressed=true]')].map((b) => b.value).join() === "health,arts|media");
  await next("topics"); await asks("want"); await press("want", "money"); await asks("only"); await is("an organisation is asked who leads it", (words) => [...document.querySelectorAll('#ask [data-q="only"] .chip')].map((b) => b.textContent).join() === words, copy.onlyAnswers.map((a) => a[2]).join());
  await press("only", "women"); await next("only");
  const fits = async (what) => { await is(`${what}: three cards, each with a reason, all open to nonprofits in Kenya`, () => { const cards = [...document.querySelectorAll("#you .card")].filter((e) => e.checkVisibility()), here = ["Kenya", "Africa", "Commonwealth", "Worldwide"]; return cards.length === 3 && see(".card") === 3 && see("#ask") === 0 && cards.every((c) => { const row = document.querySelector(`#results a[href="${c.querySelector("a").getAttribute("href")}"]`).closest("li").dataset; return !row.closed && c.querySelector(".why").textContent.length > 5 && (!row.who || row.who.split("|").includes("nonprofit")) && (!row.where || row.where.split("|").some((w) => here.includes(w))); }); }); };
  await fits("the listings that fit"); await is("the reader is taken to them", () => document.activeElement.id === "for-you"); expect(JSON.stringify(await stored()) === JSON.stringify(kenya), `visitor ${width}: the browser keeps the answers: ${JSON.stringify(await stored())}`);
  await is("no card names a rule its listing does not have", (words) => [...document.querySelectorAll("#you .card")].every((c) => { const row = document.querySelector(`#results a[href="${c.querySelector("a").getAttribute("href")}"]`).closest("li").dataset, why = c.querySelector(".why").textContent; return why.includes(words[0]) === !!row.only?.includes("women") && why.includes(words[1]) === !!row.research && (row.where !== "Kenya" || why.includes("Kenya")) && (row.where || !/ in |anywhere/.test(why)); }), [copy.forWomen.nonprofit, copy.fitsResearch]);
  const seen = await p.locator("#you .card").allTextContents(); await p.reload(); await fits("after a reload"); expect((await p.locator("#you .card").allTextContents()).join() === seen.join(), `visitor ${width}: a reload shows the same listings`);
  if (await p.isVisible("#you-more")) { await p.click("#you-more"); await is("more adds listings and focuses the first of them", () => { const cards = [...document.querySelectorAll("#you .card")]; return cards.length > 3 && cards.length <= 9 && cards[3].contains(document.activeElement); }); }
  while (await p.isVisible("#you-more")) await p.click("#you-more"); await is("a grant that is mostly for research says so", (text) => [...document.querySelectorAll("#you .card")].some((c) => c.textContent.includes(text)), copy.fitsResearch);
  await p.click("#beyond button"); await is("the request to search the web is copied, with the answers in it", async (want) => (await navigator.clipboard.readText()) === want[0] && document.querySelector("#beyond [role=status]").textContent === want[1] && see("#beyond pre") === 0, [`${copy.request}\n\nAbout me: My nonprofit, in Kenya. For: Health, Arts and media. Looking for: Money. Women lead it.`, copy.beyondCopied]);
  await p.evaluate(() => { window.real = navigator.clipboard.writeText; navigator.clipboard.writeText = () => Promise.reject(new Error("no")); }); await p.click("#beyond button"); await is("when it cannot copy, it shows the request and selects it", ([request, failed]) => see("#beyond pre") === 1 && getSelection().toString().trim().startsWith(request.slice(0, 40)) && document.querySelector("#beyond [role=status]").textContent === failed, [copy.request, copy.copyFailed]); await p.evaluate(() => { navigator.clipboard.writeText = window.real; });
  await find("education"); await is("a search hides them", () => see(".card") === 0 && see("#ask") === 0); await p.click("#clear"); await is("and clearing it brings them back", () => see("#you") === 1 && see("#ask") === 0);
  await p.click("#change"); await asks("who"); await press("who", "business"); await p.click("#ask .close"); await is("leaving keeps the finished answers", () => document.activeElement.id === "change" && see("#you .card") === 3); expect((await p.locator("#you .card").allTextContents()).join() === seen.join(), `visitor ${width}: and shows the same listings again`); expect((await stored()).who === "nonprofit", `visitor ${width}: the finished answers stay`);
  await p.click("#change"); await press("who", "person"); await p.selectOption("#ask select", ""); await next("place"); await press("topics", "health"); await press("topics", "arts|media"); await next("topics"); await press("want", "any"); await is("a person is asked about themselves", (words) => [...document.querySelectorAll('#ask [data-q="only"] .chip')].map((b) => b.textContent).join() === words, copy.onlyAnswers.map((a) => a[1]).join()); await next("only");
  await is("nearly empty answers leave little out", () => see("#you .card") === 3 && see("#you-more") === 1 && see("#you-close") === 0);
  while (await p.isVisible("#you-more")) await p.click("#you-more"); await is("a card says it is for women when its listing says so, and only then", (women) => { const cards = [...document.querySelectorAll("#you .card")].map((c) => [c.querySelector(".why").textContent.startsWith(`For ${women}`), !!document.querySelector(`#results a[href="${c.querySelector("a").getAttribute("href")}"]`).closest("li").dataset.only?.includes("women")]); return cards.some((c) => c[1]) && cards.every(([says, is]) => says === is); }, copy.forWomen.person);
  await p.click("#forget"); await is("Forget me removes the answers and starts again", (name) => localStorage.getItem(name) === null && see('#ask [data-q=""]') === 1 && see(".card") === 3 && see("#you") === 0 && !document.querySelector("#ask [aria-pressed=true]") && document.querySelector("#ask select").value === "", YOU);
  for (const [what, value, known] of [["damaged answers are ignored", "{who", false], ["answers from another version do no harm", '{"who":"king","place":"Atlantis","topics":7,"only":null}', true]]) { await p.evaluate(([name, v]) => localStorage.setItem(name, v), [YOU, value]); await p.reload(); await is(what, (known) => see(".card") === 3 && see("#you") === +known && see("#ask") === +!known, known); }
  await p.evaluate(([name, v]) => localStorage.setItem(name, v), [YOU, JSON.stringify({ ...kenya, place: "Vatican City", topics: ["food"], want: "training" })]); await p.reload(); await is("when little fits, the page says the cards only come close", () => see("#you .card") === 3 && see("#you-close") === 1);
  await p.evaluate((name) => localStorage.removeItem(name), YOU); await p.goto(at("/browse/")); await is("the start is as it was", start);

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
  await p.bringToFront(); await p.goto(at("/browse/"));
  const finish = async () => { await p.click('#ask [data-q=""] [data-next]'); await p.click('#ask [value="student"]'); await p.selectOption("#ask select", "Ghana"); await p.click('#ask [data-q="place"] [data-next]'); await p.click('#ask [value="health"]'); await p.click('#ask [data-q="topics"] [data-next]'); await p.click('#ask [value="study"]'); await p.click('#ask [value="women"]'); };
  await adds("using a CV", ["read-cv"], async () => { await use(p); await feedCv(p, text(CV)); await p.waitForSelector("#found:visible"); }); await adds("using it again", [], async () => { await p.click("#ask .close"); await use(p); await feedCv(p, text(CV)); await p.waitForSelector("#found:visible"); }); await p.click("#ask .close");
  await adds("answering the questions", [], finish); await adds("finishing them", ["matched"], () => p.click('#ask [data-q="only"] [data-next]')); await adds("finishing them again", [], async () => { await p.click("#forget"); await finish(); await p.click('#ask [data-q="only"] [data-next]'); });
  await adds("copying the request", [], () => p.click("#beyond button"));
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
  await adds("a browser that keeps nothing", ["copy"], async () => { await p.goto(at("/")); await p.click(".hero [data-copy]"); });
  await p.goto(at("/browse/")); await act.asking(p); for (const press of ['[data-q="topics"] [data-next]', '[value="money"]', '[data-q="only"] [data-next]']) await p.click(`#ask ${press}`); expect((await p.locator("#you .card:visible").count()) === 3, "a browser that keeps nothing still shows what fits"); await c.close();
}

// The first screen of the homepage, at the size a phone's browser leaves for a page.
async function firstScreen(b) {
  { const c = await b.newContext({ reducedMotion: "reduce" }), p = await c.newPage(); await p.goto(at("/")); await p.locator(".pet").scrollIntoViewIfNeeded(); await p.click(".pet"); await p.click(".chip >> nth=1");
    const r = await p.evaluate(() => ({ moving: document.getAnimations().length, pet: document.querySelector(".pet").className, coin: getComputedStyle(document.querySelector(".coin")).transform, said: document.querySelector(".talk.on .said").lastChild.textContent })); expect(r.moving === 0 && r.pet === "pet" && r.coin === "none" && r.said === copy.questions[1].ask, `for someone who asks for less motion nothing moves, and all of it works: ${JSON.stringify(r)}`);
    await p.goto(at("/browse/")); await act.asking(p); expect(await p.evaluate(() => document.getAnimations().length === 0 && document.querySelector("#ask .pet").className === "pet"), "for someone who asks for less motion the questions do not move"); await c.close(); }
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
    await p.evaluate(([name, you]) => localStorage.setItem(name, you), [YOU, JSON.stringify({ ...kenya, place: "England", topics: [], want: "any" })]); await p.reload(); while (await p.isVisible("#you-more")) await p.click("#you-more"); const fits = await p.evaluate(() => [...document.querySelectorAll("#you .card a")].map((a) => document.querySelector(`#results a[href="${a.getAttribute("href")}"]`).closest("li").dataset.until ?? "9999")); expect(fits.length >= 3 && fits.every((d) => d >= day), `in ${days} days the listings that fit are still open: ${fits}`); await p.evaluate((name) => localStorage.removeItem(name), YOU);
    const grants = listings.filter((o) => !shut(o, day) && o.type === "seminar").length; await go(day, "/browse/?q=seminar"); expect((await p.evaluate(() => [...document.querySelectorAll("#results li")].filter((r) => r.dataset.type === "seminar" && !r.dataset.closed && !r.hidden).length)) === Math.min(grants, 10), `in ${days} days a search leaves out what has closed`);
  }
  await c.close();
}

// Each listing with an opening date opens by itself, in its row and on its page. One listing of each kind sets the days: the one before it opens, that day and the next. Every row is read on each of them.
const dayOf = (day) => (day.length > 7 ? day : `${day}-01`), opening = listings.filter((o) => o.opens && !shut(o));
const kinds = [...new Map(opening.map((o) => [`${o.opens.length} ${!!o.deadline}`, o])).values()], turns = [...new Set(kinds.flatMap((o) => [-1, 0, 1].map((n) => new Date(Date.parse(dayOf(o.opens)) + n * 864e5).toISOString().slice(0, 10))))];
async function opens(b, day) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await c.newPage(); await p.clock.setFixedTime(new Date(`${day}T12:00:00`)); await p.goto(at("/browse/"));
  const name = (d) => new Date(dayOf(d)).toLocaleDateString("en-GB", { day: d.length > 7 ? "numeric" : undefined, month: "short", year: "numeric", timeZone: "UTC" }).replace("Sept", "Sep");
  const rows = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll("#results li")].map((r) => [r.querySelector("a").getAttribute("href").split("/")[2], [...r.querySelectorAll(":scope > p")].filter((e) => !e.hidden).at(-1).textContent])));
  for (const o of opening) {
    const row = rows[o.id], ends = o.deadline && name(o.deadline), month = o.opens.length === 7, ahead = day < dayOf(o.opens);
    expect(ahead ? row === `Opens ${name(o.opens)}${ends ? `Closes ${ends}` : ""}` : shut(o, day) ? row.includes(copy.closed) : ends ? row.startsWith(ends) && !/Opens/.test(row) : row === (month ? copy.maybeOpen : copy.noDeadline), `${o.id} on ${day}: its row says "${row}"`);
    if (!kinds.includes(o) || Math.abs(Date.parse(day) - Date.parse(dayOf(o.opens))) > 864e5) continue;
    await p.goto(at(`/opportunity/${o.id}/`)); const page = await p.evaluate((t) => ({ facts: [...document.querySelectorAll("dl > div")].filter((e) => e.checkVisibility()).map((e) => e.innerText.replace(/\s+/g, " ")).join(" | "), maybe: [...document.querySelectorAll("main span")].some((e) => e.checkVisibility() && e.textContent.trim() === t) }), copy.upcoming);
    expect(page.facts.includes(`Opens ${name(o.opens)}`) === ahead && page.maybe === (month && !ahead), `${o.id} on ${day}: its page says "${page.facts}"`);
  }
  await c.close();
}

async function withoutScripts(b) {
  const c = await b.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false }), p = await c.newPage(), shows = (s) => p.locator(s).first().isVisible();
  await p.goto(at("/browse/")); expect((await p.locator("#results li").count()) === listings.length && (await p.locator("#results li").last().isVisible()) && !(await shows(".search")) && !(await shows("#count")) && !(await shows("[data-day]")) && !(await shows("#ask")), "without scripts every listing is there, with no search, no questions and no day counts");
  await p.goto(at("/")); expect((await shows(".said")) && (await shows(".finds a")) && !(await shows(".chip")) && (await shows(".pet .smile")), "without scripts one example is there, with nothing to press");
  expect((await shows(".hero code")) && !(await shows("[data-copy]")) && !(await shows("dialog")) && (await p.getAttribute('[data-window="chatgpt"]', "href")) === "https://chatgpt.com/plugins", "without scripts the link can be selected and a logo leads to its assistant");
  await c.close();
}

// What Browse costs to open.
async function weigh(b) {
  for (const [who, you] of [["someone new", null], ["someone it knows", kenya]]) { // nothing may jump while the page appears
    const c = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await c.newPage(); await p.addInitScript(([name, you]) => { if (you) localStorage.setItem(name, you); window.moved = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.moved += e.value; }).observe({ type: "layout-shift", buffered: true }); }, [YOU, you && JSON.stringify(you)]);
    const slow = await c.newCDPSession(p); await slow.send("Emulation.setCPUThrottlingRate", { rate: 4 }); await p.goto(at("/browse/"), { waitUntil: "networkidle" }); const moved = await p.evaluate(() => window.moved); expect(moved < 0.05, `the search page jumps by ${moved.toFixed(3)} as it opens for ${who}`); await c.close();
  }
  const c = await b.newContext(), p = await c.newPage(), asked = []; p.on("request", (r) => !/favicon/.test(r.url()) && asked.push(r.url()));
  const page = await p.goto(at("/browse/"), { waitUntil: "networkidle" }), bytes = (await page.request().sizes()).responseBodySize;
  expect(asked.length === 1 && bytes < BUDGET, `Browse must be one request under ${BUDGET / 1000} KB: ${asked.length} requests, ${bytes} bytes`); await c.close();
  return `Browse: ${asked.length} request, ${(bytes / 1000).toFixed(0)} KB of ${BUDGET / 1000}`;
}

(async () => {
  ({ copy, fill } = await import("./lib/copy.mjs")); await numbers(); { const { searchOpportunities } = await import("../server/build/search.js"); ours = (query) => searchOpportunities(listings, { query }); }
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const count = files(), b = await launch(), weight = await weigh(b);
  const names = Object.keys(pages), jobs = ["light", "dark"].flatMap((scheme) => [1280, 900, 720, 390, 320].flatMap((width) => names.map((name) => ({ scheme, width, name }))));
  jobs.push(...names.flatMap((name) => [1280, 640].map((width) => ({ scheme: "light", width, name, big: true })))); // the reader has doubled their text size
  const work = [...(process.env.SITE ? [] : [() => grants(b)]), () => suggesting(b), () => visit(1280), () => visit(390), () => later(b), ...turns.map((day) => () => opens(b, day)), () => counting(b), () => firstScreen(b), () => withoutScripts(b), ...jobs.map((j) => () => view(b, j))];
  await Promise.all(Array.from({ length: Math.max(2, os.cpus().length) }, async () => { for (let job; (job = work.shift()); ) await job().catch((e) => problems.push(`stopped: ${e.message.split("\n").slice(0, 3).join(" ")}`)); }));
  await b.close(); server.close();
  console.log(`${count} files, ${views} views, ${stops} tab stops, ${steps} actions. ${weight}`);
  const groups = new Map(); // one line per fault, however many views show it
  for (const x of new Set(problems)) { const what = x.slice(x.indexOf(": ") + 2).replace(/\d+(\.\d+)?/g, "N"); groups.set(what, [...(groups.get(what) ?? []), x]); }
  for (const [, xs] of groups) console.log(`PROBLEM ${xs[0]}${xs.length > 1 ? ` (and ${xs.length - 1} more)` : ""}`);
  console.log(`${groups.size} problems`); process.exit(groups.size ? 1 : 0); // a step that stopped halfway must not keep this running
})();
