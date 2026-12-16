export type OpportunityType = "grant" | "fellowship" | "seminar" | "event" | "other";
export type Scope = "global" | "africa" | "thematic" | "country";
export type Status = "active" | "upcoming" | "closed";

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
  application_link: string;
  funding_amount: string | null;
  tips: string[];
  tags: string[];
  source: string;
  added_by: string | null;
  added_at: string;
  status: string;
}

export const OPPORTUNITY_TYPES = ["grant", "fellowship", "seminar", "event", "other"] as const;
export const SCOPES = ["global", "africa", "thematic", "country"] as const;
export const STATUSES = ["active", "upcoming", "closed"] as const;
