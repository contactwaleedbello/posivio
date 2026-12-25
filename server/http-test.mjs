// HTTP end-to-end test: OAuth 2.1 + DCR flow, bearer-protected read-only MCP endpoint.
// Run: node http-test.mjs
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:net";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_SRC = path.resolve(__dirname, "../data/opportunities.json");

// Temp dataset with one local-only save that must stay hidden from HTTP.
const tmpDir = mkdtempSync(path.join(tmpdir(), "posivio-http-"));
const DATA_TMP = path.join(tmpDir, "opportunities.json");
const dataset = JSON.parse(readFileSync(DATA_SRC, "utf-8"));
const entries = Array.isArray(dataset) ? dataset : dataset.opportunities;
entries.push({
  id: "private-local-save",
  title: "Private Local Save That Must Stay Hidden",
  type: "grant",
  organization: "Local Only",
  scope: "global",
  country: null,
  region: null,
  theme: ["test"],
  category: "grant",
  description: "Should never appear over HTTP.",
  eligibility: ["nobody"],
  deadline: "2027-01-01",
  application_link: "https://example.org/private",
  funding_amount: null,
  tips: [],
  tags: [],
  source: "local",
  added_by: "local-mcp-user",
  added_at: "2026-12-16",
  status: "active",
});
// The words approved for the connector and the website.
const { say, WORDS } = await import("./build/words.js");
const approved = Object.fromEntries(["experience.json", "added-words.json", "../design/system/copy.json"].flatMap((file) => JSON.parse(readFileSync(path.resolve(__dirname, "../project/product", file), "utf8")).copy.map((c) => [c.id, c.text])));

// Copies of a real listing: one with full review evidence, the others with a gap in it.
const review = {
  reviewer: "Test Reviewer",
  date: "2026-12-20",
  source: "https://example.org/funder",
  fields: ["funding_amount", "deadline", "eligibility"],
};
const reviewCases = {
  "review-complete": review,
  "review-no-reviewer": { ...review, reviewer: " " },
  "review-bad-date": { ...review, date: "2026-02-30" },
  "review-bad-source": { ...review, source: "not a link" },
  "review-missing-field": { ...review, fields: ["funding_amount", "deadline"] },
};
const template = entries.find((o) => o.id === "rhodes-scholarship");
for (const [id, value] of Object.entries(reviewCases)) {
  entries.push({ ...template, id, title: `Zzreview ${id}`, review: value });
}
// A program's comparison with an official page is not a review, and says so.
const officialCheck = { date: "2026-12-20", source: "https://example.org/official", fields: ["deadline", "funding_amount"], opened: null };
const officialCases = {
  "official-complete": officialCheck,
  "official-bad-date": { ...officialCheck, date: "soon" },
  "official-missing-field": { ...officialCheck, fields: ["deadline"] },
};
for (const [id, value] of Object.entries(officialCases)) {
  entries.push({ ...template, id, title: `Zzofficial ${id}`, official_check: value });
}
// Listings with gaps, and two whose deadline has passed.
const gaps = {
  "gap-none": { deadline: null, funding_amount: null, organization: "", eligibility: [] },
  "gap-rolling": { deadline: null, rolling: true },
  "gap-damaged": { deadline: "soon", funding_amount: { a: 1 } },
  "gap-shut": { status: "closed" },
  "gap-collected": { added_by: "collector" },
  "zzpassed-one": { deadline: "2020-01-31", status: "active" },
  "zzpassed-two": { deadline: "2020-02-29", status: "closed" },
};
for (const [id, value] of Object.entries(gaps)) entries.push({ ...template, id, title: `${id.replace("-", " ")} partly`, ...value });
writeFileSync(DATA_TMP, JSON.stringify(dataset, null, 2));

// A tiny website, to test how the server serves one.
const SITE_TMP = path.join(tmpDir, "site");
mkdirSync(path.join(SITE_TMP, "browse"), { recursive: true });
writeFileSync(path.join(SITE_TMP, "index.html"), "<h1>Home</h1>");
writeFileSync(path.join(SITE_TMP, "browse", "index.html"), "<h1>Browse</h1>");
writeFileSync(path.join(SITE_TMP, "404.html"), "<h1>Missing</h1>");
mkdirSync(path.join(SITE_TMP, "read"));
for (const name of ["cv.js", "pdf.worker.mjs"]) writeFileSync(path.join(SITE_TMP, "read", name), "export {};");

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const port = await freePort();
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, [path.resolve(__dirname, "build/http.js")], {
  env: {
    ...process.env,
    HOST: "127.0.0.1",
    PORT: String(port),
    PUBLIC_URL: base,
    OPPORTUNITIES_DATA_PATH: DATA_TMP,
    WEBSITE_PATH: SITE_TMP,
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let logs = "";
child.stderr.on("data", (d) => (logs += d.toString()));
child.stdout.on("data", (d) => (logs += d.toString()));

async function waitForHealth() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`${base}/health`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Server did not start. Logs:\n${logs}`);
}

function pass(label) {
  console.log(`ok - ${label}`);
}

let mcpRequestId = 0;
async function mcp(method, params, token) {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": "2025-06-18",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const body =
    method.startsWith("notifications/")
      ? { jsonrpc: "2.0", method, params }
      : { jsonrpc: "2.0", id: ++mcpRequestId, method, params };
  const res = await fetch(`${base}/mcp`, { method: "POST", headers, body: JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  if (text) {
    const contentType = res.headers.get("content-type") ?? "";
    if (contentType.includes("text/event-stream")) {
      const dataLine = text.split("\n").find((l) => l.startsWith("data: "));
      json = dataLine ? JSON.parse(dataLine.slice(6)) : null;
    } else {
      json = JSON.parse(text);
    }
  }
  return { res, json, text };
}

try {
  await waitForHealth();
  pass("server starts and /health responds");

  // 1. Health
  const health = await (await fetch(`${base}/health`)).json();
  assert.equal(health.ok, true);
  assert.equal(health.name, "posivio");
  assert.ok(health.listings > 0, "listings count should be positive");
  assert.equal(health.listings, entries.length - 1, "local save must not be counted");
  pass(`/health reports ${health.listings} public listings (local save excluded)`);

  // A second server on the same port must fail, not look started
  const second = spawnSync(process.execPath, [path.resolve(__dirname, "build/http.js")], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: String(port), OPPORTUNITIES_DATA_PATH: DATA_TMP },
    encoding: "utf8",
    timeout: 10_000,
  });
  assert.equal(second.status, 1);
  assert.match(second.stderr, /EADDRINUSE/);
  pass("a port that cannot be opened stops the server with an error");

  // Website: pages for people, unchanged answers for programs
  const visit = (address, accept = "text/html,*/*;q=0.8") => fetch(`${base}${address}`, { headers: { Accept: accept }, redirect: "manual" });
  const home = await visit("/");
  assert.equal(await home.text(), "<h1>Home</h1>");
  assert.match(home.headers.get("content-type"), /^text\/html; charset=utf-8$/);
  assert.equal(home.headers.get("content-encoding"), "gzip");
  assert.equal(home.headers.get("content-security-policy"), "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'self'; worker-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"); // the pages may use this server, and nowhere else
  for (const name of ["cv.js", "pdf.worker.mjs"]) assert.match((await visit(`/read/${name}`, "*/*")).headers.get("content-type"), /^text\/javascript/, `a browser runs ${name} only if it is sent as a script`);
  const ask = (body, origin) => fetch(`${base}/read-site`, { method: "POST", headers: { origin }, body });
  assert.deepEqual([(await ask("http://127.0.0.1/", base)).status, (await ask("example.org", "https://example.org")).status, (await visit("/read-site")).status], [400, 400, 404], "only our own pages may name a website, and only a public one");
  const more = await visit("/more.json", "*/*"); assert.deepEqual([more.status, await more.json()], [200, []], "a server that reads no government lists has none"); assert.match(more.headers.get("content-type"), /json/);
  const again = await fetch(`${base}/`, { headers: { Accept: "text/html", "Cache-Control": "max-age=0", "If-None-Match": home.headers.get("etag") } });
  assert.equal(again.status, 304, "an unchanged page is not sent twice");
  const plain = await fetch(`${base}/`, { headers: { Accept: "text/html", "Accept-Encoding": "identity" } });
  assert.equal(plain.headers.get("content-encoding"), null);
  assert.equal(await plain.text(), "<h1>Home</h1>");
  const browse = await visit("/browse?q=women");
  assert.equal(browse.status, 301);
  assert.equal(browse.headers.get("location"), "/browse/?q=women");
  assert.equal(await (await visit("/browse/?q=women")).text(), "<h1>Browse</h1>");
  for (const address of ["/no-such-page/", "/404.html", "//example.org/browse", "/..%2f..%2fopportunities.json", "/%2e%2e/opportunities.json", "/%"]) {
    const res = await visit(address);
    assert.equal(res.status, 404, `${address} must be a 404`);
    assert.equal(await res.text(), "<h1>Missing</h1>");
  }
  assert.equal((await (await visit("/", "application/json")).json()).mcp, `${base}/mcp`);
  assert.equal((await visit("/health")).headers.get("content-type"), "application/json; charset=utf-8");
  for (const address of ["/mcp", "/mcp/", "/mcp?next=https://example.org"]) {
    const opened = await visit(address);
    assert.deepEqual([opened.status, opened.headers.get("location"), opened.headers.get("cache-control")], [302, "/", "no-store"], `a browser that opens ${address} gets the homepage`);
    assert.match(opened.headers.get("vary"), /Origin.*Accept|Accept.*Origin/);
  }
  for (const address of ["/install", "/install/"]) {
    const moved = await visit(address);
    assert.deepEqual([moved.status, moved.headers.get("location")], [301, "/"], `${address} has moved to the homepage`);
  }
  for (const accept of ["text/event-stream", "application/json, text/event-stream", "*/*", "application/json"]) {
    const asked = await visit("/mcp", accept);
    assert.deepEqual([asked.status, asked.headers.get("allow")], [405, "POST, OPTIONS"], `a program that asks for ${accept} is told to use POST`);
  }
  assert.equal((await fetch(`${base}/mcp`, { method: "POST", headers: { Accept: "text/html", "Content-Type": "application/json" }, body: "{}", redirect: "manual" })).status, 401, "a POST is never sent to a page");
  pass("the connector link and the old install page open the homepage in a browser, and nothing changes for a program");
  pass("website pages are served, unknown addresses are 404s, and programs still get JSON");

  // 2. Unauthenticated /mcp is rejected with resource metadata hint
  const unauth = await mcp("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "test", version: "1.0.0" },
  });
  assert.equal(unauth.res.status, 401);
  const wwwAuth = unauth.res.headers.get("www-authenticate") ?? "";
  assert.match(wwwAuth, /Bearer/);
  assert.match(wwwAuth, /resource_metadata="[^"]*\/\.well-known\/oauth-protected-resource\/mcp"/);
  pass("unauthenticated /mcp returns 401 with resource_metadata");

  // 3. Protected resource metadata
  const prmRes = await fetch(`${base}/.well-known/oauth-protected-resource/mcp`);
  assert.equal(prmRes.status, 200);
  const prm = await prmRes.json();
  assert.equal(prm.resource, `${base}/mcp`);
  assert.deepEqual(prm.authorization_servers.map((u) => u.replace(/\/$/, "")), [base]);
  assert.ok(prm.scopes_supported.includes("opportunities:read"));
  pass("protected resource metadata advertises the authorization server");

  // 4. Authorization server metadata
  const asMeta = await (await fetch(`${base}/.well-known/oauth-authorization-server`)).json();
  assert.equal(asMeta.issuer.replace(/\/$/, ""), base);
  assert.equal(asMeta.authorization_endpoint, `${base}/authorize`);
  assert.equal(asMeta.token_endpoint, `${base}/token`);
  assert.equal(asMeta.registration_endpoint, `${base}/register`);
  assert.deepEqual(asMeta.code_challenge_methods_supported, ["S256"]);
  pass("authorization server metadata exposes authorize/token/register");

  // 5. Dynamic client registration
  const redirectUri = "http://127.0.0.1:9/callback";
  const regRes = await fetch(`${base}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_name: "http-test",
      redirect_uris: [redirectUri],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    }),
  });
  assert.equal(regRes.status, 201);
  const client = await regRes.json();
  assert.ok(client.client_id);
  pass("dynamic client registration returns a client_id");

  // 6. Authorization request (PKCE S256) -> immediate redirect with code
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const state = randomBytes(8).toString("hex");
  const authUrl = new URL(`${base}/authorize`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", client.client_id);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("scope", "opportunities:read");
  authUrl.searchParams.set("resource", `${base}/mcp`);
  const authRes = await fetch(authUrl, { redirect: "manual" });
  assert.equal(authRes.status, 302);
  const location = new URL(authRes.headers.get("location"));
  assert.equal(`${location.origin}${location.pathname}`, redirectUri);
  assert.equal(location.searchParams.get("state"), state);
  const code = location.searchParams.get("code");
  assert.ok(code);
  pass("authorize auto-approves and redirects back with code + state");

  // 7. Token exchange (PKCE enforced)
  const tokenRes = await fetch(`${base}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: client.client_id,
      code,
      code_verifier: verifier,
      redirect_uri: redirectUri,
    }),
  });
  assert.equal(tokenRes.status, 200);
  const tokens = await tokenRes.json();
  assert.equal(tokens.token_type, "Bearer");
  assert.ok(tokens.access_token);
  assert.ok(tokens.refresh_token);
  assert.equal(tokens.scope, "opportunities:read");
  pass("authorization code + PKCE exchanges for access and refresh tokens");

  // 8. Bad token rejected
  const bad = await mcp("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "x", version: "1" } }, "not-a-real-token");
  assert.equal(bad.res.status, 401);
  pass("invalid bearer token is rejected");

  // 9. Authenticated MCP: initialize, tools/list, tools/call
  const init = await mcp(
    "initialize",
    { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "http-test", version: "1.0.0" } },
    tokens.access_token,
  );
  assert.equal(init.res.status, 200);
  assert.equal(init.json.result.serverInfo.name, "posivio");

  await mcp("notifications/initialized", {}, tokens.access_token);

  const list = await mcp("tools/list", {}, tokens.access_token);
  const toolNames = list.json.result.tools.map((t) => t.name).sort();
  assert.deepEqual(toolNames, ["find_matches", "get_application_tips", "get_opportunity", "search_opportunities"]);
  pass("authenticated tools/list exposes only the 4 read-only tools");

  const search = await mcp(
    "tools/call",
    { name: "search_opportunities", arguments: { query: "climate", limit: 3 } },
    tokens.access_token,
  );
  const searchText = search.json.result.content.map((c) => c.text).join("\n");
  assert.match(searchText, /^Showing 3 of (\d+) matching listings\.\n/);
  assert.ok(Number(searchText.match(/of (\d+)/)[1]) > 3, "the count must be of every match, not of those shown");
  assert.match(searchText, /^ {4}verification: (Not yet checked|Matches the official page)\. /m);
  assert.ok(searchText.endsWith(WORDS["K-65"]));
  assert.ok(!searchText.includes("Private Local Save"), "local save must be hidden");
  pass("search_opportunities works and hides local saves");

  const privateSearch = await mcp(
    "tools/call",
    { name: "search_opportunities", arguments: { query: "Private Local Save", limit: 5 } },
    tokens.access_token,
  );
  const privateText = privateSearch.json.result.content.map((c) => c.text).join("\n");
  assert.ok(!privateText.includes("Private Local Save That Must Stay Hidden"), "local save must not be searchable");
  pass("local-only entries are not searchable over HTTP");

  const detail = await mcp(
    "tools/call",
    { name: "get_opportunity", arguments: { opportunity_id: "rhodes-scholarship" } },
    tokens.access_token,
  );
  const detailText = detail.json.result.content.map((c) => c.text).join("\n");
  assert.match(detailText, /Rhodes Scholarship/);
  assert.ok(detailText.includes(`\nVerification: ${WORDS["K-187"]}\n`));
  pass("get_opportunity returns details");

  const callText = async (name, args) => {
    const r = await mcp("tools/call", { name, arguments: args }, tokens.access_token);
    return r.json.result.content.map((c) => c.text).join("\n");
  };
  for (const id of Object.keys(reviewCases)) {
    const expected = id === "review-complete" ? say("K-19", { checkedDate: "2026-12-20" }) : WORDS["K-16"];
    const text = await callText("get_opportunity", { opportunity_id: id });
    assert.ok(text.includes(`\nVerification: ${expected}\n`), `${id} should show "${expected}"`);
  }
  const reviewSearch = await callText("search_opportunities", { query: "zzreview", limit: 25 });
  assert.equal(reviewSearch.match(/verification: Details checked/g)?.length, 1);
  assert.equal(reviewSearch.split(`verification: ${WORDS["K-16"]}`).length - 1, 4);
  pass("only complete review evidence shows Details checked");

  for (const id of Object.keys(officialCases)) {
    const expected = id === "official-complete" ? say("P-20", { checkDate: "2026-12-20" }) : WORDS["K-16"];
    const text = await callText("get_opportunity", { opportunity_id: id });
    assert.ok(text.includes(`\nVerification: ${expected}\n`), `${id} should show "${expected}"`);
  }
  pass("an official-page match is dated and never shown as a review");

  for (const id of ["fellowship", "rhodes", ""]) {
    for (const tool of ["get_opportunity", "get_application_tips"]) assert.equal(await callText(tool, { opportunity_id: id }), say("K-193", { requested: id }));
  }
  assert.match(await callText("get_opportunity", { opportunity_id: " Rhodes-Scholarship " }), /^# Rhodes Scholarship/);
  assert.match(await callText("get_opportunity", { title: "rhodes" }), /^# Rhodes Scholarship/);
  pass("a wrong opportunity_id is not matched to another listing");

  for (const [id, text] of Object.entries(WORDS)) if (!id.startsWith("C-")) assert.equal(text, approved[id], `${id} must be the approved sentence`);
  for (const [id, ...lines] of [
    ["gap-none", "Deadline: No date in the dataset", "Funding: Not stated", `Organization: ${WORDS["K-157"]}`, `\n${WORDS["K-18"]}`],
    ["gap-rolling", "Deadline: Rolling — check listing"],
    ["gap-damaged", `Deadline: ${WORDS["K-156"]}`, `Funding: ${WORDS["K-156"]}`],
    ["gap-shut", WORDS["K-175"], "Status: closed"],
    ["gap-collected", `Verification: ${WORDS["K-188"]}`],
    ["zzpassed-one", `Deadline: 2020-01-31. ${WORDS["K-151"]}`, "Status: closed"],
  ]) { const text = await callText("get_opportunity", { opportunity_id: id }); for (const line of lines) assert.ok(text.includes(line), `${id} lacks "${line}":\n${text}`); }
  pass("every gap, and every passed deadline, is stated in the approved words");

  assert.equal(await callText("search_opportunities", { query: "zzpassed" }), `${say("N-03", { term: "zzpassed" })}\n${say("K-162", { hidden: 2 })}`);
  const passed = await callText("search_opportunities", { query: "zzpassed", open_only: false });
  assert.ok(passed.startsWith(say("K-191", { shown: 2, matches: 2 })) && passed.split(WORDS["K-151"]).length === 3);
  assert.equal(await callText("search_opportunities", { query: "zzvolcano" }), WORDS["K-192"]);
  assert.equal(await callText("search_opportunities", { query: "artly" }), WORDS["K-192"], "a word must match the start of a word");
  assert.match(await callText("search_opportunities", { query: "the gap for", limit: 25 }), /gap damaged partly/);
  assert.equal(await callText("search_opportunities", { query: "for the" }), await callText("search_opportunities", {}), "filler words are not a search");
  const badDate = await mcp("tools/call", { name: "search_opportunities", arguments: { deadline_before: "soon" } }, tokens.access_token);
  assert.match(JSON.stringify(badDate.json), /Use a date such as 2027-01-31/);
  pass("a search counts every match, says when all have passed, and refuses a date it cannot read");

  const tips = await mcp(
    "tools/call",
    { name: "get_application_tips", arguments: { opportunity_id: "rhodes-scholarship" } },
    tokens.access_token,
  );
  assert.match(tips.json.result.content.map((c) => c.text).join("\n"), /Application tips/);
  pass("get_application_tips returns tips");

  // 10. Non-POST methods on /mcp are 405
  const getRes = await fetch(`${base}/mcp`, { headers: { Authorization: `Bearer ${tokens.access_token}` } });
  assert.equal(getRes.status, 405);
  pass("GET /mcp returns 405");

  // 11. Refresh token rotation
  const refreshRes = await fetch(`${base}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: client.client_id,
      refresh_token: tokens.refresh_token,
    }),
  });
  assert.equal(refreshRes.status, 200);
  const refreshed = await refreshRes.json();
  assert.ok(refreshed.access_token);
  assert.notEqual(refreshed.refresh_token, tokens.refresh_token);

  const reuse = await fetch(`${base}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: client.client_id,
      refresh_token: tokens.refresh_token,
    }),
  });
  assert.equal(reuse.status, 400);
  pass("refresh tokens rotate and old refresh tokens are rejected");

  // 12. Revocation
  const revokeRes = await fetch(`${base}/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      token: refreshed.access_token,
      token_type_hint: "access_token",
      client_id: client.client_id,
    }),
  });
  assert.equal(revokeRes.status, 200);
  const afterRevoke = await mcp(
    "tools/list",
    {},
    refreshed.access_token,
  );
  assert.equal(afterRevoke.res.status, 401);
  pass("revoked access token is rejected");

  console.log("\nAll HTTP auth + MCP tests passed.");
} finally {
  child.kill();
  rmSync(tmpDir, { recursive: true, force: true });
}
