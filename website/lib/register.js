// The listings and what each one says. Read once, when the site is built.
import { readFileSync } from "node:fs";
import path from "node:path";

const DATA = path.resolve(process.cwd(), "..", "data", "opportunities.json");
const data = JSON.parse(readFileSync(DATA, "utf8"));
export const updatedAt = String(data.updated_at).slice(0, 10);
// Local-only saves made through the desktop extension never belong on the public site.
export const all = data.opportunities.filter((o) => o.added_by !== "local-mcp-user");
if (!all.length) throw new Error(`Cannot build: no listings in ${DATA}`);

export const isDay = (day) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && new Date(`${day}T00:00:00Z`).toISOString().startsWith(day);
export const formatDate = (day) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).replace("Sept", "Sep");

// Pages are built for this day. site.js corrects them to the visitor's own day.
export const today = new Date().toISOString().slice(0, 10);
export const isPast = (o) => isDay(o.deadline) && o.deadline < today;
export const isClosed = (o) => isPast(o) || o.status === "closed";
export const daysLeft = (o) => Math.round((Date.parse(o.deadline) - Date.parse(today)) / 86_400_000);

// A listing collected from a feed links to a public listing, not to the funder.
export const isPublicListing = (o) => o.added_by === "collector" && /\/feed(\.xml|\/)?$/.test(o.source);
// Feeds end a description by naming themselves, and the site never names a collection source.
export const describe = (o) => o.description.replace(/\s*(The post\b.*|[^.]{0,200}?(first appeared on|appeared first on).*)$/s, "").trim();
export const shorten = (text, max) => (text.length <= max ? text : `${text.slice(0, text.lastIndexOf(" ", max)).replace(/[,;:.–—-]$/, "")}…`);

const covers = (check, fields) => Array.isArray(check.fields) && fields.every((f) => check.fields.includes(f)) && isDay(check.date) && check.date <= today;
/** What is known about a listing's facts: a person's check, the automatic match, neither, or a record that cannot be read. */
export function checkOf(o) {
  if (o.review) return covers(o.review, ["deadline", "funding_amount", "eligibility"]) && o.review.reviewer ? { by: "person", date: o.review.date } : { by: "unknown" };
  if (o.official_check) return covers(o.official_check, ["deadline", "funding_amount"]) ? { by: "system", date: o.official_check.date } : { by: "unknown" };
  return { by: "nobody" };
}

// The order called Recommended: global, Africa, thematic, country, unknown, then the closest deadline.
const place = ["global", "africa", "thematic", "country", "unknown"];
const end = (o) => o.deadline ?? "9999-12-31";
const recommended = (a, b) => place.indexOf(a.scope) - place.indexOf(b.scope) || end(a).localeCompare(end(b)) || a.title.localeCompare(b.title);
export const open = all.filter((o) => !isClosed(o)).sort(recommended);
export const inOrder = [...open, ...all.filter(isClosed).sort(recommended)];

// The line under the search counts the listings that matched on the day of the latest check.
export const matched = (o) => checkOf(o).by === "system";
export const latestCheck = all.filter(matched).map((o) => o.official_check.date).sort().at(-1);

// New: matched, with an amount, opened last, and no funder twice. A few spare ones follow, so a card can be replaced once its deadline passes.
const SPARE = 9;
export const newest = open
  .filter((o) => matched(o) && isDay(o.official_check.opened) && o.official_check.opened <= today && o.funding_amount)
  .sort((a, b) => b.official_check.opened.localeCompare(a.official_check.opened))
  .filter((o, i, list) => list.findIndex((x) => x.organization === o.organization) === i)
  .slice(0, SPARE);

export const sameType = (o) => open.filter((x) => x.type === o.type && x !== o && x.deadline).slice(0, SPARE);

/** The words a search looks in. */
export const searchText = (o, ...labels) =>
  [...labels, o.title, o.organization, describe(o), o.country, o.region, o.category, ...o.theme, ...o.eligibility].filter(Boolean).join(" ").toLowerCase();

export function calendarUrl(o) {
  const next = new Date(Date.parse(o.deadline) + 86_400_000).toISOString().slice(0, 10);
  const details = [o.organization, o.funding_amount, ...o.eligibility, o.application_link].filter(Boolean).join("\n");
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: `Apply: ${o.title}`, dates: `${o.deadline}/${next}`.replaceAll("-", ""), details })}`;
}
