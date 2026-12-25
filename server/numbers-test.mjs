// Counting, end to end: what is counted, what is ignored, who can see it, and that a restart loses nothing.
// Run: node numbers-test.mjs
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assistantOf } from "./build/numbers.js";

const here = path.dirname(fileURLToPath(import.meta.url)), tmp = mkdtempSync(path.join(tmpdir(), "posivio-numbers-"));
const port = await new Promise((done) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => done(port)); }); });
const base = `http://127.0.0.1:${port}`, PASSWORD = "a long enough password", PERSON = "Mozilla/5.0 (Windows NT 10.0) Chrome/140.0 Safari/537.36";
const pass = (label) => console.log(`ok - ${label}`), wait = (ms) => new Promise((done) => setTimeout(done, ms));
const day = (ago) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);

const site = path.join(tmp, "site"), SLOT = readFileSync(path.join(here, "build/website.js"), "utf8").match(/const SLOT = '(.*)';/)[1]; // a tiny website
for (const name of ["", "numbers", "other"]) { mkdirSync(path.join(site, name), { recursive: true }); writeFileSync(path.join(site, name, "index.html"), `<h1>${name}</h1>${SLOT}<p>End</p>`); }
writeFileSync(path.join(site, "404.html"), `<h1>Missing</h1>${SLOT}`);
const running = new Set();
async function start(env) {
  const child = spawn(process.execPath, [path.join(here, "build/http.js")], { env: { ...process.env, HOST: "127.0.0.1", PORT: String(port), PUBLIC_URL: base, STATE_DIR: "", NUMBERS_PASSWORD: PASSWORD, ...env }, stdio: ["ignore", "ignore", "pipe"] });
  child.log = ""; child.stderr.on("data", (d) => (child.log += d)); running.add(child);
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/health`)).ok) return child; } catch { /* not yet */ } await wait(50); }
  throw new Error(`the server did not start: ${child.log}`);
}
const stop = (child, signal = "SIGTERM") => new Promise((done) => { child.once("exit", (code) => { running.delete(child); done(code); }); child.kill(signal); });
const count = (word, headers = {}) => fetch(`${base}/count`, { method: "POST", body: word, headers: { Origin: base, "User-Agent": PERSON, "Content-Type": "text/plain;charset=UTF-8", ...headers } });
const look = (password, ip) => fetch(`${base}/numbers/private`, { headers: { ...(password === undefined ? {} : { Authorization: `Basic ${Buffer.from(`owner:${password}`).toString("base64")}` }), ...(ip ? { "X-Forwarded-For": ip } : {}) } });
/** The page's rows, as { "Visits": ["today", "7 days", "30 days", "all time"] }, with those about assistants in `a`. */
const rows = async () => { const [, assistants, website] = (await (await look(PASSWORD)).text()).split("<h2>"), read = (html) => Object.fromEntries([...html.matchAll(/<th scope="row">(.*?)<\/th>(.*?)<\/tr>/g)].map(([, name, cells]) => [name, [...cells.matchAll(/<td>(.*?)<\/td>/g)].map((c) => c[1])])); return { ...read(website), a: read(assistants) }; };

async function connect(name) {
  const post = (address, body, type) => fetch(`${base}${address}`, { method: "POST", headers: { "Content-Type": type }, body });
  const redirect = "http://localhost:9999/callback", verifier = randomBytes(32).toString("base64url");
  const client = await (await post("/register", JSON.stringify({ client_name: name, redirect_uris: [redirect], token_endpoint_auth_method: "client_secret_post" }), "application/json")).json();
  const answer = await fetch(`${base}/authorize?${new URLSearchParams({ response_type: "code", client_id: client.client_id, redirect_uri: redirect, code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256" })}`, { redirect: "manual" });
  const token = async (more) => (await post("/token", new URLSearchParams({ client_id: client.client_id, client_secret: client.client_secret, ...more }), "application/x-www-form-urlencoded")).json();
  const tokens = await token({ grant_type: "authorization_code", code: new URL(answer.headers.get("location")).searchParams.get("code"), redirect_uri: redirect, code_verifier: verifier });
  return { client, tokens, refresh: () => token({ grant_type: "refresh_token", refresh_token: tokens.refresh_token }) };
}
const ask = (tokens, name, args = {}) => fetch(`${base}/mcp`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: `Bearer ${tokens.access_token}` }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) });

try {
  // What pages report.
  const folder = path.join(tmp, "state"); mkdirSync(folder);
  let server = await start({ STATE_DIR: folder });
  for (const word of ["visit", "new", "copy", "open:chatgpt", "open:claude", "search", "search", "search-none"]) assert.equal((await count(word)).status, 204);
  for (const [word, headers] of [["someone@example.org"], ["__proto__"], ["answer:search"], ["connect:claude"], ["visit".padEnd(5000, "x")], ["visit", { Origin: "https://example.org" }], ["visit", { "User-Agent": "Googlebot/2.1" }], ["visit", { "User-Agent": "Mozilla/5.0 HeadlessChrome/140" }], ['{"a":1}', { "Content-Type": "application/json" }], [""]])
    assert.equal((await count(word, headers)).status, 204, "an ignored word gets the same answer as a counted one");
  assert.equal((await fetch(`${base}/count`)).status, 404, "/count takes reports and shows nothing");
  let r = await rows();
  assert.deepEqual([r.Visits, r["New visitors"], r["Copied the link"], r["Opened an assistant"], r.ChatGPT, r.Searches, r["Searches with no full match"]].map((x) => x.join()), ["1,1,1,1", "1,1,1,1", "1,1,1,1", "2,2,2,2", "1,1,1,1", "2,2,2,2", "1,1,1,1"]);
  pass("the words that pages report are counted, and robots, other sites and anything else are not");

  // What assistants do.
  const claude = await connect("Claude"), gemini = await connect("Gemini");
  await ask(claude.tokens, "search_opportunities", { query: "a very private question" }); await ask(claude.tokens, "search_opportunities"); await ask(claude.tokens, "get_opportunity", { opportunity_id: "rhodes-scholarship" }); await ask(claude.tokens, "get_application_tips");
  await ask(claude.tokens, "find_matches", { who: "nonprofit", country: "Kenya", women: true }); await ask(claude.tokens, "find_matches", { who: "nonprofit", country: "a very private question" });
  await ask({ access_token: "wrong" }, "search_opportunities"); await ask(claude.tokens, "search_opportunities", { limit: 900 }); await ask(claude.tokens, "no_such_tool");
  r = await rows();
  assert.deepEqual([r.a.Connections, r.a["In use"], r.a["Matches for a person"], r.a["Matches with nothing that fits"], r.a.Searches, r.a["Listings read"], r.a["Tips given"]].map((x) => x[0]), ["2", "1", "1", "0", "2", "1", "1"]);
  assert.deepEqual([["Claude", "claude"], ["Claude Code (posivio)", "claude-code"], ["ChatGPT", "chatgpt"], ["Google Gemini", "gemini"], ["Cursor", "cursor"], ["Something", "other"]].map(([client_name]) => assistantOf({ client_name })), ["claude", "claude-code", "chatgpt", "gemini", "cursor", "other"]);
  assert.equal(assistantOf({ redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect"] }), "chatgpt"); assert.equal(assistantOf(undefined), "other");
  pass("connections and answers are counted, and questions that got no answer are not");

  // A deploy.
  assert.equal(await stop(server), 0);
  const saved = readdirSync(folder).map((f) => readFileSync(path.join(folder, f), "utf8")).join("\n");
  assert.deepEqual(readdirSync(folder).sort(), ["numbers.json", "sign-ins.json"]);
  for (const secret of ["private question", "nonprofit", "Kenya", "127.0.0.1", "Mozilla", claude.tokens.access_token, claude.tokens.refresh_token]) assert.ok(!saved.includes(secret), `the saved files must not hold "${secret}"`);
  assert.equal(statSync(path.join(folder, "sign-ins.json")).mode & 0o077, 0, "only the server can read the sign-ins");
  assert.equal(claude.client.client_secret_expires_at, 0, "an assistant is not cut off after 30 days");
  server = await start({ STATE_DIR: folder });
  assert.equal((await ask(claude.tokens, "search_opportunities")).status, 200, "an assistant stays signed in after a restart");
  const renewed = await claude.refresh(); assert.ok(renewed.access_token, `and can renew its sign-in: ${JSON.stringify(renewed)}`);
  await ask(renewed, "search_opportunities"); r = await rows();
  assert.deepEqual([r.Visits, r.a.Connections, r.a["In use"], r.a.Searches].map((x) => x[3]), ["1", "2", "1", "4"]);
  pass("a restart keeps every total and every sign-in, and saves nothing about who asked what");

  // Days going by: change the saved dates, as if this had all happened earlier.
  await stop(server, "SIGINT");
  const edit = (name, change) => { const file = path.join(folder, name), data = JSON.parse(readFileSync(file, "utf8")); change(data); writeFileSync(file, JSON.stringify(data)); };
  edit("numbers.json", (d) => { d.since = day(40); d.days = { [day(40)]: { visit: 100 }, [day(30)]: { visit: 40 }, [day(29)]: { visit: 10 }, [day(7)]: { visit: 7 }, [day(6)]: { visit: 5 }, [day(0)]: { visit: 1 } }; });
  edit("sign-ins.json", (d) => { const [mine] = Object.keys(d.uses); d.uses = { [mine]: { first: day(3), last: day(3) }, b: { first: day(29), last: day(29) }, c: { first: day(90), last: day(90) }, d: { first: day(30), last: day(30) }, e: { first: day(7), last: day(7) } }; });
  server = await start({ STATE_DIR: folder });
  r = await rows(); assert.deepEqual([r.Visits.join(), r.a["In use"].slice(0, 3).join()], ["1,6,23,163", "0,1,3"]);
  await ask(renewed, "search_opportunities"); await ask(renewed, "search_opportunities"); r = await rows();
  assert.deepEqual([r.a["In use"].slice(0, 3).join(), r.a["Came back another day"][0]], ["1,1,3", "1"], "someone who comes back is counted once");
  await stop(server);
  edit("sign-ins.json", (d) => { for (const u of Object.values(d.uses)) u.last = day(1); });
  server = await start({ STATE_DIR: folder }); await ask(renewed, "search_opportunities");
  assert.equal((await rows()).a["Came back another day"][3], "1", "and not again on a third day");
  pass("7 days, 30 days and all time add up, and a returning user is counted once");

  // What everyone can see: a card for each number on the homepage, and a chart and a table of them on /numbers/.
  await stop(server);
  const open = (address = "/", headers = {}) => fetch(`${base}${address}`, { redirect: "manual", headers: { Accept: "text/html", "Cache-Control": "max-age=0", ...headers } }), read = async (address) => (await open(address)).text();
  const cards = async () => { const html = await read("/"); assert.ok(html.startsWith("<h1></h1><section") && html.endsWith("</section><p>End</p>"), html); return Object.fromEntries([...html.matchAll(/<strong>(.*?)<\/strong> (.*?)<\/li>/g)].map(([, n, label]) => [label, n])); };
  const change = async (totals, since = day(40)) => { edit("numbers.json", (d) => { d.since = since; d.days = totals; }); server = await start({ STATE_DIR: folder, WEBSITE_PATH: site }); };
  await change({}); assert.equal(await read("/"), `<h1></h1>${SLOT}<p>End</p>`, "with nothing counted there are no cards");
  await count("visit"); assert.deepEqual(await cards(), {}); await count("new"); assert.deepEqual(await cards(), { Visitors: "1" }, "a number that is still 0 has no card"); await stop(server);

  await change({ [day(1)]: { visit: 900, new: 1200, returned: 7, copy: 3, "open:claude": 2, search: 60, "search-none": 11, "answer:search": 53, "answer:search-none": 3, "answer:details": 500, official: 9 } });
  assert.deepEqual(await cards(), { Visitors: "1,200", "Links copied": "5", "Searches answered": "99" });
  await count("search"); await count("search-none"); await ask(renewed, "search_opportunities", { query: "zzzzzz" }); await ask(renewed, "get_application_tips"); await count("visit");
  assert.equal((await cards())["Searches answered"], "99", "a search that found nothing was not answered"); assert.equal((await rows()).a["Searches with no match"][0], "1");
  const before = (await open()).headers.get("etag"); assert.equal((await open("/", { "If-None-Match": before })).status, 304);
  await ask(renewed, "find_matches", { who: "person", country: "Ghana" }); await count("search"); await count("open:cursor"); await connect("Claude");
  assert.deepEqual(await cards(), { Visitors: "1,200", "Links copied": "6", "Searches answered": "101", "Assistants connected": "1" });
  const now = await open("/", { "If-None-Match": before }); assert.equal(now.status, 200, "a browser that has the old page gets the new numbers"); assert.equal((await open("/", { "If-None-Match": now.headers.get("etag") })).status, 304);
  assert.match(await (await open("/", { "Accept-Encoding": "identity" })).text(), /<strong>101<\/strong>/); for (const address of ["/other/", "/nothing-here/"]) assert.ok((await read(address)).includes(SLOT), "only two pages have numbers");
  assert.match((await open("/", { Accept: "application/json" })).headers.get("content-type"), /json/); await stop(server);
  pass("the homepage has a card for each number, and each new thing changes it at once");

  await change({ [day(40)]: { new: 1000 }, [day(30)]: { new: 500 }, [day(29)]: { new: 7 }, [day(7)]: { new: 30 }, [day(6)]: { new: 36, returned: 4 }, [day(0)]: { new: 2, "connect:claude": 1, "connect:other": 2, copy: 1, "open:gemini": 3, "search-none": 500, "answer:search": 120 } });
  assert.deepEqual([(await open("/numbers")).status, (await open("/numbers")).headers.get("location")], [301, "/numbers/"]);
  const html = await read("/numbers/"), charts = Object.fromEntries([...html.matchAll(/<li class="stat"><h2>(.*?)<\/h2><strong>(.*?)<\/strong>(.*?)<\/li>/g)].map(([, label, total, rest]) => [label, { total, top: rest.match(/class="top"[^>]*>(.*?)</)[1], says: rest.match(/aria-label="(.*?)"/)[1], days: [...rest.matchAll(/<i data-n="(.*?)" data-on="(.*?)">(?:<b style="height:(.*?)%">)?/g)].map(([, n, on, height]) => [n, on, height]) }]));
  assert.deepEqual(Object.keys(charts), ["Visitors", "Links copied", "Searches answered", "Assistants connected"]); for (const c of Object.values(charts)) assert.equal(c.days.length, 30);
  const v = charts.Visitors, short = (ago) => new Date(Date.now() - ago * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).replace("Sept", "Sep");
  assert.deepEqual([v.total, v.top, v.days[0], v.days[1], v.days[23], v.days[29]], ["1,575", "40", ["7", `on ${short(29)}`, "17.5"], ["0", `on ${short(28)}`, undefined], ["36", `on ${short(6)}`, "90"], ["2", "today", "5"]]); assert.equal(v.says, `Visitors, each day for 30 days. The most in one day was 36, on ${short(6)}.`);
  assert.deepEqual([charts["Links copied"].total, charts["Links copied"].top, charts["Searches answered"].total, charts["Searches answered"].top], ["4", "5", "120", "200"], "a small number gets a small bar, and a search total is never below zero");
  const [, detail, daily] = html.match(/<h2>In detail<\/h2>(.*?)<details>(.*?)<\/details>/s), lines = (part) => [...part.matchAll(/<th scope="row">(.*?)<\/th>(.*?)<\/tr>/g)].map(([, name, cells]) => [name, ...[...cells.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((c) => c[1])].join());
  assert.deepEqual(lines(detail).filter((x) => !/downloads/.test(x)), ["Visitors,2,38,75,1,575", "Came back another day,0,4,4,4", "Links copied,4,4,4,4", "Copy button,1,1,1,1", "For Gemini,3,3,3,3", "Searches answered,120,120,120,120", "On this website,0,0,0,0", "Through an assistant,120,120,120,120", "Assistants connected,3,3,3,3", "Claude,1,1,1,1", "Other,2,2,2,2"]);
  assert.deepEqual([lines(daily).length, lines(daily)[0], lines(daily)[6], lines(daily)[29]], [30, "Today,2,4,120,3", `${short(6)},36,0,0,0`, `${short(29)},7,0,0,0`]);
  await count("new"); assert.match(await read("/numbers/"), /<h2>Visitors<\/h2><strong>1,576</); assert.ok(!/no match|Listings read|In use/.test(html), "what is only for the owner stays on the private page"); await stop(server);
  await change({}, day(0)); const none = await read("/numbers/"); assert.equal(none.match(/None yet\./g).length, 4); assert.ok(!/NaN|Infinity|undefined/.test(none)); await stop(server);
  server = await start({ STATE_DIR: folder });
  pass("/numbers/ shows 30 days of each number, and its totals agree");

  // Who can see the numbers.
  let page = await look(); assert.deepEqual([page.status, page.headers.get("www-authenticate").startsWith("Basic"), page.headers.get("cache-control")], [401, true, "no-store"]); assert.ok(!/Visits/.test(await page.text()));
  for (const wrong of ["", "wrong", PASSWORD + " ", PASSWORD.toUpperCase()]) assert.equal((await look(wrong, "203.0.113.9")).status, 401);
  for (let i = 0; i < 16; i++) await look("guess", "203.0.113.9");
  assert.equal((await look(PASSWORD, "203.0.113.9")).status, 429, "after 20 wrong tries even the right password waits"); assert.equal((await look(PASSWORD, "203.0.113.10")).status, 200, "and nobody else has to");
  page = await look(PASSWORD); assert.deepEqual([page.headers.get("cache-control"), page.headers.get("x-robots-tag")], ["no-store", "noindex"]);
  for (let i = 0; i < 140; i++) await count("copy", { "X-Forwarded-For": "203.0.113.20" });
  assert.equal((await rows())["Copied the link"][0], "120", "one address cannot add without end");
  await stop(server);
  pass("only the owner sees the numbers, and guessing or flooding is stopped");

  // Things that go wrong.
  writeFileSync(path.join(folder, "numbers.json"), '{"since":"2026-');
  server = await start({ STATE_DIR: folder }); assert.equal((await rows()).Visits[3], "0"); assert.ok(readdirSync(folder).some((f) => f.startsWith("numbers.json.damaged-")), "a damaged file is put aside, not lost"); assert.match(server.log, /is damaged/); await stop(server);
  server = await start({ STATE_DIR: path.join(tmp, "no-such-folder") }); await count("visit"); page = await (await look(PASSWORD)).text(); assert.match(page, /not being saved/); assert.equal((await rows()).Visits[0], "1"); assert.match(server.log, /cannot be saved/); await stop(server);
  server = await start({ NUMBERS_PASSWORD: "short" }); page = await look("short"); assert.equal(page.status, 503); assert.match(await page.text(), /NUMBERS_PASSWORD/); await stop(server);
  pass("a damaged file, a missing disk or a missing password is said plainly, and the server still runs");
  console.log("\nAll counting tests passed.");
} finally {
  for (const child of running) child.kill("SIGKILL");
  chmodSync(tmp, 0o700); rmSync(tmp, { recursive: true, force: true });
}
