import { isDay } from "./review.js";
import { say } from "./words.js";

export type OpportunityType = "grant" | "fellowship" | "internship" | "seminar" | "event" | "other";
export type Scope = "global" | "africa" | "thematic" | "country" | "unknown";
export type Status = "active" | "upcoming" | "closed";

// Evidence that a person compared a listing with the funder's own page.
export interface Review {
  reviewer: string;
  date: string; // YYYY-MM-DD
  source: string; // the page the reviewer checked
  fields: string[]; // must include funding_amount, deadline and eligibility
}

// A program compared the listing with the official government page it links to.
// This is not a review: nobody read the page, and eligibility is not compared.
export interface OfficialCheck {
  date: string; // YYYY-MM-DD
  source: string; // the page
  fields: string[]; // what was compared
  opened: string | null; // when the official page says applications opened
}

// Who a listing is for, in a fixed set of words. Each part is there only if the source states it.
export interface Fit {
  who?: ("person" | "student" | "researcher" | "nonprofit" | "business" | "public")[];
  where?: string[]; // "Worldwide", "Africa", or countries
  not_where?: string[];
  only?: ("women" | "under-35")[];
  research?: true; // it pays for research only
  team?: "any" | "abroad" | "host" | "local"; // nobody can apply alone: it takes partners, partners in other countries, or a host institution in Europe. "local": only those outside the first place in `where` need a partner there
  work?: string; // the country where the work must happen, when people elsewhere may apply too
  lead?: string[]; // when some may only join a team: the kinds of applicant, or the places, that may lead it
}

export interface Opportunity {
  id: string;
  title: string;
  type: string;
  organization: string;
  scope: string;
  country: string | null;
  region: string | null;
  theme: string[];
  category: string;
  description: string;
  eligibility: string[];
  opens?: string; // YYYY-MM-DD, or YYYY-MM when the funder gives only the month
  deadline: string | null;
  rolling?: boolean;
  application_link: string;
  funding_amount: string | null;
  tips: string[];
  tags: string[];
  source: string;
  added_by: string | null; // "collector", "government" and "assistant" say which system read it. null: a person
  added_at: string;
  status: string;
  review?: Review | null;
  official_check?: OfficialCheck | null;
  fit?: Fit;
}

export const OPPORTUNITY_TYPES = ["grant", "fellowship", "internship", "seminar", "event", "other"] as const;
export const SCOPES = ["global", "africa", "thematic", "country", "unknown"] as const;
export const STATUSES = ["active", "upcoming", "closed"] as const;

const today = () => new Date().toISOString().slice(0, 10);

export function isClosed(o: Opportunity): boolean {
  return o.status === "closed" || (isDay(o.deadline) && o.deadline < today());
}

/** Whether it is still to open. A month counts from its first day. A listing with no opening date goes by its status. */
export const isSoon = (o: Opportunity): boolean => (o.opens ? o.opens > today().slice(0, o.opens.length) : o.status === "upcoming");

/** "active" from the day it opens. A month is never enough to be sure. */
export function statusOf(o: Opportunity): string {
  if (isClosed(o)) return "closed";
  if (!o.opens) return o.status;
  return isDay(o.opens) && !isSoon(o) ? "active" : "upcoming";
}

function openingLabel(o: Opportunity): string {
  if (statusOf(o) !== "upcoming") return "";
  if (!o.opens) return say("C-12");
  if (isDay(o.opens)) return say("C-14", { date: o.opens });
  const month = new Date(`${o.opens}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  return say(isSoon(o) ? "C-15" : "C-16", { month });
}

/** The deadline, or why there is none. A closed listing always says so. */
export function deadlineLabel(o: Opportunity): string {
  const date = isDay(o.deadline) ? o.deadline : say(o.deadline ? "K-156" : o.rolling ? "K-154" : "K-152");
  if (!isClosed(o)) return [date, openingLabel(o)].filter(Boolean).join(". ");
  return `${date}. ${say(isDay(o.deadline) && o.deadline < today() ? "K-151" : "K-175")}`;
}

export function scopeLabel(o: Opportunity): string {
  if (o.scope === "unknown" && o.added_by === "government") return "some countries";
  return o.scope === "unknown" ? "unknown — check the listing for who can apply" : o.scope;
}

/** RSS records store the article in application_link and the feed in source. */
export const isPublicListing = (o: Opportunity) => o.added_by === "collector" && /\/feed(?:\.xml|\/)?$/i.test(o.source);

export function linkLabel(o: Opportunity): string {
  return isPublicListing(o) ? "Source listing (application portal unverified)" : "Application information";
}
