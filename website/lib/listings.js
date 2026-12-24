// Turns the dataset into what the pages may show. Only the fields returned by `view` leave this file:
// where a listing was collected from is never shown on the site (R-18), so `source` stays here.
import data from "../../data/opportunities.json";
import { reviewed } from "./review";

const fail = (why) => { throw new Error(`data/opportunities.json: ${why}. The site was not built.`); };

if (!Array.isArray(data.opportunities)) fail("there is no list of opportunities");
const records = data.opportunities.filter((o) => o.added_by !== "local-mcp-user");
if (!records.length) fail("the list of opportunities is empty");

const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
const isText = (s) => typeof s === "string" && s.trim() !== "";
const isMissing = (v) => v === null || v === undefined || v === "";

export function formatDate(iso) {
  if (!isDate(iso)) throw new Error(`"${iso}" is not a date`);
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).replace("Sept", "Sep");
}

const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…" };
const decode = (s) => String(s ?? "").replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, e) => (e[0] === "#" ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : entities[e.toLowerCase()] ?? all));

// Collected descriptions can end with "... [Read More] The post X first appeared on Y". That names a
// collection site, so everything from there on goes. A text cut in the middle of a sentence ends with "…".
export function cleanDescription(text) {
  let t = decode(text).replace(/\s+/g, " ").trim();
  if (/(first appeared on|appeared first on)/i.test(t)) t = t.replace(/\s*(\bThe post\b.*|[^.]*?(first appeared on|appeared first on).*)$/i, "");
  t = t.replace(/\s*(\.\.\.|…)?\s*\[(Read More|…|\.\.\.)\].*$/i, "…").replace(/(\.\.\.)$/, "…").trim();
  return !t || /[.!?…:)”"’']$/.test(t) ? t : `${t.replace(/[,;–—-]$/, "")}…`;
}
const shorten = (t, n = 110) => (t.length <= n ? t : `${t.slice(0, t.lastIndexOf(" ", n)).replace(/[,;:.–—-]$/, "")}…`);

const uk = new Set(["England", "Scotland", "Wales", "Northern Ireland", "UK", "United Kingdom"]);
const countries = (o) => (o.country ? o.country.split(" and ").map((c) => (uk.has(c) ? "United Kingdom" : c)) : []);
const otherNames = { "United Kingdom": "UK", "United States": "US USA" };

// Search matches the start of any word, so "women" finds "women's" and "art" does not find "participation".
export const toWords = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

const known = { type: ["grant", "fellowship", "seminar", "event", "other"], scope: ["global", "africa", "thematic", "country", "unknown"] };
const themeName = (t) => (t === "sme" ? "SME" : t[0].toUpperCase() + t.slice(1).replace(/-/g, " "));
const texts = (v) => (Array.isArray(v) ? v.filter(isText).map(decode) : []);

function view(o) {
  for (const f of ["id", "title", "application_link"]) if (!isText(o[f])) fail(`the listing "${o.id || o.title || "with no id"}" has no ${f}`);
  if (!/^[a-z0-9-]+$/.test(o.id)) fail(`"${o.id}" cannot be used in a web address`);
  if (!/^https?:\/\//.test(o.application_link)) fail(`the link of "${o.id}" is not a web address`);
  const description = cleanDescription(o.description), title = decode(o.title), organisation = decode(o.organization).trim();
  const themes = texts(o.theme), eligibility = texts(o.eligibility);
  const scope = known.scope.includes(o.scope) ? o.scope : "unknown";
  return {
    id: o.id, title, organisation, description, summary: shorten(description),
    type: known.type.includes(o.type) ? o.type : "other",
    scope, place: scope === "country" ? o.country || "" : scope === "unknown" ? o.region || "" : "",
    country: o.country || "", themes: themes.map(themeName), eligibility, tips: texts(o.tips),
    // Each of these is the value, null when the listing has none, or false when it cannot be read.
    amount: isMissing(o.funding_amount) ? null : isText(o.funding_amount) ? decode(o.funding_amount).trim() : false,
    deadline: isMissing(o.deadline) ? null : isDate(o.deadline) ? o.deadline : false,
    wholeProgramme: /\(estimated\)\s*$/.test(String(o.funding_amount)),
    rolling: o.rolling === true, status: o.status,
    link: o.application_link,
    // A listing read from a feed links to that public listing, not to the funder (owner decision, stage 07).
    toPublicListing: o.added_by === "collector" && /\/feed(\.xml|\/)?$/i.test(o.source || ""),
    byHand: o.added_by !== "collector",
    // checked: a date. unknown: there is a record, but it is not complete enough to trust.
    check: isMissing(o.review) ? { state: "none" } : reviewed(o.review) ? { state: "checked", date: formatDate(o.review.date) } : { state: "unknown" },
    words: [...new Set(toWords([title, organisation, description, o.category, o.region, o.country, ...countries(o).flatMap((c) => [c, otherNames[c]]), ...themes, ...eligibility, ...texts(o.tags)].filter(isText).join(" ")))].join(" "),
  };
}

// Recommended order: the widest scope first, then the nearest deadline, as in the connector.
const late = "9999-12-31";
const compare = (a, b) => known.scope.indexOf(a.scope) - known.scope.indexOf(b.scope) || (a.deadline || late).localeCompare(b.deadline || late) || a.title.localeCompare(b.title, "en");
export const listings = records.map(view).sort(compare);

const ids = new Set(listings.map((o) => o.id));
if (ids.size !== listings.length) fail("two listings have the same id");
if (!isDate(String(data.updated_at).slice(0, 10))) fail("updated_at is not a date");

const count = (test) => listings.filter(test).length;
export const counts = {
  total: listings.length,
  curated: count((o) => o.byHand), collected: count((o) => !o.byHand),
  checked: count((o) => o.check.state === "checked"), unchecked: count((o) => o.check.state !== "checked"),
  countryCount: new Set(records.flatMap(countries)).size,
  updatedDate: formatDate(String(data.updated_at).slice(0, 10)),
};
