// Run `npm run build` first. No network: the two official sites are imitated with the shapes they send.
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildOpportunity, splitSentences } from "./build/normalize.js";
import { applyFacts, moveToRecord, pickRecord, sameAmount, sameGrant } from "./build/check.js";
import { fillGaps, forResearchers, fromAbroad, topicsIn, ukClosingDay, ukFacts, ukWhere, usFacts, usReader } from "./build/records.js";
import { nameKey } from "./build/merge.js";
import { skipped } from "./build/sources/rss.js";

const ukPage = (fields) => `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { grantDetail: { fields } } } })}</script>`;
const uk = { grantName: "Places grants ", grantMinimumAwardDisplay: "£1,000", grantMaximumAwardDisplay: "£1 million", grantApplicationOpenDate: "2026-04-01T00:01", grantApplicationCloseDate: "2027-04-01T00:00" };
const listing = { id: "places-grants", title: "Places grants", type: "grant", scope: "country", country: "England", theme: ["arts"], eligibility: ["Owners"], deadline: "2027-04-01", funding_amount: "From £1,000 to £1 million", application_link: "https://example.gov/x", status: "active" };
const now = "2026-12-24";

test("internships are collected and named as such, and jobs and lists are not", () => {
  for (const title of ["ECOWAS Internship Programme 2027", "Paid internships at the African Development Bank"]) { assert.equal(skipped(title), false, title); assert.equal(buildOpportunity({ title, link: "https://example.org/a", description: "A fellowship-style training course.", source: "https://example.org/" }).type, "internship", title); }
  for (const title of ["Hot jobs this week", "Graduate Trainee Programme", "Top 25+ internships for students"]) assert.equal(skipped(title), true, title);
  assert.equal(buildOpportunity({ title: "Media Fellowship", link: "https://example.org/b", description: "Not an internship.", source: "https://example.org/" }).type, "fellowship");
});

test("a UK grant that closes at midnight closes the day before, as its page shows", () => {
  assert.equal(ukClosingDay("2027-04-01T00:00"), "2027-03-31");
  assert.equal(ukClosingDay("2029-12-31T00:00+00:00"), "2029-12-30");
  assert.equal(ukClosingDay("2030-09-30T23:59+00:00"), "2030-09-30");
  assert.equal(ukClosingDay("2027-01-14T14:00"), "2027-01-14");
  assert.equal(ukClosingDay(undefined), null);
});

test("a wrong deadline is corrected and the check is dated", () => {
  const r = applyFacts(listing, ukFacts(ukPage(uk)), now);
  assert.equal(r.state, "corrected");
  assert.equal(r.listing.deadline, "2027-03-31");
  assert.equal(r.listing.funding_amount, "From £1,000 to £1 million");
  assert.deepEqual(r.listing.official_check, { date: now, source: listing.application_link, fields: ["deadline", "funding_amount"], opened: "2026-04-01" });
  assert.equal(applyFacts(r.listing, ukFacts(ukPage(uk)), now).state, "matched");
});

test("an amount the official page does not give is removed", () => {
  const r = applyFacts(listing, ukFacts(ukPage({ ...uk, grantMinimumAwardDisplay: "N/A", grantMaximumAwardDisplay: "N/A" })), now);
  assert.equal(r.listing.funding_amount, null);
});

test("amounts are compared by value, not wording", () => {
  assert.ok(sameAmount("Up to £520,000", "£1 to £520,000"));
  assert.ok(sameAmount("From £1 to £2 million", "£1 to £2 million"));
  assert.ok(sameAmount("Various", "Various"));
  assert.ok(!sameAmount("£1 to £2 million", "£1 to £2"));
  assert.ok(!sameAmount("£5,000 to £7,500", "£1,000 to £7,500"));
  assert.ok(!sameAmount(null, "Up to $5"));
  assert.ok(!sameAmount("~$300,000 (estimated)", "~$300,000 in total (estimated)"));
});

test("a closed listing that the official page still offers is opened again, and the reverse", () => {
  assert.equal(applyFacts({ ...listing, status: "closed", deadline: "2026-12-18" }, ukFacts(ukPage(uk)), now).listing.status, "active");
  assert.equal(applyFacts(listing, ukFacts(ukPage({ ...uk, grantApplicationCloseDate: "2026-12-20T12:00" })), now).listing.status, "closed");
});

test("a page about another grant confirms nothing and takes an old check away", () => {
  assert.ok(sameGrant("Eureka collaborative R D: Japan 2027", "Eureka collaborative R&D: Japan 2027 (Grant)"));
  const r = applyFacts({ ...listing, official_check: { date: "2026-11-01" } }, ukFacts(ukPage({ ...uk, grantName: "Rail grants" })), now);
  assert.equal(r.state, "unsure");
  assert.equal(r.listing.official_check, undefined);
  assert.equal(r.listing.deadline, listing.deadline);
});

test("Grants.gov: dates, amounts, forecasts and deadlines that vary", () => {
  const synopsis = { responseDate: "Feb 25, 2027 12:00:00 AM EST", postingDate: "Dec 14, 2026 12:00:00 AM EST", awardCeiling: "150000" };
  const { reader, ...facts } = usFacts({ opportunityTitle: "A", synopsis });
  assert.deepEqual(facts, { title: "A", deadline: "2027-02-25", funding: "Up to $150,000", opened: "2026-12-14", unsure: undefined, forecast: false });
  assert.deepEqual(reader, { who: [], where: [], topics: [], eligibility: [], research: false });
  assert.match(usFacts({ opportunityTitle: "A", synopsis: { ...synopsis, responseDateDesc: "Application deadlines vary by U.S. embassy" } }).unsure, /varies/);
  assert.match(usFacts({ opportunityTitle: "A", forecast: {} }).unsure, /forecast/);
});

test("a page without grant data is an error, never a match", () => {
  assert.throws(() => ukFacts("<html></html>"));
  assert.throws(() => usFacts(undefined));
});

test("a sentence is not cut after an abbreviation", () => {
  assert.deepEqual(splitSentences("The 50 states, Guam and the U.S. Virgin Islands can apply. Cities cannot; ask first"), ["The 50 states, Guam and the U.S. Virgin Islands can apply", "Cities cannot", "ask first"]);
  assert.deepEqual(splitSentences("See 15 C.F.R. 921.31 for rules, e.g. on land."), ["See 15 C.F.R. 921.31 for rules, e.g. on land."]);
});

const us = (applicantTypes, more = {}) => usReader({ opportunityTitle: "Clean rivers", synopsis: { applicantTypes: applicantTypes.map((id) => ({ id })), ...more } });

// Each notice is copied from a real record on Grants.gov.
test("applicants from other countries: yes only when the notice says yes", () => {
  const verdicts = {
    yes: [
      "Faith-based or Community-based Organizations;Regional Organizations;Non-domestic (non-U.S.) Entities (Foreign Institutions);Non-domestic (non-U.S.) components of U.S. Organizations;Foreign components, as defined in the NIH Grants Policy Statement.",
      "Foreign Organizations/International Collaborations:Non-domestic (non-U.S.) Entities (Foreign Organizations) are eligible to apply.",
      "Eligible applicants may be institutions of higher education, nonprofits, commercial organizations, international or foreign organizations or governments.",
      "Foreign Institutions of Higher Education, Foreign-Based Non-Governmental Organizations (NGOs)",
    ],
    no: [
      "Non-domestic (non-U.S.) Entities (Foreign Organizations); Regional Organizations. Non-domestic (non-U.S.) Entities (Foreign Organizations) are not eligible to apply.",
      "Non-domestic (non-U.S.) Entities (Foreign Organizations). Non-domestic (non-U.S.) Entities (Foreign Organizations) are not eligible to apply Non-domestic (non-U.S.) components of U.S. Organizations are eligible",
      "Individuals, foreign entities, and sole proprietorship organizations are not eligible to compete for, or receive, awards made under this announcement.",
      "Foreign entities will not be considered.",
      "This program does not provide funding to foreign entities or for projects conducted outside the United States.",
      "Ineligible organizations (e.g., industry, DoD laboratories, FFRDCs, and foreign entities) may collaborate on the research but may not receive MURI funds directly.",
    ],
    unclear: [
      "-Foreign organizations: For cooperative projects involving U.S. and foreign organizations, support will only be provided for the U.S. portion.",
      "Some NRAs may be issued jointly with a non-U.S. organization, e.g., those concerning guest observing programs.",
    ],
    undefined: ["Tribal organizations; Faith-based or Community-based Organizations; U.S. Territory or Possession.", ""],
  };
  for (const [verdict, notices] of Object.entries(verdicts)) for (const notice of notices) assert.equal(String(fromAbroad(notice)), verdict, notice);
});

test("US records: an embassy funds its own country, and a set phrase says who when the boxes don't", () => {
  const ids = (...list) => list.map((id) => ({ id })), read = (synopsis) => usReader({ opportunityTitle: "A", synopsis });
  const embassy = { agencyCode: "DOS-MAR", agencyDetails: { agencyName: "U.S. Mission to Morocco" } };
  assert.deepEqual(read({ ...embassy, applicantTypes: ids("12", "21") }).where, ["Morocco"]);
  assert.deepEqual(read({ ...embassy, applicantTypes: ids("25"), applicantEligibilityDesc: "The following organizations are eligible to apply: &bull; Not-for-profit organizations, including think tanks &bull; Individuals &bull; Governmental institutions" }).who, ["person", "nonprofit", "public"]);
  for (const agencyName of ["U.S. Mission to the United Nations", "Bureau Of Educational and Cultural Affairs"]) assert.deepEqual(read({ agencyCode: "DOS-X", agencyDetails: { agencyName }, applicantTypes: ids("12") }).where, []);
  const nsf = read({ agencyCode: "NSF", applicantTypes: ids("99"), applicantEligibilityDesc: "*Who May Submit Proposals: Proposals may only be submitted by the following: -Institutions of Higher Education (IHEs) - Two- and four-year IHEs (including community colleges) accredited in, and having a campus located in the US, acting on behalf of their faculty members. -Non-profit, non-academic organizations: Independent museums" });
  assert.deepEqual([nsf.who, nsf.where], [["researcher", "nonprofit"], ["United States"]]);
  assert.deepEqual(read({ agencyCode: "HHS", applicantTypes: ids("25"), applicantEligibilityDesc: "Individuals; Not-for-profit organizations" }).who, []);
});

test("research, fellowships for Americans, and subjects ticked by the dozen", () => {
  const ids = (...list) => list.map((id) => ({ id })), read = (synopsis, opportunityTitle = "Clinics") => usReader({ opportunityTitle, synopsis: { agencyCode: "HHS-NIH", applicantTypes: ids("12"), synopsisDesc: "", ...synopsis } });
  assert.equal(read({}).research, true);
  assert.equal(read({ agencyCode: "HHS-CDC" }, "Research on clean water").research, true);
  assert.equal(read({ agencyCode: "DOC" }, "National Estuarine Research Reserve System Land").research, false);
  assert.equal(read({ agencyCode: "HHS-CDC" }).research, false);
  const abroad = { applicantEligibilityDesc: "Non-domestic (non-U.S.) Entities (Foreign Organizations)" };
  assert.deepEqual(read(abroad).where, ["Worldwide"]);
  assert.deepEqual(read(abroad, "Ruth L. Kirschstein National Research Service Award").where, ["United States"]);
  const many = read({ fundingActivityCategories: ids("AG", "AR", "ED", "ENV", "HL", "HU"), synopsisDesc: "Pays for school gardens and healthy food for farmers." }).topics;
  assert.ok(many.length <= 3 && many.includes("food") && !many.includes("arts"), many.join());
});

test("US records: 2099 is not a deadline, and coded characters become text", () => {
  const { deadline, unsure, title } = usFacts({ opportunityTitle: "U.S. &ndash; Morocco &amp;amp; friends&rsquo; fund", synopsis: { responseDate: "Jan 01, 2099 12:00:00 AM EST" } });
  assert.deepEqual([deadline, unsure, title], [null, "no closing date", "U.S. – Morocco & friends’ fund"]);
});

test("UK places: regions are in England, and four nations are the UK", () => {
  assert.deepEqual(ukWhere(["National", "England"]), ["United Kingdom"]);
  assert.deepEqual(ukWhere(["Midlands"]), ["England"]);
  assert.deepEqual(ukWhere(["Scotland", "South West England"]), ["England", "Scotland"]);
  assert.deepEqual(ukWhere(["England", "Scotland", "Wales", "Northern Ireland"]), ["United Kingdom"]);
  assert.deepEqual(ukWhere(["International"]), []); // some of these still ask for a UK company
});

test("a research grant is for researchers, whatever boxes its page ticks", () => {
  assert.ok(forResearchers("You must be based at a UK research organisation eligible for funding."));
  assert.ok(!forResearchers("UK registered organisations can apply. A research organisation can be a partner."));
  const f = { ...uk, grantApplicantType: ["Public Sector", "Non-profit", "Personal / Individual"], grantLocation: ["Wales"] };
  assert.deepEqual(ukFacts(ukPage(f)).reader.who, ["person", "nonprofit", "public"]);
  assert.deepEqual(ukFacts(ukPage({ ...f, grantEligibilityTab: { content: [{ content: [{ value: "Standard eligibility applies." }] }] } })).reader.who, ["researcher"]);
});

test("US applicant codes, in one order, with who is left out", () => {
  const r = us(["22", "12", "06", "00"]);
  assert.deepEqual(r.who, ["researcher", "nonprofit", "business", "public"]);
  assert.deepEqual(r.where, ["United States"]);
  assert.deepEqual(r.eligibility, ["Universities and colleges: public", "Nonprofits: with 501(c)(3) status", "Businesses: other for-profit", "Governments and public bodies: state"]);
  assert.deepEqual(us(["12"], { applicantEligibilityDesc: "Regional Organizations;Non-domestic (non-U.S.) Entities (Foreign Institutions)." }).where, ["Worldwide"]);
  const barred = us(["12"], { applicantEligibilityDesc: "<p>Non-domestic (non-U.S.) Entities (Foreign Institutions) are not eligible to apply.</p>" });
  assert.deepEqual(barred.where, ["United States"]);
  assert.match(barred.eligibility.at(-1), /cannot apply/);
});

test("“any type of applicant” does not tell a person that they can apply", () => {
  const r = us(["99", "12"]);
  assert.deepEqual([r.who, r.where], [[], []]);
  assert.match(r.eligibility[0], /unless the official notice/);
  assert.deepEqual(us(["25"]), { who: [], where: [], topics: topicsIn("Clean rivers", ""), eligibility: [], research: false });
});

test("topics: the strongest first, and no passing mentions", () => {
  assert.deepEqual(topicsIn("Woodland creation", "Plant trees on farms"), ["climate", "food"]);
  assert.deepEqual(topicsIn("Museum fund", "Museums, film and heritage. Heritage skills. Our culture. Music and theatre. One school."), ["arts"]);
  assert.deepEqual(topicsIn("Party", "Smart parties"), []); // "art" is not a word in "party" or "smart"
});

test("gaps are filled, and what a person wrote stays", () => {
  const reader = { who: ["business"], where: ["Wales"], topics: ["food"], eligibility: ["Farms"] };
  const empty = { type: "seminar", scope: "unknown", country: null, theme: [], eligibility: [] };
  assert.deepEqual(fillGaps(empty, reader), { type: "grant", category: "grant", scope: "country", country: "Wales", theme: ["food"], eligibility: ["Farms"], fit: { who: ["business"], where: ["Wales"] } });
  const mine = { type: "grant", scope: "global", country: null, theme: ["arts"], eligibility: ["Anyone"], fit: { who: ["person"], where: ["Worldwide"], only: ["women"] } };
  assert.deepEqual(fillGaps(mine, reader), mine);
  assert.equal(fillGaps(empty, { ...reader, where: ["Worldwide"] }).scope, "global");
  assert.equal(fillGaps(empty, { ...reader, where: [] }).scope, "unknown");
});

test("a forecast has no deadline yet, and opens when it is posted", () => {
  const o = { ...listing, title: "A" };
  const f = applyFacts(o, usFacts({ opportunityTitle: "A", forecast: { applicantTypes: [{ id: "12" }] } }), now);
  assert.deepEqual([f.state, f.listing.status, f.listing.deadline, f.listing.fit.who], ["unsure", "upcoming", null, ["nonprofit"]]);
  const synopsis = { responseDate: "Feb 25, 2027 12:00:00 AM EST", postingDate: "Dec 14, 2026 12:00:00 AM EST" };
  assert.equal(applyFacts(f.listing, usFacts({ opportunityTitle: "A", synopsis }), now).listing.status, "active");
  const later = applyFacts(f.listing, usFacts({ opportunityTitle: "A", synopsis: { ...synopsis, postingDate: "Jan 14, 2027 12:00:00 AM EST" } }), now).listing;
  assert.deepEqual([later.status, later.opens], ["upcoming", "2027-01-14"]);
  const open = applyFacts(later, usFacts({ opportunityTitle: "A", synopsis }), now).listing;
  assert.ok(open.status === "active" && !("opens" in open), "an open listing needs no opening date");
});

test("a page about another grant fills nothing", () => {
  const { listing: l } = applyFacts({ ...listing, theme: [] }, ukFacts(ukPage({ ...uk, grantName: "Rail grants", grantApplicantType: ["Non-profit"] })), now);
  assert.deepEqual([l.theme, l.fit], [[], undefined]);
});

test("a listing from the public feed moves only to a record with its exact name", () => {
  const o = { title: "Clean rivers: phase 2", deadline: "2027-02-05", description: "Old", source: "feed" };
  assert.equal(pickRecord(o, [{ id: "1", title: "Clean Rivers &ndash; Phase 2" }, { id: "2", title: "Clean rivers" }]), "1");
  assert.equal(pickRecord(o, [{ id: "2", title: "Clean rivers: phase 2 and 3" }]), null);
  const twins = [{ id: "3", title: o.title, closeDate: "01/01/2027" }, { id: "4", title: o.title, closeDate: "02/05/2027" }];
  assert.equal(pickRecord(o, twins), "4");
  assert.equal(pickRecord({ ...o, deadline: null }, twins), null);
  const moved = moveToRecord(o, "4", { synopsis: { synopsisDesc: "<p>New &amp; clear</p>" } });
  assert.deepEqual([moved.application_link, moved.source, moved.description], ["https://www.grants.gov/search-results-detail/4", "https://api.grants.gov", "New & clear"]);
});

test("two feeds that carry one opportunity give one listing", () => {
  assert.equal(nameKey("The 2027 GCSP Prize for Peace."), nameKey("GCSP Prize for Peace 2027"));
  assert.notEqual(nameKey("GCSP Prize for Peace 2027"), nameKey("GCSP Prize for Peace 2026"));
});

test("a new listing says who and where only if its feed does", () => {
  const raw = { title: "Clean rivers", link: "https://example.org", source: "feed" };
  assert.deepEqual(buildOpportunity({ ...raw, scope: "country", country: "Kenya", description: "Open to nonprofits. Protect wildlife." }).fit, { who: ["nonprofit"], where: ["Kenya"] });
  const vague = buildOpportunity({ ...raw, description: "Protect wildlife." });
  assert.deepEqual([vague.fit, vague.theme], [undefined, ["climate"]]);
});
