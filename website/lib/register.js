// The listings and what each one says. Read once, when the site is built.
import { readFileSync } from "node:fs";
import path from "node:path";
import { copy } from "./copy.mjs";
import { FIT } from "./fit.mjs";

const DATA = path.resolve(process.cwd(), "..", "data", "opportunities.json");
const stop = (why) => { throw new Error(`Cannot build: data/opportunities.json ${why}`); };
let data;
try { data = JSON.parse(readFileSync(DATA, "utf8")); } catch (e) { stop(`cannot be read: ${e.message}`); }

export const isDay = (day) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && new Date(`${day}T00:00:00Z`).toISOString().startsWith(day);
export const isMonth = (month) => typeof month === "string" && month.length === 7 && isDay(`${month}-01`);
/** "4 Jan 2027", or "Jan 2027" for a month. */
export const formatDate = (day) =>
  new Date(`${isMonth(day) ? `${day}-01` : day}T00:00:00Z`).toLocaleDateString("en-GB", { day: isMonth(day) ? undefined : "numeric", month: "short", year: "numeric", timeZone: "UTC" }).replace("Sept", "Sep");

const isText = (v) => typeof v === "string" && v.trim() !== "";
const isWebAddress = (v) => isText(v) && URL.canParse(v) && ["http:", "https:"].includes(new URL(v).protocol);
const place = ["global", "africa", "thematic", "country", "unknown"];
const oddFit = (fit) => Object.entries(fit ?? {}).flatMap(([part, words]) => ((part === "research" && words === true) || (part === "team" && FIT.team.includes(words)) || (part === "work" && FIT.where.includes(words)) ? [] : part === "team" || !FIT[part] || !Array.isArray(words) ? [part] : words.filter((w) => !FIT[part].includes(w))));
const wrongWith = (o) =>
  !isText(o.id) || !/^[a-z0-9-]+$/.test(o.id) ? "an id that cannot be used in a web address"
  : !isText(o.title) ? "no title"
  : !isWebAddress(o.application_link) ? "a link that is not a web address"
  : !["grant", "fellowship", "internship", "seminar", "event", "other"].includes(o.type) ? "a type the site does not know"
  : !place.includes(o.scope) ? "a scope the site does not know"
  : typeof o.description !== "string" || !Array.isArray(o.theme) || !Array.isArray(o.eligibility) ? "no description, themes or eligibility"
  : oddFit(o.fit).length ? `a "fit" the site does not know (${oddFit(o.fit).join(", ")})`
  : o.opens !== undefined && !isDay(o.opens) && !isMonth(o.opens) ? "an opening date that is not a day or a month"
  : o.opens && isDay(o.deadline) && o.opens > o.deadline ? "an opening date after its deadline"
  : null;

// Collected text can hold codes such as "&ndash;". They are turned into the characters they stand for.
const signs = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", hellip: "…" };
const decode = (v) =>
  Array.isArray(v) ? v.map(decode)
  : typeof v !== "string" ? v
  : v.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+));/gi, (code, hex, number, name) => (name ? signs[name.toLowerCase()] ?? code : String.fromCodePoint(hex ? parseInt(hex, 16) : +number)));

if (!Array.isArray(data.opportunities) || !data.opportunities.length) stop("has no listings");
export const updatedAt = String(data.updated_at).slice(0, 10);
if (!isDay(updatedAt)) stop("has no date in updated_at");
const ids = new Set();
export const all = data.opportunities
  .filter((o) => o.added_by !== "local-mcp-user") // local-only saves made through the desktop extension never belong on the public site
  .map((o) => {
    const wrong = wrongWith(o);
    if (wrong) stop(`has a listing with ${wrong}: "${o.id || o.title}"`);
    if (ids.has(o.id)) stop(`has two listings with the id "${o.id}"`);
    ids.add(o.id);
    return { ...Object.fromEntries(Object.entries(o).map(([name, v]) => [name, decode(v)])), application_link: o.application_link, source: o.source };
  });

// Pages are built for this day. site.js corrects them to the visitor's own day.
export const today = new Date().toISOString().slice(0, 10);
export const isPast = (o) => isDay(o.deadline) && o.deadline < today;
export const isClosed = (o) => isPast(o) || o.status === "closed";
// "2027-02" has begun on 1 February. site.js works this out again.
export const hasBegun = (o) => o.opens <= today.slice(0, o.opens.length);
export const daysLeft = (o) => Math.round((Date.parse(o.deadline) - Date.parse(today)) / 86_400_000);

// A listing collected from a feed links to a public listing, not to the funder.
export const isPublicListing = (o) => o.added_by === "collector" && /\/feed(\.xml|\/)?$/.test(o.source);
// Feeds end a description with "[Read More]" and their own name, and the site never names a collection source.
export const describe = (o) => o.description.replace(/\s*(\[Read more\]|Read more »).*$/is, "").replace(/\s*(The post\b.*|[^.]{0,200}?(first appeared on|appeared first on).*)$/s, "").trim();
export const shorten = (text, max) => (text.length <= max ? text : `${text.slice(0, text.lastIndexOf(" ", max)).replace(/[,;:.–—-]$/, "")}…`);

const covers = (check, fields) => Array.isArray(check.fields) && fields.every((f) => check.fields.includes(f)) && isDay(check.date) && check.date <= today;
// The same rule as hasReviewerEvidence in server/src/review.ts, so the site and the connector agree on what was checked.
const byPerson = (r) => covers(r, ["deadline", "funding_amount", "eligibility"]) && isText(r.reviewer) && isWebAddress(r.source) && !new URL(r.source).username && !new URL(r.source).password;
/** What is known about a listing's facts: a person's check, the automatic match, an AI's reading, none of these, or a record that cannot be read. */
export function checkOf(o) {
  if (o.review) return byPerson(o.review) ? { by: "person", date: o.review.date } : { by: "unknown" };
  if (o.official_check) return covers(o.official_check, ["deadline", "funding_amount"]) ? { by: "system", date: o.official_check.date } : { by: "unknown" };
  return o.added_by === "assistant" ? { by: "assistant", read: o.added_at } : { by: "nobody" };
}

// Global first, then Africa, thematic, country and unknown. Within each, the closest deadline.
const end = (o) => o.deadline ?? "9999-12-31";
const recommended = (a, b) => place.indexOf(a.scope) - place.indexOf(b.scope) || end(a).localeCompare(end(b)) || a.title.localeCompare(b.title);
export const open = all.filter((o) => !isClosed(o)).sort(recommended);
export const inOrder = [...open, ...all.filter(isClosed).sort(recommended)];

// For the homepage: the listings named in copy.mjs that have not closed. A question with none is left out.
const still = (ids) => ids.map((id) => open.find((o) => o.id === id)).filter(Boolean);
export const chats = copy.questions.map((q) => ({ ...q, finds: still(q.finds) })).filter((q) => q.finds.length);
export const deck = still(copy.deck);

// The newest listings that matched their official page, one from each funder. The search page shows 3, and the rest fill in as deadlines pass.
export const newest = open
  .filter((o) => checkOf(o).by === "system" && isDay(o.official_check.opened) && o.official_check.opened <= today && isText(o.funding_amount))
  .sort((a, b) => b.official_check.opened.localeCompare(a.official_check.opened))
  .filter((o, i, list) => list.findIndex((x) => x.organization === o.organization) === i)
  .slice(0, 12);

// Other names that people type for a place.
const ALSO = { "United Kingdom": "UK Britain", UK: "United Kingdom Britain", England: "UK", Scotland: "UK", Wales: "UK", "United States": "US USA America" };
/** The words a search looks in. */
export const searchText = (o, ...labels) =>
  [...labels, ALSO[o.country], o.title, o.organization, describe(o), o.country, o.region, o.category, ...o.theme, ...(o.tags ?? []), ...o.eligibility].filter(Boolean).join(" ").toLowerCase();

export function calendarUrl(o) {
  const next = new Date(Date.parse(o.deadline) + 86_400_000).toISOString().slice(0, 10);
  const details = [o.organization, o.funding_amount, ...o.eligibility, o.application_link].filter(Boolean).join("\n");
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: `Apply: ${o.title}`, dates: `${o.deadline}/${next}`.replaceAll("-", ""), details })}`;
}
