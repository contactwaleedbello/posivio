// Tests what a search finds: it reads a phrase as a person means it, and says so when nothing has all of it.
// Run: npm run build && node find-test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { asWords, ideasIn, lookUp, understand } from "./build/find.js";
import { GROUPS, PLACES } from "./build/fit.js";
import { searchOpportunities } from "./build/search.js";

const pass = (what) => console.log(`ok - ${what}`), day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), WHERE = { places: PLACES, groups: GROUPS };
const real = JSON.parse(readFileSync(new URL("../data/opportunities.json", import.meta.url))).opportunities;
const listing = (id, fit, more = {}) => ({ id, title: id, type: "grant", organization: id, scope: "unknown", country: null, region: null, theme: [], category: "", description: "", eligibility: [], deadline: null, application_link: "https://example.org/", funding_amount: null, tips: [], tags: [], source: "https://example.org/", added_by: null, added_at: day(0), status: "active", fit, ...more });
const ids = (listings, query, options = {}) => { const { found, sure } = searchOpportunities(listings, { query, ...options }); return { ids: found.map((o) => o.id), sure }; };

{
  const means = (query) => { const { kind, who, place, about, rest } = understand(query, WHERE); return [kind?.types[0] ?? "", who, place, about.map((i) => i.name).join("+"), rest.join(" ")].join("|"); };
  for (const [query, meant] of Object.entries({
    "grants in health": "grant|||health|", "grants for tfgbv": "grant|||online violence|", "TFGBV": "|||online violence|", "tf-gbv funding": "grant|||online violence|", "technology-facilitated gender-based violence": "|||online violence|",
    "gender based violence": "|||gender violence|", "GBV grants for NGOs in Kenya": "grant|nonprofit|Kenya|gender violence|", "scholarships for Nigerians": "fellowship||Nigeria||", "internships in health": "internship|||health|",
    "climate grants for nonprofits in Côte d'Ivoire": "grant|nonprofit|Côte d'Ivoire|climate|", "funding in the US": "grant||United States||", "help us find grants": "grant||||", "core funding": "|||core costs|", "peace building ethiopia": "||Ethiopia|peace|",
    "women's organisations": "|nonprofit||women|", "youth climate justice": "|||climate+youth|", "Mastercard": "||||mastercard", "small business grants": "grant|business|||",
  })) assert.equal(means(query), meant, query);
  pass("a search is read as a kind, an applicant, a place and a subject");
}

{
  const ngo = { who: ["nonprofit"], where: ["Worldwide"] }, set = [
    listing("clinics", ngo, { theme: ["health"] }), listing("schools", ngo, { theme: ["education"], description: "Grants for schools. Good health is a plus." }),
    listing("lab", { ...ngo, who: ["researcher"], research: true }, { theme: ["health"] }), listing("shelter", ngo, { theme: ["rights"], description: "For groups that end gender-based violence." }),
    listing("kenya", { who: ["nonprofit"], where: ["Kenya"] }, { theme: ["health"] }), listing("ghana", { who: ["nonprofit"], where: ["Ghana"] }, { theme: ["health"] }), listing("not-kenya", { ...ngo, not_where: ["Kenya"] }, { theme: ["health"] }),
    listing("shut", ngo, { theme: ["health"], deadline: day(-1) }), listing("course", { who: ["student"], where: ["Worldwide"] }, { type: "fellowship", theme: ["health"] }), listing("intern", { who: ["student"], where: ["Worldwide"] }, { type: "internship", theme: ["health"] }),
  ];
  const health = ids(set, "grants in health"); assert.equal(health.sure, true);
  for (const id of ["clinics", "kenya", "ghana", "not-kenya", "lab"]) assert.ok(health.ids.includes(id), id); for (const id of ["shut", "course", "intern", "schools"]) assert.ok(!health.ids.includes(id), id);
  assert.equal(health.ids.at(-1), "lab", "research money comes last, unless someone asks for research"); assert.equal(ids(set, "health grants for researchers").ids[0], "lab");
  pass("a subject finds what is about it, and the word \"grants\" alone finds nothing extra");

  const there = ids(set, "health grants in Kenya"); assert.equal(there.ids[0], "kenya"); assert.ok(!there.ids.includes("ghana")); assert.ok(!there.ids.includes("not-kenya")); assert.ok(there.ids.includes("clinics"), "what is open worldwide is open there");
  assert.deepEqual(ids(set, "internships").ids, ["intern"]);
  pass("a place leaves out what is not open to people there, and keeps what is open worldwide");

  const closest = ids(set, "grants for tfgbv"); assert.equal(closest.sure, false); assert.equal(closest.ids[0], "shelter", "the nearest subject comes first"); assert.deepEqual(ids(set, "asdfgh"), { ids: [], sure: false });
  assert.deepEqual(ids(set, "internships in marine biology"), { ids: ["intern"], sure: false }, "another internship is close"); assert.deepEqual(ids(set, "grants for volcanoes").ids, [], "any grant at all is not");
  assert.ok(ids(set, "shut", { openOnly: false }).ids.includes("shut")); assert.deepEqual(ids(set, "shut").ids, [], "a closed listing is not offered as open");
  pass("when nothing has all of it, the closest are shown and called that");

  // One difference at a time. The first of each pair must win, though it comes second in the file.
  const health2 = { theme: ["health"] }, wins = (query, better, worse, why) => assert.deepEqual(ids([worse, better], query).ids, [better.id, worse.id], why);
  wins("health grants", listing("ours", ngo, health2), listing("theirs", ngo, { ...health2, added_by: "government", deadline: day(9) }), "Posivio's own come before a government's");
  wins("health grants", listing("africa", { ...ngo, where: ["Africa"] }, health2), listing("anywhere", ngo, health2), "what people in Africa can apply for comes first"); wins("health grants", listing("anywhere", ngo, health2), listing("france", { ...ngo, where: ["France"] }, health2));
  wins("health grants", listing("open", ngo, health2), listing("waiting", ngo, { ...health2, status: "upcoming" }), "one that nobody can start on yet comes later"); wins("health grants", listing("open", ngo, health2), listing("Health fund", ngo, { ...health2, status: "upcoming" }), "even with a better name");
  wins("health grants", listing("clinic", ngo, health2), listing("trial", { who: ["nonprofit", "researcher"], where: ["Worldwide"], research: true }, health2), "money for research comes later for everyone else");
  wins("health grants for researchers", listing("lab", { who: ["researcher"], where: ["Worldwide"], research: true }, health2), listing("prize", { who: ["researcher"], where: ["Worldwide"] }, health2), "a researcher sees research first");
  assert.equal(ids([listing("Animal health", ngo, { theme: ["food"] }), listing("doctors", ngo, health2)], "health").ids[0], "doctors", "a name does not beat what a grant is about");
  wins("grants for women", listing("fund", { ...ngo, only: ["women"] }), listing("mention", ngo, { description: "Women and men can apply." }), "a fund only for women comes first for women");
  wins("health futures fund", listing("Health Futures Fund", { who: ["researcher"], where: ["France"], research: true }, { type: "other" }), listing("Futures for health fund, a fund", ngo, health2), "a funder's own name wins");
  const near = ids([listing("closed", ngo, { status: "closed", description: "Ends domestic violence." }), listing("far", ngo, health2), listing("women", ngo, { description: "For girls." }), listing("violence", ngo, { description: "Ends domestic violence." })], "tfgbv", { openOnly: false }); assert.deepEqual(near, { ids: ["violence", "women"], sure: false }, "the closest leave out what is closed, and what has nothing to do with it");
  assert.equal(ids([listing("mentions", { who: ["student"], where: ["Worldwide"] }, { description: "Marine biology, with some scholarships." }), listing("course", { who: ["student"], where: ["Worldwide"] }, { type: "fellowship" })], "scholarships in marine biology for women").ids[0], "course", "a scholarship comes before a grant that mentions one");
  assert.deepEqual(ids([listing("schools", ngo, { theme: ["education"] }), listing("both", ngo, { theme: ["education"], description: "Ends domestic violence." })], "tfgbv education").ids, ["both"], "the closest are the closest, not all that share a word");
  pass("what fits better comes first");

  const work = [listing("a-uganda", { who: ["nonprofit"], where: ["Uganda", "Africa"], work: "Uganda" }, { theme: ["health"] }), listing("b-any", { who: ["nonprofit"], where: ["Africa"] }, { theme: ["health"] })];
  assert.deepEqual(ids(work, "health grants in Kenya").ids, ["b-any", "a-uganda"]); assert.deepEqual(ids(work, "health grants in Uganda").ids, ["a-uganda", "b-any"]);
  pass("work in one country comes first for that country, and lower for the others");
}

{
  // The real listings. These are the searches that used to fail.
  const top = (query, n = 6) => ids(real, query).ids.slice(0, n), hits = (query, ...wanted) => { const found = top(query); for (const id of wanted) assert.ok(found.includes(id), `"${query}" should find ${id}, not only ${found}`); };
  hits("grants for tfgbv", "african-womens-development-fund", "urgent-action-fund-africa", "front-line-defenders-protection-grants"); hits("gender based violence", "amplifychange-network-grant", "svri-early-career-research-fellowships-2027");
  hits("grants in health", "amplifychange-network-grant"); hits("internships", "who-internship-programme", "unicef-internship-programme", "african-union-internship-programme"); hits("grants for nonprofits in Uganda", "eu-women-and-girls-uganda"); hits("peace building ethiopia", "eu-peace-justice-gender-ethiopia");
  for (const { place } of PLACES.filter((p) => p.groups.includes("Africa"))) assert.ok(ids(real, `grants for nonprofits in ${place}`).ids.length > 5, place);
  for (const o of real) { const found = ids(real, o.title, { openOnly: false }).ids.slice(0, 3); assert.ok(found.includes(o.id) || found.some((id) => real.find((x) => x.id === id).title === o.title), `its own title should find ${o.id}, not ${found}`); }
  pass(`the real listings answer real searches, and each of the ${real.length} is found by its own title`);
}

{
  const pairs = real.map((o) => ({ o, name: asWords(o.title), about: ideasIn(o.title) })); assert.ok(pairs.every((p) => Array.isArray(p.about)));
  for (const odd of ["(", "[a-z]+", "\\", "  ", "$&", "a".repeat(5000), "грант", "منحة", "🎉", "n".repeat(80).split("").join(" ")]) assert.doesNotThrow(() => lookUp([], odd, WHERE, day(0)), odd.slice(0, 20));
  const start = performance.now(); ids(real, `${"health grants for ngos in kenya ".repeat(50_000)}`); assert.ok(performance.now() - start < 1500, "a very long search must not hold up the server");
  pass("odd and very long searches are safe");
}
