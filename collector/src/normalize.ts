import { topicsIn } from "./records.js";
import type { Fit, Opportunity } from "./types.js";
import { slugify, today } from "./types.js";

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
  january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8,
  september: 9, october: 10, november: 11, december: 12,
};
const MONTH_ALT =
  "jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&#8211;|&#8212;/g, "-")
    .replace(/&#8216;|&#8217;|&#39;/g, "'")
    .replace(/&#8220;|&#8221;|&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#\d+;/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Convert HTML to text but KEEP link targets, so an LLM can map a title to its
// application URL. E.g. `<a href="/x">Grant X</a>` -> `Grant X (https://host/x)`.
export function htmlToTextWithLinks(html: string, baseUrl: string): string {
  let s = html.replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, inner: string) => {
    let url = href;
    try {
      url = new URL(href, baseUrl).href;
    } catch {
      /* keep raw href */
    }
    const t = inner.replace(/<[^>]*>/g, " ").replace(/&[a-z#\d]+;/gi, " ").trim();
    return t ? `${t} (${url})` : url;
  });
  s = s.replace(/<[^>]*>/g, " ");
  s = s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#\d+;/g, "")
    .replace(/&[a-z]+;/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return s;
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<!\b[A-Z]\.[A-Z]|\be\.g|\bi\.e)\.\s+|;\s+/) // "U.S. Virgin Islands" is one name, not the end of a sentence
    .map((s) => s.trim())
    .filter((s) => s.length > 3);
}

function parseDate(text: string): string | null {
  if (!text) return null;
  // "1 February 2027" / "20 January 2027" / "22nd December 2026"
  let m = text.match(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH_ALT})[a-z]*\\.?\\s+(\\d{4})`, "i"));
  if (m) return `${m[3]}-${pad(MONTHS[m[2].toLowerCase()])}-${pad(Number(m[1]))}`;
  // "February 1, 2027" / "Feb 04, 2027" / "December 22nd, 2026"
  m = text.match(new RegExp(`(${MONTH_ALT})[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})`, "i"));
  if (m) return `${m[3]}-${pad(MONTHS[m[1].toLowerCase()])}-${pad(Number(m[2]))}`;
  // "MM/DD/YYYY" (Grants.gov)
  m = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${pad(Number(m[1]))}-${pad(Number(m[2]))}`;
  return null;
}

export function extractDeadline(text: string): string | null {
  if (!text) return null;
  const kw = /(deadline|clos(?:e|ing|es)|due|until|applications?[^.]{0,40}(?:by|open until)|submissions?[^.]{0,40}by)/i;
  const km = text.match(kw);
  if (km && km.index !== undefined) {
    const window = text.slice(km.index, km.index + 140);
    const d = parseDate(window);
    if (d) return d;
  }
  return null;
}

// Read the funder's name from feeds that state it in a fixed place. The RSS author
// (<dc:creator>) is the blog's writer, not the funder, so it is never used.
export function extractOrganization(
  from: "title" | "description" | undefined,
  title: string,
  description: string,
  categories: string[] = [],
): string {
  if (from === "title") {
    // "The Earth Foundation — Earth Prize Schools Competition"
    return title.match(/^(.+?) — /)?.[1].trim() ?? "";
  }
  if (from === "description") {
    // "Department of Public Health. Deadline Jan 11, 2027. Open to nonprofits. ..."
    const name = description.match(/^(.{3,150}?)\. (?:Deadline [A-Z][a-z]{2} \d|Ongoing\.)/)?.[1].trim() ?? "";
    // State agencies carry their state as the only category; without it the name is ambiguous.
    const state = categories.length === 1 && categories[0] !== "Federal" ? categories[0] : "";
    return name && state && !name.includes(state) ? `${name} (${state})` : name;
  }
  return "";
}

export function inferType(title: string, desc: string): string {
  const t = `${title} ${desc}`.toLowerCase();
  if (/\binternships?\b/i.test(title)) return "internship";
  if (/\bfellowship\b|\bscholars\b|\bscholarship\b|\bfellows\b|\bdoctoral\b|\bbursar(?:y|ies)\b/.test(t)) return "fellowship";
  if (/\bsummit\b|\bconference\b|\bdelegation\b|\bsymposium\b/.test(t)) return "event";
  if (/\bseminar\b|\bworkshop\b|\bwebinar\b|\btraining\b|\bcourse\b|\binstitute\b/.test(t)) return "seminar";
  if (/\bgrant\b|\bgrants?\b|\bfunds?\b|\bfunding\b|\bcfas?\b|\brequest for (proposals|applications)\b|\bcompetition\b|\bcall for\b|\bawards?\b|\bprizes?\b/.test(t)) return "grant";
  return "other";
}

const COUNTRIES = [
  "United States", "United Kingdom", "Canada", "Nigeria", "Kenya", "Ghana", "South Africa",
  "Uganda", "Zimbabwe", "Ukraine", "India", "Australia", "New Zealand", "Germany", "France",
  "Netherlands", "Switzerland", "Ireland", "Tanzania", "Rwanda", "Ethiopia", "Malawi", "Zambia",
];

export function inferScopeAndCountry(title: string, desc: string): { scope: string; country: string | null } {
  const text = `${title} ${desc}`;
  const lower = text.toLowerCase();
  const pm = title.match(/\(([^)]+)\)\s*$/);
  if (pm && COUNTRIES.includes(pm[1].trim())) {
    return { scope: "country", country: pm[1].trim() };
  }
  if (/(africa|african|nigeria|kenya|ghana|south africa|uganda|zimbabwe|tanzania|rwanda|ethiopia|malawi|zambia)/.test(lower)) {
    return { scope: "africa", country: null };
  }
  // Not finding a country is not evidence that anyone can apply.
  return { scope: "unknown", country: null };
}

// Map any non-standard scope value (e.g. "national", "worldwide") to one of the
// canonical scopes the schema + search expect.
export function normalizeScope(scope: string): string {
  const s = (scope || "").toLowerCase();
  if (["global", "africa", "thematic", "country", "unknown"].includes(s)) return s;
  if (["national", "nationwide", "nation"].includes(s)) return "country";
  if (["international", "worldwide", "world"].includes(s)) return "global";
  return "unknown";
}

export interface RawOpportunity {
  title: string;
  link: string;
  description: string;
  organization?: string;
  type?: string;
  scope?: string;
  country?: string | null;
  deadline?: string | null;
  funding?: string | null;
  source: string;
  tags?: string[];
  theme?: string[];
  eligibility?: string[];
}

export function buildOpportunity(input: RawOpportunity): Opportunity {
  const description = stripHtml(input.description).slice(0, 600);
  const inferred = input.scope
    ? { scope: normalizeScope(input.scope), country: input.country ?? null }
    : inferScopeAndCountry(input.title, description);
  const deadline = input.deadline === undefined ? extractDeadline(description) : input.deadline;
  const fit: Fit = {
    ...(/\bopen to nonprofits\b/i.test(description) && { who: ["nonprofit"] }),
    ...(inferred.scope === "country" && inferred.country && { where: [inferred.country] }),
  };

  return {
    id: slugify(input.title),
    title: input.title.trim(),
    type: input.type ?? inferType(input.title, description),
    organization: input.organization ?? "",
    scope: inferred.scope,
    country: inferred.country,
    region: inferred.scope === "africa" ? "Africa" : null,
    theme: input.theme?.length ? input.theme : topicsIn(input.title, description),
    category: input.type ?? inferType(input.title, description),
    description,
    eligibility: input.eligibility ?? [],
    deadline,
    application_link: input.link,
    funding_amount: input.funding ?? null,
    tips: [],
    tags: input.tags ?? [],
    source: input.source,
    added_by: "collector",
    added_at: today(),
    status: deadline && deadline < today() ? "closed" : "active",
    ...(Object.keys(fit).length && { fit }),
  };
}
