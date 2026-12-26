// Opportunity type — mirrors data/opportunities.json and the MCP server's schema.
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
  where?: string[]; // "Worldwide", "Africa", or countries. England, Scotland, Wales and Northern Ireland stand alone.
  not_where?: string[]; // countries that are left out
  only?: ("women" | "under-35")[]; // people that it is limited to
  research?: true; // it pays for research only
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
  application_link: string;
  funding_amount: string | null;
  tips: string[];
  tags: string[];
  source: string;
  added_by: string | null;
  added_at: string;
  status: string;
  official_check?: OfficialCheck;
  fit?: Fit;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
