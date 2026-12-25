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

const site = path.join(tmp, "site"), LINE = readFileSync(path.join(here, "build/website.js"), "utf8").match(/const LINE = '(.*)';/)[1]; mkdirSync(site); // a tiny homepage
const running = new Set();
async function start(env) {
  const child = spawn(process.execPath, [path.join(here, "build/http.js")], { env: { ...process.env, HOST: "127.0.0.1", PORT: String(port), PUBLIC_URL: base, STATE_DIR: "", NUMBERS_PASSWORD: PASSWORD, ...env }, stdio: ["ignore", "ignore", "pipe"] });
  child.log = ""; child.stderr.on("data", (d) => (child.log += d)); running.add(child);
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/health`)).ok) return child; } catch { /* not yet */ } await wait(50); }
  throw new Error(`the server did not start: ${child.log}`);
}
const stop = (child, signal = "SIGTERM") => new Promise((done) => { child.once("exit", (code) => { running.delete(child); done(code); }); child.kill(signal); });
const count = (word, headers = {}) => fetch(`${base}/count`, { method: "POST", body: word, headers: { Origin: base, "User-Agent": PERSON, "Content-Type": "text/plain;charset=UTF-8", ...headers } });
const look = (password, ip) => fetch(`${base}/numbers`, { headers: { ...(password === undefined ? {} : { Authorization: `Basic ${Buffer.from(`owner:${password}`).toString("base64")}` }), ...(ip ? { "X-Forwarded-For": ip } : {}) } });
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
  await ask({ access_token: "wrong" }, "search_opportunities"); await ask(claude.tokens, "search_opportunities", { limit: 900 }); await ask(claude.tokens, "no_such_tool");
  r = await rows();
  assert.deepEqual([r.a.Connections, r.a["In use"], r.a.Searches, r.a["Listings read"], r.a["Tips given"]].map((x) => x[0]), ["2", "1", "2", "1", "1"]);
  assert.deepEqual([["Claude", "claude"], ["Claude Code (posivio)", "claude-code"], ["ChatGPT", "chatgpt"], ["Google Gemini", "gemini"], ["Cursor", "cursor"], ["Something", "other"]].map(([client_name]) => assistantOf({ client_name })), ["claude", "claude-code", "chatgpt", "gemini", "cursor", "other"]);
  assert.equal(assistantOf({ redirect_uris: ["https://chatgpt.com/connector_platform_oauth_redirect"] }), "chatgpt"); assert.equal(assistantOf(undefined), "other");
  pass("connections and answers are counted, and questions that got no answer are not");

  // A deploy.
  assert.equal(await stop(server), 0);
  const saved = readdirSync(folder).map((f) => readFileSync(path.join(folder, f), "utf8")).join("\n");
  assert.deepEqual(readdirSync(folder).sort(), ["numbers.json", "sign-ins.json"]);
  for (const secret of ["private question", "127.0.0.1", "Mozilla", claude.tokens.access_token, claude.tokens.refresh_token]) assert.ok(!saved.includes(secret), `the saved files must not hold "${secret}"`);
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

  // The number on the homepage: searches that found something, from 100.
  await stop(server);
  edit("numbers.json", (d) => { d.days = { [day(1)]: { search: 60, "search-none": 11, "answer:search": 53, "answer:search-none": 3, "answer:details": 500, visit: 900 } }; });
  writeFileSync(path.join(site, "index.html"), `<h1>Home</h1>${LINE} searches</p>`); writeFileSync(path.join(site, "404.html"), `<h1>Missing</h1>${LINE} searches</p>`);
  const home = (headers = {}, address = "/") => fetch(`${base}${address}`, { headers: { Accept: "text/html", "Cache-Control": "max-age=0", ...headers } }), says = async (n) => { const text = await (await home()).text(); assert.equal(text, `<h1>Home</h1>${n ? `<p class="quiet" id="answered"><strong>${n}</strong>` : LINE} searches</p>`); };
  server = await start({ STATE_DIR: folder, WEBSITE_PATH: site });
  await says(); assert.match(await (await look(PASSWORD)).text(), /Homepage: 99 of 100 searches/);
  await count("search"); await count("search-none"); await says(); // it found nothing
  await ask(renewed, "search_opportunities", { query: "zzzzzz" }); await says(); assert.equal((await rows()).a["Searches with no match"][0], "1");
  await ask(renewed, "get_application_tips"); await count("visit"); await says();
  const before = (await home()).headers.get("etag"); assert.equal((await home({ "If-None-Match": before })).status, 304);
  await ask(renewed, "search_opportunities"); await says("100"); assert.match(await (await look(PASSWORD)).text(), /Homepage: 100 funding searches answered/);
  const now = await home({ "If-None-Match": before }); assert.equal(now.status, 200, "a browser that has the old page gets the new number"); assert.equal((await home({ "If-None-Match": now.headers.get("etag") })).status, 304);
  await count("search"); await says("101"); assert.match(await (await home({ "Accept-Encoding": "identity" })).text(), /<strong>101<\/strong>/);
  assert.ok((await (await home({}, "/nothing-here/")).text()).includes(LINE), "only the homepage has the number"); assert.match((await home({ Accept: "application/json" })).headers.get("content-type"), /json/);
  await stop(server); server = await start({ STATE_DIR: folder, WEBSITE_PATH: site }); await says("101"); await stop(server);
  edit("numbers.json", (d) => { d.days[day(1)].search = 12_430; }); server = await start({ STATE_DIR: folder, WEBSITE_PATH: site }); await says("12,471"); await stop(server);
  edit("numbers.json", (d) => { d.days = { [day(0)]: { "search-none": 500, "answer:search": 100 } }; }); server = await start({ STATE_DIR: folder, WEBSITE_PATH: site }); await says("100");
  pass("the homepage shows the number of searches answered, from 100, and each new one");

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
