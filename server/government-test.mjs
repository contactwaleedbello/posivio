// Tests the daily list of open government grants: what is kept, what is left out, and what happens when a site fails.
// Nothing here asks a real site. Run: npm run build && node government-test.mjs
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { callsIn, RULES } from "./build/europe.js";
import { FIT } from "./build/fit.js";
import { GovernmentGrants } from "./build/government.js";
import { brief } from "./build/more.js";
import { registerReadTools } from "./build/read-tools.js";
import { say } from "./build/words.js";

const here = path.dirname(fileURLToPath(import.meta.url)), read = (file) => readFileSync(path.join(here, "..", file), "utf8");
const pass = (what) => console.log(`ok - ${what}`), DAY = 864e5, day = (n = 0) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
const usDay = (n) => new Date(Date.now() + n * DAY).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric", timeZone: "UTC" }) + " 12:00:00 AM EST";
let log = []; console.error = (...words) => log.push(words.join(" ")); // the server's own log

assert.equal(read("server/src/records.ts"), read("collector/src/records.ts"), "Copy collector/src/records.ts to server/src/records.ts");
pass("the server and the collector read official records by the same rules");

// ---------------------------------------------------------------- Three made-up sites
const ids = (...list) => list.map((id) => ({ id }));
const ABROAD = "Regional Organizations;Non-domestic (non-U.S.) Entities (Foreign Organizations)";
const us = (title, more = {}, agencyName = "Agency of Rivers", agencyCode = "DOI-X") => ({ opportunityTitle: title, synopsis: { agencyCode, agencyDetails: { agencyName }, applicantTypes: ids("12"), fundingActivityCategories: ids("HL"), synopsisDesc: "<p>Clinics by the river.</p>", postingDate: usDay(-10), responseDate: usDay(40), awardCeiling: "50000", ...more } });
const records = {
  1: us("River Clinics &ndash; Fund", { applicantEligibilityDesc: ABROAD }),
  2: us("Lake Clinics", { applicantEligibilityDesc: `${ABROAD}. Non-domestic (non-U.S.) Entities (Foreign Organizations) are not eligible to apply.` }),
  3: us("Clinics in Morocco", {}, "U.S. Mission to Morocco", "DOS-MAR"),
  4: us("Clinic Trials (R01)", { applicantTypes: ids("12", "06"), applicantEligibilityDesc: ABROAD }, "National Institutes of Health", "HHS-NIH11"),
  10: us("No date", { responseDate: undefined }),
  11: us("Fake date", { responseDate: "Jan 01, 2099 12:00:00 AM EST" }),
  12: us("Not said who", { applicantTypes: ids("25") }),
  24: us("Open abroad, but not said to whom", { applicantTypes: ids("25"), applicantEligibilityDesc: ABROAD }),
  25: us("A test entry", {}, "IV&V Test Agency"),
  13: us("Open to any type", { applicantTypes: ids("99") }),
  14: us("Not said where", { applicantEligibilityDesc: "Some may be issued jointly with a non-U.S. organization" }),
  15: us("Limited Competition: Renewal"),
  16: us("Single Source: One Center"),
  17: us("Supplements to Existing Grants"),
  18: us("Members", { synopsisDesc: "Grants are open and available only to the university members." }),
  19: us("IVV-FT-OPP-1", {}, "IV&V Test Agency"),
  20: us("Not open yet", { postingDate: usDay(5) }),
  21: us("Has closed", { responseDate: usDay(-2) }),
  22: { opportunityTitle: "A forecast", forecast: { applicantTypes: ids("12") } },
  23: us("Kirschstein Fellowship (NRSA)", { applicantEligibilityDesc: ABROAD }),
};
const KEPT = ["River Clinics – Fund", "Lake Clinics", "Clinics in Morocco", "Clinic Trials (R01)", "Kirschstein Fellowship (NRSA)"];
const uk = (label, more = {}) => ({ label, grantName: label.replaceAll("-", " "), grantShortDescription: "For health clinics. ", grantFunder: "Office for Clinics", grantApplicantType: ["Non-profit"], grantLocation: ["Scotland"], grantApplicationOpenDate: `${day(-9)}T00:00`, grantApplicationCloseDate: `${day(30)}T12:00`, grantMinimumAwardDisplay: "£1", grantMaximumAwardDisplay: "£9,000", grantEligibilityTab: { content: [{ value: "Charities can apply." }] }, ...more });
const ukGrants = [uk("glen-clinics"), uk("no-place", { grantLocation: ["International"] }), ...Array.from({ length: 11 }, (_, i) => uk(`more-${i}`))];
const page = (props) => `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: props } })}</script>`;

// The EU's calls. Each id is one that a rule in europe.ts knows, unless its name says otherwise.
const at = (n) => Date.parse(day(n)) + 17 * 36e5, RIA = "HORIZON-RIA HORIZON Research and Innovation Actions";
const eu = (id, title, { due = [40], opened = -5, kind = "ERASMUS-LS", min = 0, max = 0, model = "single-stage", conditions = "", ...inList } = {}) => ({
  inList: { type: 1, identifier: id, title, deadlineDatesLong: due.map(at), status: { abbreviation: "Open" }, actions: [{ types: [{ typeOfAction: kind }] }], ...inList },
  record: { TopicDetails: { identifier: id, title, description: "<p>Objective: Clinics &amp; youth. New digital technologies.</p>", conditions, frameworkProgramme: { description: "Erasmus+ (E+)" }, actions: [{ types: [kind].flat().map((typeOfAction) => ({ typeOfAction })), plannedOpeningDate: at(opened), deadlineDates: due.map(at) }],
    budgetOverviewJSONItem: { budgetTopicActionMap: { 1: [{ action: "OTHER-CALL - x", maxContribution: 9 }, { action: `${id} - x`, minContribution: min, maxContribution: max, deadlineModel: model }] } } } },
});
const NARROW = "3. Other Eligibility Conditions Participation is limited to legal entities established in Member States. 4. Financial and operational capacity";
const euCalls = [
  eu("ERASMUS-YOUTH-2027-CB-SSA", 'Youth "po}wer" {now} \\ in Côte d’Ivoire'), eu("ERASMUS-JMO-2027-HEI-TCH-RSCH-MODULE", "ERASMUS-JMO-CODE"), eu("CREA-MEDIA-2027-FEST", "Festivals of science", { due: [-30, 20, 90], model: "multiple cut-off" }),
  eu("HORIZON-CL5-2027-02-D1-01", "Rivers (RIA)", { kind: RIA, min: 2e6, max: 4e6, conditions: "3. Other Eligibility Conditions described in Annex B. 4. Financial" }), eu("ERC-2027-COG", "ERC Consolidator Grant", { kind: "ERC" }),
  eu("HORIZON-CL5-2027-02-D1-02", "Only some countries", { kind: RIA, conditions: NARROW }), eu("HORIZON-CL5-2027-02-D1-03", "Not a research project", { kind: [RIA, "HORIZON-CSA HORIZON Coordination"] }),
  eu("HORIZON-CL5-2027-02-D1-04-two-stage", "First stage is over", { kind: RIA, due: [-3, 90], model: "two-stage" }), eu("ERASMUS-SPORT-2027-SSCP", "Not open yet, in its own record", { opened: 5 }),
  eu("ERASMUS-SPORT-2027-CB", "Not open yet", { status: { abbreviation: "Forthcoming" }, callTitle: "Open" }), eu("CREA-CULT-2027-LIT", "A contract", { type: 0 }), eu("NEW-2031-THING", "Nobody has read its rulebook"), eu("EDF-2027-X", "Defence"),
];
const EU_KEPT = ["ERC Consolidator Grant", "Festivals of science", "Jean Monnet Modules: a short course on the European Union", "Rivers", 'Youth "po}wer" {now} \\ in Côte d’Ivoire'];
const euFile = () => Buffer.from(JSON.stringify({ fundingData: { "a {": 1, GrantTenderObj: euCalls.map((c) => c.inList) } }));
async function* pieces(file, size) { for (let i = 0; i < file.length; i += size) yield Uint8Array.from(file.subarray(i, i + size)); }
const openFile = async (url) => { asked.push("eu list"); if (broken(url)) throw new Error("HTTP 503"); const file = euFile(); return pieces(cut ? file.subarray(0, -200) : file, 7); };

let asked = [], broken = () => false, cut = false;
const ask = async (url, body) => {
  asked.push(body?.opportunityId ? `us ${body.opportunityId}` : url.replace(/^https:\/\/[^/]+/, ""));
  if (broken(url, body)) throw new Error("HTTP 503");
  if (url.endsWith("/search2")) return JSON.stringify({ data: { oppHits: Object.entries(records).map(([id, r]) => ({ id, title: r.opportunityTitle, openDate: "", closeDate: r.synopsis?.responseDate })) } });
  if (url.endsWith("/fetchOpportunity")) return JSON.stringify({ data: records[body.opportunityId] });
  if (url.includes("/topicDetails/")) { const id = url.match(/topicDetails\/(.+)\.json$/)[1]; assert.equal(id, id.toLowerCase()); return JSON.stringify(euCalls.find((c) => c.inList.identifier.toLowerCase() === id).record); }
  const n = +(url.match(/\?page=(\d+)/)?.[1] ?? 0);
  return n ? page({ totalGrants: ukGrants.length, searchResult: ukGrants.slice(n * 10 - 10, n * 10) }) : page({ grantDetail: { fields: ukGrants.find((g) => url.endsWith(`/${g.label}`)) } });
};
const folder = mkdtempSync(path.join(tmpdir(), "posivio-government-")), file = path.join(folder, "government.json");
const start = () => new GovernmentGrants(folder, ask, 0, openFile), edit = (change) => { const lists = JSON.parse(readFileSync(file, "utf8")); change(lists); writeFileSync(file, JSON.stringify(lists)); };
const usTitles = (g) => g.besides([]).filter((o) => o.id.startsWith("grants-gov-")).map((o) => o.title).sort();

const euTitles = (g) => g.besides([]).filter((o) => o.id.startsWith("eu-")).map((o) => o.title).sort();

// ---------------------------------------------------------------- The EU's list and its rules
for (const size of [1, 7, 1000, 1e6]) { const found = []; for await (const text of callsIn(pieces(euFile(), size))) found.push(JSON.parse(text.toString()).title ?? "x"); assert.deepEqual(found, euCalls.map((c) => c.inList.title), `in pieces of ${size}`); }
await assert.rejects(async () => { for await (const _ of callsIn(pieces(euFile().subarray(0, -9), 7))); }, /cut short/);
pass("the EU's list is read piece by piece, wherever it is cut, and half a list is a fault");
for (const { call, who, where, not = [], lead = [], team, note } of RULES) {
  assert.ok(who.length && where.length && note.length > 10 && who.every((w) => FIT.who.includes(w)), String(call)); assert.ok(team || !lead.length, `${call} says who may lead, but no team`);
  assert.deepEqual([...where, ...not].filter((place) => !FIT.where.includes(place)), [], `${call} names a place that nobody can choose`); assert.deepEqual(lead.filter((x) => !where.includes(x) && !who.includes(x)), [], `${call}: only those who can apply can lead`);
  assert.match(call.source, /20\d\d|202\[/, `${call} must name its year, because rulebooks change`);
}
pass("every EU rule uses known words and is for calls of one year");

// ---------------------------------------------------------------- What is kept
let g = start(); assert.deepEqual([g.besides([]), g.date], [[], undefined]);
await g.read();
assert.deepEqual(usTitles(g), [...KEPT].sort());
assert.equal(g.besides([]).filter((o) => o.id.startsWith("find-a-grant-")).length, 12, "both UK pages are read, and a grant with no place is left out");
assert.equal(g.date, day());
assert.deepEqual(euTitles(g), EU_KEPT); assert.deepEqual(log.filter((line) => line.includes("no rule")), ["EU Funding Portal: 1 open calls have no rule in europe.ts: NEW-2031-THING"], "the log names the calls that someone must read about");
pass("a grant is kept only when its record says who, where and by when, and newcomers can apply");

const by = (title) => g.besides([]).find((o) => o.title === title);
const river = by("River Clinics – Fund");
assert.deepEqual([river.organization, river.description, river.deadline, river.funding_amount, river.application_link, river.scope, river.fit], ["Agency of Rivers", "Clinics by the river.", day(40), "Up to $50,000", "https://www.grants.gov/search-results-detail/1", "global", { who: ["nonprofit"], where: ["Worldwide"] }]);
assert.deepEqual(by("Lake Clinics").fit.where, ["United States"]); assert.deepEqual(by("Clinics in Morocco").fit.where, ["Morocco"]);
assert.equal(by("Clinic Trials (R01)").fit.research, true); assert.deepEqual([by("Kirschstein Fellowship (NRSA)").fit.where, by("Kirschstein Fellowship (NRSA)").type], [["United States"], "fellowship"]);
assert.deepEqual([by("glen clinics").country, by("glen clinics").funding_amount, by("glen clinics").application_link], ["Scotland", "£1 to £9,000", "https://find-government-grants.service.gov.uk/grants/glen-clinics"]);
const youth = by(EU_KEPT.at(-1)), module = by("Jean Monnet Modules: a short course on the European Union");
assert.deepEqual([youth.organization, youth.description, youth.deadline, youth.funding_amount, youth.application_link, youth.theme], ["EU Erasmus+", "Clinics & youth. New digital technologies.", day(40), "Up to €450,000", "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/opportunities/topic-details/ERASMUS-YOUTH-2027-CB-SSA", ["education"]]);
assert.deepEqual([youth.fit.who, youth.fit.team, youth.fit.where.includes("Sub-Saharan Africa"), youth.fit.lead.includes("Sub-Saharan Africa"), youth.fit.lead.includes("European Union")], [["nonprofit", "public"], "abroad", true, false, true]);
assert.deepEqual([module.fit, module.scope], [{ who: ["researcher"], where: ["Worldwide"], not_where: ["Belarus", "Russia"] }, "global"]);
assert.deepEqual([by("Rivers").funding_amount, by("Rivers").fit.research, by("Festivals of science").deadline, by("ERC Consolidator Grant").fit.team], ["€2,000,000 to €4,000,000", true, day(20), "host"]);
assert.deepEqual([by("Festivals of science").theme, by("Rivers").tags, youth.tags], [["arts", "science"], ["Europe", "EU"], ["Europe", "EU", "Africa"]], "a passing word is not a subject, and a research call is not made for Africa");
assert.match(JSON.parse(readFileSync(file, "utf8"))["EU Funding Portal"].grants["CREA-MEDIA-2027-FEST"].key, new RegExp(`^[\\da-f]{8}\\|Festivals of science\\|${at(20)}\\|${at(90)}$`), "it is read again when a rule changes, or when a date passes");
assert.ok(!g.besides([{ application_link: river.application_link }]).some((o) => o.id === river.id));
pass("each becomes a listing with its own facts, and one that Posivio already has is not repeated");

const shown = brief(river);
assert.deepEqual([shown.title, shown.on, shown.until, shown.who, shown.where, shown.topics], ["River Clinics – Fund", "Grants.gov", day(40), "nonprofit", "Worldwide", "health"]);
const seen = brief(youth); assert.deepEqual([seen.on, seen.who, seen.team, seen.lead.split("|").includes("European Union"), seen.text], ["EU Funding Portal", "nonprofit|public", "abroad", true, "grant  Europe EU Africa education".replace("  ", " ")]);
assert.ok(!JSON.stringify(g.besides([]).map(brief)).includes("null"));

// ---------------------------------------------------------------- Reading again
asked = []; await g.read(); assert.deepEqual(asked, [], "a list is read once a day");
asked = []; g = start(); assert.deepEqual(usTitles(g), [...KEPT].sort(), "a restart keeps the lists"); await g.read(); assert.deepEqual(asked, []);
const due = () => edit((lists) => { for (const list of Object.values(lists)) list.at -= DAY; });
due(); records[2].opportunityTitle = "Lake Clinics, second round"; delete records[3]; asked = []; g = start(); await g.read();
assert.deepEqual(asked.filter((a) => a.startsWith("us ")), ["us 2"], "only a changed grant is read again"); assert.deepEqual(asked.filter((a) => /^eu|topicDetails/.test(a)), ["eu list"], "no EU call has changed"); assert.ok(by("Lake Clinics, second round") && !by("Lake Clinics") && !by("Clinics in Morocco"));
edit((lists) => { for (const list of Object.values(lists)) { list.at -= DAY; for (const kept of Object.values(list.grants)) kept.at -= 8 * DAY; } }); asked = []; g = start(); await g.read();
assert.equal(asked.filter((a) => a.startsWith("us ")).length, Object.keys(records).length, "after a week each is read again");
pass("a restart keeps the lists, and only what changed is read again");

// ---------------------------------------------------------------- When a site fails
const before = usTitles(g);
due(); broken = (url) => url.includes("grants.gov"); g = start(); await g.read(); assert.deepEqual(usTitles(g), before, "a site that is down keeps yesterday's list");
broken = () => false; due(); cut = true; g = start(); await g.read(); cut = false; assert.deepEqual(euTitles(g), [...EU_KEPT], "half a list is not news");
const real = { ...records }; for (const id of Object.keys(records)) delete records[id]; g = start(); await g.read(); assert.deepEqual(usTitles(g), before, "an empty list is a fault, not news"); Object.assign(records, real);
broken = (_, body) => body?.opportunityId === 1; records[1].opportunityTitle = "River Clinics, new name"; g = start(); await g.read(); assert.ok(!by("River Clinics, new name") && by("Lake Clinics, second round"), "one grant that cannot be read does not stop the rest");
broken = () => false; due(); g = start(); await g.read(); assert.ok(by("River Clinics, new name"), "it is read the next day");
edit((lists) => { lists["Grants.gov"].at -= 5 * DAY; }); broken = () => true; g = start(); await g.read(); assert.deepEqual(usTitles(g), [], "a list that is five days old is not shown"); assert.ok(g.besides([]).length);
broken = () => false; g = start(); await g.read(); edit((lists) => { lists["Grants.gov"].grants[1].grant.deadline = day(-1); }); g = start(); assert.ok(!by("River Clinics, new name"), "a grant leaves the list the day after its deadline");
pass("a site that fails, sends nothing or stays away never empties or ages the list unseen");

// ---------------------------------------------------------------- In an assistant
g = start();
const own = JSON.parse(read("data/opportunities.json")).opportunities;
const server = new McpServer({ name: "t", version: "0" }), client = new Client({ name: "t", version: "0" }), [a, b] = InMemoryTransport.createLinkedPair();
registerReadTools(server, () => [...own, ...g.besides(own)]); await Promise.all([server.connect(a), client.connect(b)]);
const call = async (name, args) => (await client.callTool({ name, arguments: args })).content[0].text;
const match = await call("find_matches", { who: "nonprofit", country: "Scotland", topics: ["health"], limit: 25 });
assert.match(match, /glen clinics\n    id: find-a-grant-glen-clinics[\s\S]*?fits: For nonprofits in Scotland\./); assert.ok(match.includes(say("C-08", { readDate: day() }))); assert.match(match, new RegExp(`\\d+ of its own, and ${g.besides(own).length} read on ${day()} from Grants.gov`));
assert.match(await call("find_matches", { who: "nonprofit", country: "Kenya", topics: ["health"], limit: 25 }), /Clinic Trials \(R01\)[\s\S]*?fits: For nonprofits, anywhere\. Mostly for research projects\./);
assert.doesNotMatch(await call("find_matches", { who: "nonprofit", country: "Kenya", topics: ["health"], limit: 25 }), /Lake Clinics|glen clinics|Kirschstein/);
const youthIn = (country) => call("find_matches", { who: "nonprofit", country, topics: ["education"], limit: 25 });
assert.match(await youthIn("Kenya"), /id: eu-erasmus-youth-2027-cb-ssa[\s\S]*?fits: For nonprofits in Sub-Saharan Africa\. You can join a team, but not lead it\./); assert.match(await youthIn("Germany"), /id: eu-erasmus-youth-2027-cb-ssa[\s\S]*?fits: For nonprofits in the European Union\. You'll need partners in other countries\./);
assert.doesNotMatch(await youthIn("India"), /cb-ssa/); assert.match(await call("find_matches", { who: "researcher", country: "Nigeria", limit: 25 }), /eu-erasmus-jmo[\s\S]*?fits: For researchers, anywhere\.|eu-erasmus-jmo[\s\S]*?fits: For researchers outside Belarus and Russia\./);
assert.match(await call("get_opportunity", { opportunity_id: "eu-erasmus-youth-2027-cb-ssa" }), /Scope: some countries[\s\S]*Needs at least 4 organisations[\s\S]*For nonprofits, public bodies[\s\S]*Open in: European Union, Iceland/);
const search = await call("search_opportunities", { query: "clinics", limit: 25 }); assert.match(search, /Lake Clinics/);
const first = await call("search_opportunities", { type: "grant", limit: 25 }); assert.doesNotMatch(first, /id: (?:grants-gov|find-a-grant|eu)-/, "Posivio's own listings come first");
assert.match(await call("get_opportunity", { opportunity_id: "find-a-grant-glen-clinics" }), /Office for Clinics[\s\S]*Nobody at Posivio has checked it/);
await client.close(); rmSync(folder, { recursive: true });
pass("an assistant finds them, says why they fit, and says that nobody at Posivio has checked them");
console.log("\nAll government grant tests passed.");
