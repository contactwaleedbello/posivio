// Opportunity type — mirrors data/opportunities.json and the MCP server's schema.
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

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
