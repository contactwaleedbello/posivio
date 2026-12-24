export type OpportunityType = "grant" | "fellowship" | "seminar" | "event" | "other";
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
  deadline: string | null;
  rolling?: boolean;
  application_link: string;
  funding_amount: string | null;
  tips: string[];
  tags: string[];
  source: string;
  added_by: string | null;
  added_at: string;
  status: string;
  review?: Review | null;
  official_check?: OfficialCheck | null;
}

export const OPPORTUNITY_TYPES = ["grant", "fellowship", "seminar", "event", "other"] as const;
export const SCOPES = ["global", "africa", "thematic", "country", "unknown"] as const;
export const STATUSES = ["active", "upcoming", "closed"] as const;

export function deadlineLabel(o: Opportunity): string {
  return o.deadline ?? (o.rolling ? "Rolling" : "Unknown — check the listing");
}

export function scopeLabel(o: Opportunity): string {
  return o.scope === "unknown" ? "unknown — check the listing for who can apply" : o.scope;
}

export function linkLabel(o: Opportunity): string {
  // RSS records store the article in application_link and the feed in source.
  if (o.added_by === "collector" && /\/feed(?:\.xml|\/)?$/i.test(o.source)) {
    return "Source listing (application portal unverified)";
  }
  return "Application information";
}
