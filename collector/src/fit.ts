import type { Fit, Opportunity } from "./types.js";

// Who a listing is for, where, and what it is about, in a fixed set of words. The website compares
// them with a visitor's answers, so a word may only come from what the source says. A part that the
// source does not state is left out, and the website then says so.

export const WHO = ["person", "student", "researcher", "nonprofit", "business", "public"] as const;
export type Who = (typeof WHO)[number];
export type Rule = "women" | "under-35";

/** What the official record adds to a listing. Empty when the record does not say. */
export interface Reader {
  who: Who[];
  where: string[];
  topics: string[];
  eligibility: string[];
}

const inOrder = (found: Iterable<string>): Who[] => { const s = new Set(found); return WHO.filter((w) => s.has(w)); };

// ---------------------------------------------------------------- UK Find a Grant

const UK_WHO: Record<string, Who> = { "Personal / Individual": "person", "Public Sector": "public", "Local authority": "public", "Non-profit": "nonprofit", "Private Sector": "business" };
const UK_NATIONS = ["England", "Scotland", "Wales", "Northern Ireland"];

/** The regions the site offers are all in England. "National" is the whole UK. */
export function ukWhere(locations: string[]): string[] {
  if (locations.includes("National")) return ["United Kingdom"];
  const nations = UK_NATIONS.filter((n) => locations.some((l) => l === n || (n === "England" && /\bEngland$|^Midlands$/.test(l))));
  return nations.length === 4 ? ["United Kingdom"] : nations;
}

// The research councils tick "public, non-profit and private", but then ask for a UK research organisation.
export const forResearchers = (text: string) => /research organi[sz]ation|standard eligibility|doctoral|\bPhD\b/i.test(text) && !/UK[- ]registered (?:organi[sz]ation|business|SME|academic)/i.test(text);

export function ukReader(fields: any, text: string): Reader {
  const types: string[] = [fields.grantApplicantType ?? []].flat();
  return {
    who: forResearchers(text) ? ["researcher"] : inOrder(types.map((t) => UK_WHO[t]).filter(Boolean)),
    where: ukWhere([fields.grantLocation ?? []].flat()),
    topics: topicsIn(fields.grantName, text),
    eligibility: [],
  };
}

// ---------------------------------------------------------------- Grants.gov

// The applicant types and funding categories that an agency can choose from. The site sends them in any order.
const US_WHO = new Map<string, [Who, string]>([
  ["21", ["person", ""]],
  ["06", ["researcher", "public"]], ["20", ["researcher", "private"]],
  ["12", ["nonprofit", "with 501(c)(3) status"]], ["13", ["nonprofit", "without 501(c)(3) status"]], ["11", ["nonprofit", "tribal"]],
  ["23", ["business", "small"]], ["22", ["business", "other for-profit"]],
  ["00", ["public", "state"]], ["01", ["public", "county"]], ["02", ["public", "city or township"]], ["07", ["public", "tribal"]], ["04", ["public", "special district"]], ["05", ["public", "school district"]], ["08", ["public", "public housing"]],
]);
const ANYONE = "99";
const US_NAMES: Record<Who, string> = { public: "Governments and public bodies", researcher: "Universities and colleges", nonprofit: "Nonprofits", business: "Businesses", person: "Individuals", student: "Students" };
const US_TOPICS: Record<string, string> = {
  HL: "health", ED: "education", AR: "arts", HU: "arts", ST: "science", ENV: "climate", NR: "climate", EN: "climate", AG: "food", FN: "food",
  LJL: "rights", CD: "community", HO: "community", ISS: "community", RD: "community", DPR: "community", BC: "business", ELT: "education",
};
const ABROAD = /(?:non-domestic|non-U\.?S\.?|foreign) (?:\(non-U\.S\.\) )?(?:entit|institution|organi[sz]ation)[^.;]*/i;

export function usReader(record: any): Reader {
  const s = record.synopsis ?? record.forecast ?? {};
  const codes = new Set<string>((s.applicantTypes ?? []).map((a: any) => String(a.id)));
  // "Unrestricted" comes with "subject to any clarification" in the notice, so it does not tell us who can apply.
  const anyone = codes.has(ANYONE);
  const said = anyone ? [] : [...US_WHO].filter(([code]) => codes.has(code)).map(([, w]) => w);
  const note = String(s.applicantEligibilityDesc ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  // "Foreign organizations are not eligible" and "Foreign organizations" in a list of who is eligible.
  const barred = /(?:non-domestic|non-U\.?S|foreign)[^;]*? (?:are|is) not eligible/i.test(note);
  const abroad = !barred && ABROAD.test(note);
  const who = inOrder(said.map(([w]) => w));
  const eligibility = anyone
    ? ["Any type of applicant, unless the official notice says otherwise"]
    : who.map((w) => { const kinds = said.filter(([x, kind]) => x === w && kind).map(([, kind]) => kind); return kinds.length ? `${US_NAMES[w]}: ${kinds.join(", ")}` : US_NAMES[w]; });
  if (eligibility.length && barred) eligibility.push("Organizations outside the United States cannot apply");
  if (eligibility.length && abroad) eligibility.push("Organizations outside the United States");
  const text = `${s.synopsisDesc ?? s.forecastDesc ?? ""}`.replace(/<[^>]*>/g, " ");
  const named: string[] = (s.fundingActivityCategories ?? []).map((c: any) => US_TOPICS[c.id]).filter(Boolean);
  return {
    who,
    where: abroad ? ["Worldwide"] : who.length || barred ? ["United States"] : [],
    topics: named.length ? [...new Set([...named, ...topicsIn(record.opportunityTitle, "")])].slice(0, 3) : topicsIn(record.opportunityTitle, text),
    eligibility,
  };
}

// ---------------------------------------------------------------- What it is about

// The words are the starts of words in a listing's title and text.
const TOPIC_WORDS: Record<string, string> = {
  education: "school|teach|education|curricul|literacy|apprentic|internship|scholarship|doctoral|skills|learning",
  business: "business|enterprise|entrepreneur|start-?ups?\\b|sme\\b|smes\\b|supply chain|manufactur|export|scale-? ?ups?\\b|commerciali[sz]",
  community: "communit|neighbou?rhood|volunteer|housing|charit|residents|places of worship|cohesion",
  climate: "climate|environmental|natural environment|net zero|energy|emission|carbon|woodland|forest|trees?\\b|nature\\b|wildlife|conservation|biodivers|hydrogen|electric|recycl|heat network|boiler|species|birds?\\b",
  health: "health|medic|disease|cancer|hiv\\b|aids\\b|hospital|patient|clinical|asthma|alzheimer|injur|life sciences?\\b",
  arts: "arts?\\b|cultur|heritage|museum|film|music|creative|theat|festival|screen|video game|historic",
  media: "journalis|newsroom|media\\b|reporters?\\b",
  science: "scien|research|technolog|engineer|innovat|space\\b|quantum|laborator|genom|r&d|ai\\b|digital|wireless|mathemat|astronom",
  food: "farm|agricult|agri-?tech|food|crop|livestock|poultry|fisher|animal",
  rights: "human rights|women's rights|rights of|justice|peace|democra|gender|refugee|displaced|equality|civic|attorney",
  leadership: "leader",
};
const FINDERS = Object.entries(TOPIC_WORDS).map(([topic, words]) => [topic, new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})`, "giu")] as const);
export const TOPICS = Object.keys(TOPIC_WORDS);

/** Up to three topics, the strongest first. A word in the title counts for three. */
export function topicsIn(title: string, text: string): string[] {
  const count = (s: string, r: RegExp) => s.match(r)?.length ?? 0;
  const found = FINDERS.map(([topic, r]) => [topic, 3 * count(title, r) + count(text, r)] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  // One passing mention next to a clear subject is not what a grant is about.
  return found.filter(([, n]) => n * 4 >= found[0][1]).slice(0, 3).map(([topic]) => topic);
}

// ---------------------------------------------------------------- Filling a listing

/** Fills only what is empty, so a person's own correction is never undone. */
export function fillGaps(o: Opportunity, r: Reader): Opportunity {
  const next: Opportunity = { ...o };
  const fit: Fit = { ...o.fit };
  if (!fit.who?.length && r.who.length) fit.who = r.who;
  if (!fit.where?.length && r.where.length) fit.where = r.where;
  if (Object.keys(fit).length) next.fit = fit;
  if (!o.theme.length) next.theme = r.topics;
  if (!o.eligibility.length) next.eligibility = r.eligibility;
  // Both official sites list grants only. Some are for fellowships, and none is a seminar or an event.
  if (!["grant", "fellowship"].includes(o.type)) next.type = next.category = "grant";
  if (o.scope === "unknown" && fit.where?.length === 1) {
    if (fit.where[0] === "Worldwide") next.scope = "global";
    else { next.scope = "country"; next.country = fit.where[0]; }
  }
  return next;
}
