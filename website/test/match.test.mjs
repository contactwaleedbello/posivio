// Tests which listings fit which answers, on made-up listings and on every real one. Run with `npm test`.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { copy } from "../lib/copy.mjs";
import { FIT, fitOf, GROUPS, KNOWN, PLACES, TOPICS } from "../lib/fit.mjs";
import { matches, reason } from "../scripts/match.js";

const website = join(dirname(fileURLToPath(import.meta.url)), "..");

const today = "2027-01-10", groupsOf = (place) => PLACES.find((p) => p.place === place)?.groups ?? [];
const you = (more = {}) => ({ who: "person", place: "Kenya", topics: [], want: "any", only: [], ...more, groups: groupsOf("place" in more ? more.place : "Kenya") });
const listing = (id, more = {}) => ({ id, who: ["person"], where: ["Worldwide"], not: [], only: [], topics: ["health"], type: "grant", funder: id, checked: true, team: "", lead: [], ...more });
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

test("a grant that takes a team says so, and says when someone can only join it", () => {
  const why = (more, answers = {}) => { const [m] = matches([listing("x", { who: ["nonprofit", "researcher"], ...more })], you({ who: "nonprofit", ...answers }), today); return reason(m, copy); };
  for (const [team, says] of Object.entries(copy.fitsTeam)) assert.equal(why({ team }), `For nonprofits, anywhere. ${says}`);
  assert.equal(why({ team: "abroad", lead: ["European Union"] }), `For nonprofits, anywhere. ${copy.fitsJoin}`); assert.equal(why({ team: "abroad", lead: ["European Union", "Sub-Saharan Africa"] }), `For nonprofits, anywhere. ${copy.fitsTeam.abroad}`);
  assert.ok(why({ team: "abroad", lead: ["European Union"] }, { place: "Germany" }).endsWith(copy.fitsTeam.abroad)); assert.ok(why({ team: "abroad", lead: ["European Union"] }, { place: "" }).endsWith(copy.fitsTeam.abroad), "nobody has said where they are");
  assert.ok(why({ team: "abroad", lead: ["researcher"] }).endsWith(copy.fitsJoin)); assert.ok(why({ team: "abroad", lead: ["researcher"] }, { who: "researcher" }).endsWith(copy.fitsTeam.abroad)); assert.ok(why({ team: "abroad", lead: ["researcher", "European Union"] }, { who: "researcher" }).endsWith(copy.fitsJoin), "both the kind and the place count");
  const order = (a, b) => assert.equal(ids([listing("rest", b), listing("best", a)], you())[0], "best"); order({}, { team: "any" }); order({ team: "abroad" }, { team: "abroad", lead: ["Germany"] });
});

test("work in another country, and a partner needed only from outside, are said", () => {
  const uganda = listing("x", { who: ["nonprofit"], where: ["Uganda", "Africa"], team: "local", work: "Uganda" }), say = (place) => reason(matches([uganda], you({ who: "nonprofit", place }), today)[0], copy);
  assert.equal(say("Uganda"), "For nonprofits in Uganda."); assert.equal(say("Kenya"), `For nonprofits in Africa. ${copy.fitsWork.replace("{place}", "Uganda")} ${copy.fitsTeam.local}`);
  assert.deepEqual(ids([uganda, listing("home", { who: ["nonprofit"], where: ["Africa"] })], you({ who: "nonprofit" })), ["home", "x"], "work at home comes first");
});

test("a place has the groups it belongs to", () => {
  assert.equal(GROUPS["European Union"].length, 27); for (const [place, group, is] of [["Germany", "European Union", true], ["Norway", "European Union", false], ["England", "European Union", false], ["Kenya", "Sub-Saharan Africa", true], ["Egypt", "Sub-Saharan Africa", false], ["Sudan", "Sub-Saharan Africa", true]]) assert.equal(groupsOf(place).includes(group), is, `${place}, ${group}`);
  assert.equal(GROUPS.Africa.length - GROUPS["Sub-Saharan Africa"].length, 5); assert.equal(reason(matches([listing("x", { where: ["European Union"] })], you({ place: "Germany" }), today)[0], copy), "For individuals in the European Union.");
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
