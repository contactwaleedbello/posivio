// Tests which listings fit which answers, on made-up listings and on every real one. Run with `npm test`.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { copy } from "../lib/copy.mjs";
import { GROUPS, KNOWN, PLACES } from "../lib/places.mjs";

const website = join(dirname(fileURLToPath(import.meta.url)), ".."), read = (file) => readFileSync(join(website, file), "utf8");
const { matches } = new Function(`${read("scripts/match.js")}; return { matches };`)();
process.chdir(website);
const { FIT, TOPICS, fitOf } = await import("../lib/register.js");

const today = "2027-01-10", groupsOf = (place) => PLACES.find((p) => p.place === place)?.groups ?? [];
const you = (more = {}) => ({ who: "person", place: "Kenya", topics: [], want: "any", only: [], ...more, groups: groupsOf("place" in more ? more.place : "Kenya") });
const listing = (id, more = {}) => ({ id, who: ["person"], where: ["Worldwide"], not: [], only: [], topics: ["health"], type: "grant", funder: id, checked: true, ...more });
const ids = (listings, answers) => matches(listings, answers, today).map((m) => m.l.id);
// Three that always fit, so a listing that misses one wish does not slip in.
const filler = (more) => ["a", "b", "c"].map((id) => listing(id, more));

test("a listing that says no to someone is never shown to them", () => {
  const no = { who: { who: ["nonprofit"] }, place: { where: ["Ghana"] }, group: { where: ["Latin America and the Caribbean"] }, not: { not: ["Kenya"] }, "not the group": { not: ["Africa"] }, women: { only: ["women"] }, "both rules": { only: ["women", "under-35"] } };
  for (const [what, more] of Object.entries(no)) assert.deepEqual(ids([listing("x", more)], you(what === "both rules" ? { only: ["women"] } : {})), [], what);
  assert.deepEqual(ids([listing("x", { who: ["student"] })], you()), [], "a student's grant is not for everyone");
});

test("a listing that says yes, or says nothing, is shown", () => {
  const yes = { country: { where: ["Kenya", "Ghana"] }, group: { where: ["Africa"] }, commonwealth: { where: ["Commonwealth"] }, "no who": { who: [] }, "no where": { where: [] } };
  for (const [what, more] of Object.entries(yes)) assert.deepEqual(ids([listing("x", more)], you()), ["x"], what);
  for (const who of ["student", "researcher"]) assert.deepEqual(ids([listing("x")], you({ who })), ["x"], `a ${who} is a person too`);
  assert.deepEqual(ids([listing("x", { only: ["women"] })], you({ only: ["women", "under-35"] })), ["x"]);
  assert.deepEqual(ids([listing("x", { where: ["United Kingdom"] }), listing("y", { where: ["Scotland"] })], you({ place: "Wales" })), ["x"], "Wales is in the United Kingdom and not in Scotland");
  assert.equal(ids([listing("x"), listing("y", { where: ["Ghana"] })], you({ place: "", who: "" })).length, 2, "an empty answer leaves nothing out");
});

test("the closest fit comes first", () => {
  const first = (best, rest, answers) => assert.equal(ids([listing("rest", rest), listing("best", best)], answers)[0], "best", JSON.stringify([best, rest]));
  first({ where: ["Kenya"] }, { where: ["Africa"] }, you()); first({ where: ["Africa"] }, { where: ["Worldwide"] }, you()); first({}, { where: [] }, you()); first({}, { who: [] }, you());
  first({ who: ["student"] }, { who: ["person"] }, you({ who: "student" })); first({ only: ["women"] }, {}, you({ only: ["women"] })); first({}, { who: ["person", "researcher"] }, you());
  first({}, { checked: false }, you()); first({}, { soon: true }, you()); first({ where: ["Kenya"] }, { where: ["Kenya"], region: "Nairobi" }, you()); first({ topics: ["food", "health"] }, { topics: ["health", "food"] }, you({ topics: ["food"] }));
  first({ end: "2027-02-01" }, { end: "2027-06-01" }, you()); first({ end: "2027-06-01" }, {}, you()); first({ end: "2027-02-01" }, { end: "2027-01-11" }, you());
});

test("one funder does not fill the page", () => {
  const many = Array.from({ length: 5 }, (_, i) => listing(`big-${i}`, { funder: "Big", end: "2027-02-01" }));
  assert.equal(new Set(matches([...many, ...filler({ where: ["Worldwide"] })], you(), today).slice(0, 3).map((m) => m.l.funder)).size, 3);
});

test("wishes are kept while 3 listings meet them, and near misses are marked", () => {
  const off = [listing("other topic", { topics: ["arts"] }), listing("other type", { type: "event" })], answers = you({ topics: ["health"], want: "money" });
  assert.deepEqual(ids([...off, ...filler()], answers).sort(), ["a", "b", "c"]);
  const few = matches([...off, listing("a")], answers, today);
  assert.deepEqual(few.map((m) => [m.l.id === "a", m.misses]), [[true, 0], [false, 1], [false, 1]]);
  assert.equal(matches([...off, listing("a"), listing("no", { where: ["Ghana"] })], answers, today).some((m) => m.l.id === "no"), false, "a near miss is still open to them");
  assert.deepEqual(ids([], answers), []);
});

test("no real listing is shown to someone it turns away", () => {
  const listings = JSON.parse(readFileSync(join(website, "../data/opportunities.json"), "utf8")).opportunities.map((o) => ({ id: o.id, type: o.type, funder: o.organization, end: o.deadline, ...fitOf(o) }));
  let shown = 0;
  for (const who of FIT.who) for (const place of ["Kenya", "Nigeria", "South Africa", "Scotland", "England", "United States", "Brazil", "India", "Ukraine", "Switzerland"]) for (const want of ["money", "study", "training"]) for (const only of [[], ["women"], ["women", "under-35"]]) {
    const here = [place, ...groupsOf(place), "Worldwide"], as = { student: ["student", "person"], researcher: ["researcher", "person"] }[who] ?? [who];
    for (const { l } of matches(listings, you({ who, place, want, only, topics: ["education"] }), today)) {
      shown++;
      assert.ok(!l.who.length || l.who.some((w) => as.includes(w)), `${l.id} is not for a ${who}`);
      assert.ok(!l.where.length || l.where.some((p) => here.includes(p)), `${l.id} is not open in ${place}`);
      assert.ok(!l.not.some((p) => here.includes(p)) && l.only.every((r) => only.includes(r)), `${l.id} turns away ${who}, ${place}, ${only}`);
    }
  }
  assert.ok(shown > 1000, `only ${shown} matches`);
});

test("the questions, the listings and the reasons use the same words", () => {
  const values = (answers) => answers.flatMap(([value]) => value.split("|")).sort();
  assert.deepEqual(values(copy.whoAnswers), [...FIT.who].sort()); assert.deepEqual(values(copy.topicsAnswers), [...TOPICS].sort()); assert.deepEqual(values(copy.onlyAnswers), [...FIT.only].sort());
  for (const words of [copy.forWho, copy.forWomen, copy.forYoung]) assert.deepEqual(Object.keys(words).sort(), [...FIT.who].sort());
  const names = PLACES.map((p) => p.place); assert.equal(new Set(names).size, names.length);
  for (const [group, members] of Object.entries(GROUPS)) for (const place of members) assert.ok(names.includes(place), `${group} has ${place}, which nobody can choose`);
  assert.ok(!KNOWN.has(""));
});
