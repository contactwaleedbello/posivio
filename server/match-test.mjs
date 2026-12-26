// Tests what the connector offers one applicant: only what is open to them, with the reason, in the website's words.
// Run: npm run build && node match-test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { fitOf, PLACES } from "./build/fit.js";
import { findPlace } from "./build/place.js";
import { forMatching } from "./build/listing.js";
import { registerReadTools } from "./build/read-tools.js";
import { REASONS, REQUEST, say } from "./build/words.js";

const here = path.dirname(fileURLToPath(import.meta.url)), read = (file) => readFileSync(path.join(here, "..", file), "utf8");
const real = JSON.parse(read("data/opportunities.json")).opportunities;
const pass = (what) => console.log(`ok - ${what}`), day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

for (const [copy, from] of [["fit.js", "website/lib/fit.mjs"], ["match.js", "website/scripts/match.js"], ["find.js", "website/scripts/find.js"]]) assert.equal(read(`server/src/${copy}`), read(from), `Copy ${from} to server/src/${copy}`);
const { copy } = await import("../website/lib/copy.mjs");
for (const [name, words] of Object.entries(REASONS)) assert.deepEqual(words, copy[name], `"${name}" must be the same on the website`);
assert.equal(REQUEST, copy.request);
const cwd = process.cwd(); process.chdir(path.join(here, "../website"));
const site = await import("../website/lib/register.js"); process.chdir(cwd);
for (const o of real) assert.equal(forMatching(o).checked, !!site.checkOf(o).date || !site.isPublicListing(o), `${o.id}: the site and the connector disagree on whether it was checked`);
pass("the connector and the website share their rules, their words and their request");

for (const { place, groups } of PLACES) assert.deepEqual(findPlace(place), PLACES.find((p) => p.place === place) && { ...PLACES.find((p) => p.place === place), groups });
for (const [said, place] of Object.entries({ kenya: "Kenya", " The Gambia ": "Gambia", USA: "United States", "the U.S.": "United States", US: "United States", KE: "Kenya", GB: "United Kingdom", UK: "United Kingdom", "Ivory Coast": "Côte d'Ivoire", "Cote d’Ivoire": "Côte d'Ivoire", CI: "Côte d'Ivoire", DRC: "Democratic Republic of the Congo", CD: "Democratic Republic of the Congo", CG: "Republic of the Congo", Turkey: "Türkiye", BA: "Bosnia and Herzegovina", TT: "Trinidad and Tobago", MM: "Myanmar", PS: "Palestine", HK: "Hong Kong", scotland: "Scotland" })) assert.equal(findPlace(said)?.place, place, said);
for (const said of ["Congo", "Atlantis", "Africa", "zz", "", "?"]) assert.equal(findPlace(said), undefined, said);
pass("a place is known by the names people use, and never guessed");

/** What an assistant sees when it uses the connector with these listings. */
async function open(listings) {
  const counted = [], server = new McpServer({ name: "posivio", version: "0" }), client = new Client({ name: "match-test", version: "0" }), [a, b] = InMemoryTransport.createLinkedPair();
  registerReadTools(server, () => listings, (what) => counted.push(what)); await Promise.all([server.connect(a), client.connect(b)]);
  const find = async (args) => { const r = await client.callTool({ name: "find_matches", arguments: args }), text = r.content[0].text; return { text, error: !!r.isError, ids: [...text.matchAll(/^ {4}id: (.+)$/gm)].map((m) => m[1]), fits: [...text.matchAll(/^ {4}fits: (.+)$/gm)].map((m) => m[1]) }; };
  return { client, find, counted };
}
const listing = (id, fit, more = {}) => ({ id, title: id, type: "grant", organization: id, scope: "unknown", country: null, region: null, theme: ["health"], category: "grant", description: "", eligibility: [], deadline: null, application_link: "https://example.org/", funding_amount: "£5", tips: [], tags: [], source: "https://example.org/", added_by: null, added_at: day(0), status: "active", fit, ...more });
const nonprofit = { who: ["nonprofit"], where: ["Kenya"] }, kenya = { who: "nonprofit", country: "Kenya" }, said = { women: false, under_35: false };

{
  // A listing for work in one country, open to people elsewhere with a partner there, and one that an AI assistant read.
  const { find, client } = await open([listing("local", { who: ["nonprofit"], where: ["Uganda", "Africa"], team: "local", work: "Uganda" }, { added_by: "assistant", added_at: "2026-12-25" }), listing("stay", { who: ["student"], where: ["Africa"] }, { type: "internship" })]);
  assert.deepEqual((await find({ who: "nonprofit", country: "Uganda", ...said })).fits, ["For nonprofits in Uganda."], "people there need no partner");
  assert.deepEqual((await find({ who: "nonprofit", country: "Kenya", ...said })).fits, ["For nonprofits in Africa. The work is in Uganda. You'll need a local partner."]);
  assert.deepEqual((await find({ who: "student", country: "Kenya", want: "study", ...said })).ids, ["stay"], "study includes internships");
  const text = (await client.callTool({ name: "get_opportunity", arguments: { opportunity_id: "local" } })).content[0].text; assert.ok(text.includes(say("C-10", { readDate: "2026-12-25" })), text);
  const tips = (await client.callTool({ name: "get_application_tips", arguments: { opportunity_id: "stay" } })).content[0].text; assert.match(tips, /Check whether it pays/);
  const search = (await client.callTool({ name: "search_opportunities", arguments: { query: "grants for tfgbv in Uganda" } })).content[0].text; assert.match(search, /No listing|No open listing|closest/);
  pass("work in another country, a local partner, an internship and an AI's reading are each said plainly");
}

{
  // A listing opens by itself on its day. A month alone never says for sure.
  const month = (n) => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)).toISOString().slice(0, 7); }, named = (m) => new Date(`${m}-01`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const waits = (id, opens, more = {}) => listing(id, nonprofit, { status: "upcoming", opens, deadline: day(90), ...more });
  const { find, client } = await open([waits("ahead", day(1)), waits("today", day(0)), waits("begun", day(-1)), waits("next-month", month(1)), waits("this-month", month(0)), waits("no-day", undefined), waits("ended", day(-20), { deadline: day(-1) })]);
  const { ids, fits } = await find({ ...kenya, ...said, limit: 25 }), soon = ids.filter((_, i) => fits[i].includes("Not open yet.")); assert.deepEqual(soon.sort(), ["ahead", "next-month", "no-day"]); assert.ok(!ids.includes("ended"));
  const text = async (id) => (await client.callTool({ name: "get_opportunity", arguments: { opportunity_id: id } })).content[0].text;
  for (const [id, status, note] of [["ahead", "upcoming", say("C-14", { date: day(1) })], ["today", "active"], ["begun", "active"], ["next-month", "upcoming", say("C-15", { month: named(month(1)) })], ["this-month", "upcoming", say("C-16", { month: named(month(0)) })], ["no-day", "upcoming", say("C-12")], ["ended", "closed"]]) {
    const t = await text(id); assert.ok(t.includes(`Status: ${status}`), `${id}: ${t}`); assert.ok(note ? t.includes(note) : !/open(s on|s in| now| yet)/.test(t), `${id}: ${t}`);
  }
  pass("a listing opens by itself on its day, and a month alone says that it may be open");
}

{
  const { find, counted, client } = await open([
    listing("a", nonprofit), listing("b", { who: ["nonprofit"], where: ["Africa"] }), listing("c", { who: ["nonprofit"], where: ["Worldwide"] }), listing("d", {}),
    listing("no-person", { who: ["person"], where: ["Kenya"] }), listing("no-ghana", { who: ["nonprofit"], where: ["Ghana"] }), listing("no-kenya", { ...nonprofit, not_where: ["Kenya"] }),
    listing("women", { ...nonprofit, only: ["women"] }), listing("young", { ...nonprofit, only: ["under-35"] }), listing("shut", nonprofit, { status: "closed" }), listing("past", nonprofit, { deadline: day(-1) }), listing("soon", nonprofit, { status: "upcoming" }),
  ]);
  const { text, ids, fits } = await find(kenya);
  assert.deepEqual([...ids].sort(), ["a", "b", "c", "d", "soon"]); assert.equal(ids[0], "a", "the closest fit is first"); assert.equal(ids.at(-1), "d", "what a listing does not state counts against it");
  assert.deepEqual(Object.fromEntries(ids.map((id, i) => [id, fits[i]])), { a: "For nonprofits in Kenya.", b: "For nonprofits in Africa.", c: "For nonprofits, anywhere.", d: "Check who can apply.", soon: "For nonprofits in Kenya. Not open yet." });
  assert.ok(text.startsWith(say("C-01", { shown: 5, matches: 5, who: "nonprofits", country: "Kenya" }))); for (const line of [say("C-04"), say("K-65"), say("C-05", { n: 10 })]) assert.ok(text.includes(line), line);
  pass("only open listings that do not rule the applicant out are shown, each with its reason");

  assert.ok(text.includes(say("C-03", { n: 2 })), "listings for women and under-35s are mentioned until someone says");
  assert.ok((await find({ ...kenya, women: false })).text.includes(say("C-03", { n: 1 }))); assert.ok(!(await find({ ...kenya, ...said })).text.includes("Say if that applies"));
  const led = await find({ ...kenya, women: true, under_35: false }); assert.equal(led.ids[0], "women"); assert.equal(led.fits[0], "For women-led nonprofits in Kenya."); assert.ok(!led.ids.includes("young"));
  pass("a listing only for women or under-35s is never shown unasked, and never hidden silently");

  const few = await find({ ...kenya, ...said, limit: 2 }); assert.equal(few.ids.length, 2); assert.ok(few.text.startsWith(say("C-01", { shown: 2, matches: 5, who: "nonprofits", country: "Kenya" })));
  const close = await find({ ...kenya, ...said, topics: ["arts"], want: "money" }); assert.ok(close.text.startsWith(say("C-02"))); assert.equal(close.ids.length, 3);
  assert.equal((await find({ ...kenya, country: "Atlantis" })).text, say("C-06", { requested: "Atlantis" }));
  for (const bad of [{ who: "nonprofit" }, { country: "Kenya" }, { ...kenya, who: "king" }, { ...kenya, topics: ["volcanoes"] }, { ...kenya, limit: 99 }]) assert.ok((await find(bad)).error, JSON.stringify(bad));
  assert.deepEqual(new Set(counted), new Set(["match"])); assert.equal(counted.length, 6, "only answers are counted");

  const { tools } = await client.listTools(); assert.ok(tools.every((t) => t.annotations?.readOnlyHint === true && t.title), "every tool says that it only reads");
  assert.ok(tools.every((t) => !/web|browser/i.test(JSON.stringify(t))), "no tool tells an assistant to use another tool");
  const { prompts } = await client.listPrompts(); assert.deepEqual(prompts.map((p) => p.name), ["find_funding"]);
  const ask = async (args) => (await client.getPrompt({ name: "find_funding", arguments: args })).messages[0].content.text; assert.equal(await ask({}), REQUEST); assert.equal(await ask({ about: " A clinic in Kenya " }), `${REQUEST}\n\nAbout me: A clinic in Kenya`);
  pass("limits, near matches, unknown places and bad questions are answered plainly, and people can pick the web request");
}
{
  const { find, counted } = await open([listing("x", { who: ["person"] }), listing("women", { ...nonprofit, only: ["women"] })]);
  assert.equal((await find(kenya)).text, `${say("C-07", { n: 2, who: "nonprofits", country: "Kenya" })}\n\n${say("C-03", { n: 1 })}`); assert.deepEqual(counted, ["match", "match-none"]);
  const uk = await open([listing("wales", { who: ["nonprofit"], where: ["Wales"] }), listing("uk", { who: ["nonprofit"], where: ["United Kingdom"] }), listing("not-us", { where: ["Worldwide"], not_where: ["United States"] })]);
  const all = await uk.find({ who: "nonprofit", country: "UK", ...said }); assert.deepEqual([...all.ids].sort(), ["not-us", "uk", "wales"]); assert.ok(all.fits.includes("For nonprofits in Wales.") && all.text.includes("in the United Kingdom."));
  assert.deepEqual((await uk.find({ who: "nonprofit", country: "Scotland", ...said })).ids.sort(), ["not-us", "uk"]); assert.ok(!(await uk.find({ who: "nonprofit", country: "USA", ...said })).ids.length);
  pass("when nothing fits it says so, and someone in the UK sees which nation a listing is for");
}

// Every real listing that anyone is shown must be open to them.
{
  const { find } = await open(real); let shown = 0;
  for (const who of ["person", "student", "researcher", "nonprofit", "business", "public"]) for (const country of ["Kenya", "Nigeria", "Scotland", "United States", "India", "Ukraine"]) for (const women of [false, true]) {
    const { ids, fits } = await find({ who, country, women, under_35: false, limit: 25 }), near = [country, "Worldwide", ...findPlace(country).groups], as = { student: [who, "person"], researcher: [who, "person"] }[who] ?? [who];
    assert.equal(fits.length, ids.length);
    for (const id of ids) { shown++; const o = real.find((x) => x.id === id), f = fitOf(o); assert.ok((!f.who.length || f.who.some((w) => as.includes(w))) && (!f.where.length || f.where.some((p) => near.includes(p))) && !f.not.some((p) => near.includes(p)) && f.only.every((r) => r === "women" && women) && o.status !== "closed" && !(o.deadline < day(0)), `${id} is not open to a ${who} in ${country}`); }
  }
  assert.ok(shown > 300, `only ${shown}`);
  pass(`${shown} answers from the real listings, and none that turns the applicant away`);
}
console.log("\nAll matching tests passed.");
