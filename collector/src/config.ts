// Collector configuration. Add RSS feeds / LLM page URLs here, or override
// Grants.gov behaviour. No secrets in this file — keys come from env vars.

export interface RssFeed {
  url: string;
  // Set only if every listing in the feed has this scope. When unset, the collector
  // reads the scope from the listing's text, or uses "unknown" if it finds no country.
  scope?: string;
  country?: string | null;
  // For feeds where only some listings are limited to one country: listings tagged
  // with one of these categories get that country. The rest keep the scope above.
  countryByCategory?: { country: string; categories: string[] };
  // Where this feed reliably names the funder. Leave unset when it doesn't: the
  // organization is then left blank for a person to fill in, never guessed.
  organizationFrom?: "title" | "description";
}

const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut",
  "Delaware", "District of Columbia", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois",
  "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts",
  "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada",
  "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota",
  "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina",
  "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington",
  "West Virginia", "Wisconsin", "Wyoming",
];

export const RSS_FEEDS: RssFeed[] = [
  // Aggregates global + Africa grants, fellowships, and CFAs for NGOs.
  { url: "https://www.fundsforngos.org/feed/" },
  // Africa scholarships, fellowships, grants, and awards.
  { url: "https://www.opportunitiesforafricans.com/feed" },
  // Global + Africa fellowships, awards, and conferences.
  { url: "https://opportunitydesk.org/feed/" },
  // Scholarships for students from developing countries.
  { url: "https://www.scholars4dev.com/feed/" },
  // Grants for developing countries: agriculture, energy, environment, water.
  { url: "https://www.terravivagrants.org/feed", organizationFrom: "title" },
  // US federal and state grants open to nonprofits. State grants are tagged with the
  // state. Federal grants stay "unknown": some accept foreign applicants, some do not,
  // and the feed does not say which. The listing page does, under "Who can apply".
  {
    url: "https://grantsfornonprofits.org/feed.xml",
    scope: "unknown",
    countryByCategory: { country: "United States", categories: US_STATES },
    organizationFrom: "description",
  },
];

// Pages that list opportunities but have no API/feed. Extracted via LLM when
// LLM_API_KEY is set (see README). Prefer pages that list GRANTS/funding (not
// procurement/tenders). Static-HTML pages work best; JS-rendered apps return no
// extractable text. A source with `pages` is paginated via `?page=N`.
export const LLM_URLS: { url: string; pages?: number }[] = [
  // UK government grants — paginated (10 per page).
  { url: "https://find-government-grants.service.gov.uk/grants", pages: 12 },
];

export const GRANTS_GOV = {
  base: "https://api.grants.gov/v1/api",
  // Applicant eligibility codes: 12 = 501(c)(3) nonprofits, 13 = nonprofits
  // without 501(c)(3), 25 = others. Pipe-separated.
  eligibilities: "12|13|25",
  statuses: "forecasted|posted",
  // How many opportunities to fetch full details for (search is cheap, detail
  // is one request each — be gentle). Override with --limit.
  maxDetailFetches: 30,
  // Drop clearly research/technical federal grants that don't fit the non-profit
  // community audience. Case-insensitive substring match on title + description.
  skipKeywords: [
    "genomic", "genome", "clinical trial", "biomedical", "bioengineering",
    "molecular", "cellular", "neuroscience", "oncology", "immunology",
    "virology", "microbiology", "quantum", "aerospace", "spacecraft",
    "defense", "weapon", "missile", "nuclear", "semiconductor", "photonics",
    "cryptography", "translational research",
    "r01", "r21", "r34", "u24", "p41", "rm1", "k99", "r00",
  ],
};

export function llmConfig() {
  return {
    provider: process.env.LLM_PROVIDER || "anthropic", // anthropic | openai | gemini
    apiKey: process.env.LLM_API_KEY || "",
    model: process.env.LLM_MODEL || "",
  };
}
