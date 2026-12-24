// Run `npm run build` first. No network: the two official sites are imitated with the shapes they send.
import assert from "node:assert/strict";
import { test } from "node:test";
import { splitSentences } from "./build/normalize.js";
import { applyFacts, sameAmount, sameGrant, ukClosingDay, ukFacts, usFacts } from "./build/check.js";

const ukPage = (fields) => `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { grantDetail: { fields } } } })}</script>`;
const uk = { grantName: "Places grants ", grantMinimumAwardDisplay: "£1,000", grantMaximumAwardDisplay: "£1 million", grantApplicationOpenDate: "2026-04-01T00:01", grantApplicationCloseDate: "2027-04-01T00:00" };
const listing = { id: "places-grants", title: "Places grants", deadline: "2027-04-01", funding_amount: "From £1,000 to £1 million", application_link: "https://example.gov/x", status: "active" };
const now = "2026-12-24";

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
  assert.deepEqual(usFacts({ opportunityTitle: "A", synopsis }), { title: "A", deadline: "2027-02-25", funding: "Up to $150,000", opened: "2026-12-14", unsure: undefined });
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
