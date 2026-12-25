// Tests the reading of a website that a visitor names: what is refused, what is read, and that only suggestions come back.
// Nothing here asks a real site. Run: npm run build && node site-test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { getPage, isPublic, pageWords, publicOnly, publicSite, readSite, siteReader } from "./build/site.js";

const here = path.dirname(fileURLToPath(import.meta.url)), read = (file) => readFileSync(path.join(here, "..", file), "utf8"), pass = (what) => console.log(`ok - ${what}`);
assert.equal(read("server/src/guess.js"), read("website/scripts/guess.js"), "Copy website/scripts/guess.js to server/src/guess.js");
pass("the server and the browser guess by the same rules");

// ---------------------------------------------------------------- What may be read
for (const typed of ["example.org", "https://example.org/about", "http://www.example.co.ke", "EXAMPLE.org", "münchen.de"]) assert.ok(publicSite(typed), typed);
for (const typed of ["", "hello", "localhost", "localhost.", "http://localhost:3000", "example.org:8080", "https://me:secret@example.org", "ftp://example.org", "file:///etc/passwd", "javascript:alert(1)", "127.0.0.1", "http://2130706433", "0x7f.1", "http://[::1]/", "169.254.169.254", "8.8.8.8", "app.internal", "printer.local", "db.localhost", "a b.org", "x@example.org"]) assert.equal(publicSite(typed), undefined, typed);
for (const a of ["8.8.8.8", "1.1.1.1", "2606:4700::1111"]) assert.ok(isPublic(a), a);
for (const a of ["0.0.0.0", "10.1.2.3", "100.64.0.1", "127.0.0.1", "169.254.169.254", "172.16.0.1", "172.31.255.255", "192.168.1.1", "198.18.0.1", "224.0.0.1", "255.255.255.255", "::", "::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "fc00::1", "fdaa::3", "fe80::1", "ff02::1", "64:ff9b::a00:1", "2002:a00:1::", "2001:db8::1", "nonsense"]) assert.ok(!isPublic(a), a);
for (const all of [true, false]) await new Promise((ok) => publicOnly("localhost", { all }, (error) => { assert.match(error.message, /not a public address/); ok(); }));
pass("only a public website can be read, by its name, and never this machine or its network");

// ---------------------------------------------------------------- A page's words
const { text, links } = pageWords(`<!doctype html><title>Hope &amp; Co</title><meta name="description" content="A charity"><script>var no = "</p>secret";</script><style>p{}</style><!-- hidden --><p>We&nbsp;help</p><a href="/about-us?x=1&amp;y=2">About</a>`);
assert.ok(text.includes("Hope & Co\nA charity") && text.includes("We help") && !/secret|hidden|p\{\}/.test(text), text); assert.deepEqual(links, ["/about-us?x=1&y=2"]);
for (const part of ["<", "<script", "<!--", "<a href=", "&lt;", "<p>", "</script", "<a ", "\n"]) { const began = performance.now(); pageWords(part.repeat(800_000 / part.length)); assert.ok(performance.now() - began < 900, `${JSON.stringify(part)} took ${Math.round(performance.now() - began)} ms`); }
pass("a page gives its words, and no page keeps the server busy");

// ---------------------------------------------------------------- A made-up web
const HTML = { "content-type": "text/html; charset=utf-8" }, page = (body, headers = HTML, status = 200) => ({ status, headers, body: Buffer.from(body) }), asked = [];
const web = (pages) => async (url) => { asked.push(url.href); const p = pages[url.href]; if (!p) throw new Error("no answer"); return p; };
const HOME = `<p>Maji Trust is a non-profit. Donate. Our volunteers bring clean water and health to children.</p><a href="https://other.org/about">Friends</a><a href="/about">About</a><a href="/our-contact-page">Contact</a><a href="/about/team/x">Team</a>`;
const maji = { "https://maji.org/": page(HOME), "https://maji.org/about": page("<p>Health workers treat disease in villages.</p>"), "https://maji.org/our-contact-page": page("<p>Kisumu, Kenya</p>") };
assert.deepEqual(await readSite("maji.org", web(maji)), { who: "nonprofit", place: "Kenya", topics: ["health"] });
assert.deepEqual(asked, ["https://maji.org/", "https://maji.org/about", "https://maji.org/our-contact-page"], "it reads three pages at most, on one site");
assert.equal((await readSite("maji.org", web({ "https://maji.org/": maji["https://maji.org/"] }))).who, "nonprofit", "one page that fails does not stop the rest");
assert.equal((await readSite("old.org", web({ "http://old.org/": page(HOME) }))).who, "nonprofit", "a site without https can be read"); assert.equal(await readSite("https://old.org", web({ "http://old.org/": page(HOME) })), undefined);
const to = (location) => page("", { ...HTML, location }, 301);
assert.equal((await readSite("maji.org", web({ "https://maji.org/": to("https://www.maji.org/en"), "https://www.maji.org/en": page(HOME) }))).who, "nonprofit");
for (const inside of ["http://169.254.169.254/latest", "http://localhost/", "https://db.internal/", "file:///etc/passwd", "http://maji.org:8080/"]) { asked.length = 0; assert.equal(await readSite("https://maji.org", web({ "https://maji.org/": to(inside), [inside]: page(HOME) })), undefined); assert.deepEqual(asked, ["https://maji.org/"], `it must not follow a link to ${inside}`); }
asked.length = 0; assert.equal(await readSite("https://maji.org", web({ "https://maji.org/": to("/") })), undefined); assert.equal(asked.length, 4, "it does not go round for ever");
for (const [what, answer] of [["an empty page", page("<p>Hi</p>")], ["an error", page(HOME, HTML, 500)], ["nothing", page("")]]) assert.equal(await readSite("https://maji.org", web({ "https://maji.org/": answer })), undefined, what);
pass("it reads up to three pages of one site, and a redirect cannot lead it inside");

// ---------------------------------------------------------------- Real connections, to this machine only
const local = http.createServer((q, s) => {
  if (q.url === "/big") { s.writeHead(200, HTML); const more = () => { while (s.write("x".repeat(65_536))); }; s.on("drain", more); more(); return; }
  if (q.url === "/pdf") { s.writeHead(200, { "content-type": "application/pdf" }); return void s.end("%PDF"); }
  if (q.url === "/slow") { s.writeHead(200, HTML); return void s.write("<p>"); }
  s.writeHead(200, HTML); s.end(JSON.stringify(q.headers));
}).listen(0, "127.0.0.1"); await new Promise((ok) => local.once("listening", ok));
const { port } = local.address(), at = (p) => new URL(`http://site.example:${port}${p}`), here127 = (_, o, done) => (o.all ? done(null, [{ address: "127.0.0.1", family: 4 }]) : done(null, "127.0.0.1", 4)), get = getPage(here127), soon = () => AbortSignal.timeout(2_000);
const headers = JSON.parse((await get(at("/"), soon())).body); assert.ok(!/posivio/i.test(JSON.stringify(headers)) && !headers.cookie && !headers.referer);
const big = await get(at("/big"), soon()); assert.ok(big.body.length > 800_000 && big.body.length < 1_000_000, `${big.body.length}`);
assert.equal((await get(at("/pdf"), soon())).body.length, 0, "only web pages are read");
await assert.rejects(get(at("/slow"), AbortSignal.timeout(200)), /abort/i, "a slow site is left");
await assert.rejects(getPage()(new URL(`http://localhost:${port}/`), soon()), /not a public address/, "the real one refuses this machine");
local.closeAllConnections(); local.close();
pass("a large page is cut, a slow one is left, and anything but a web page is not read");

// ---------------------------------------------------------------- The address on our server
const app = express(); let reading = 0, most = 0, wait = 0; const logged = []; for (const name of ["log", "error", "warn", "info"]) { const was = console[name]; console[name] = (...a) => { logged.push(a.join(" ")); if (name === "log") was(...a); }; }
app.post("/read-site", siteReader("https://site.test", async (typed) => { reading++; most = Math.max(most, reading); await new Promise((ok) => setTimeout(ok, wait)); reading--; if (typed.startsWith("bad")) return; if (typed.startsWith("throws")) throw new Error("no"); return { who: "nonprofit", place: "Kenya", topics: ["health"] }; }));
app.set("trust proxy", 1); const listening = app.listen(0, "127.0.0.1"); await new Promise((ok) => listening.once("listening", ok));
const post = (body, { origin = "https://site.test", from = "1.1.1.1" } = {}) => fetch(`http://127.0.0.1:${listening.address().port}/read-site`, { method: "POST", body, headers: { origin, "x-forwarded-for": from } });
const good = await post("maji.org"); assert.deepEqual([good.status, good.headers.get("cache-control"), await good.json()], [200, "no-store", { who: "nonprofit", place: "Kenya", topics: ["health"] }]);
for (const [what, body, options, status] of [["another site's page", "maji.org", { origin: "https://evil.test" }, 400], ["a private address", "http://127.0.0.1/", {}, 400], ["no address", "", {}, 400], ["a long one", `${"a".repeat(400)}.org`, {}, 400], ["a site that cannot be read", "bad.org", {}, 422], ["a fault", "throws.org", {}, 422]]) assert.equal((await post(body, options)).status, status, what);
const tries = []; for (let i = 0; i < 12; i++) tries.push((await post("maji.org", { from: "2.2.2.2" })).status); assert.deepEqual([tries.filter((s) => s === 200).length, tries.at(-1)], [10, 429], "ten in ten minutes for each person"); assert.equal((await post("maji.org", { from: "3.3.3.3" })).status, 200);
wait = 200; const many = await Promise.all(Array.from({ length: 8 }, (_, i) => post("maji.org", { from: `4.4.4.${i}` }))); assert.equal(most, 3, "three at once"); assert.equal(many.filter((r) => r.status === 429).length, 5);
assert.ok(!logged.some((l) => /maji|bad\.org|throws/.test(l)), "the address is not written down");
listening.closeAllConnections(); listening.close();
pass("our own pages can ask, a few times, and only the suggestions come back");
console.log("\nAll website reading tests passed.");
