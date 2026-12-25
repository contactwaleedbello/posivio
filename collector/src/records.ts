import type { Fit, Opportunity } from "./types.js";

// Reads the official records of two government sites, and says who a listing is for, where, and what
// it is about, in a fixed set of words. The website compares them with a visitor's answers, so a word
// may only come from what the source says. A part that the source does not state is left out, and the
// website then says so.
// server/src/records.ts is an exact copy, because the server runs without collector/. server/government-test.mjs checks it.

export const WHO = ["person", "student", "researcher", "nonprofit", "business", "public"] as const;
export type Who = (typeof WHO)[number];
export type Rule = "women" | "under-35";

/** What the official record adds to a listing. Empty when the record does not say. */
export interface Reader {
  who: Who[];
  where: string[];
  topics: string[];
  eligibility: string[];
  research?: boolean; // the agency pays mostly for research
}

/** What an official record states about a grant. */
export interface OfficialFacts {
  title: string;
  deadline: string | null;
  funding: string | null;
  opened: string | null;
  // Why this record cannot confirm the listing, if it cannot.
  unsure?: string;
  // Announced, but not open yet. Its dates are estimates.
  forecast?: boolean;
  reader: Reader;
}

const ENTITIES: Record<string, string> = { nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", bull: "•", middot: "•", hellip: "…", eacute: "é", reg: "®", trade: "™" };
export const decoded = (text: string) => text.replace(/&(?:#(\d{2,6})|#x([\da-f]{2,5})|(\w+));/gi, (all, n, hex, name) => (n || hex ? String.fromCodePoint(parseInt(n ?? hex, n ? 10 : 16)) : ENTITIES[name] ?? all));
/** Text without tags. The US site sends some of its text encoded twice. */
export const plainText = (html: unknown): string => decoded(decoded(String(html ?? "")).replace(/<[^>]*>/g, " ")).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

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

/** What a notice says about applicants from other countries: yes, no, or something else that needs a person to read it. */
export function fromAbroad(note: string): "yes" | "no" | "unclear" | undefined {
  // "U.S." is written without its dots, so that a dot ends a sentence. The foreign parts of an American organisation are another matter.
  const parts = note.replace(/\bU\.\s?S\.(?:A\.)?/g, "US").replace(/(?:non-domestic \(non-US\)|foreign) components?/gi, "• components").split(/[.;•]/)
    .filter((part) => /(?:non-domestic|non-US|foreign)[- ](?:\(non-US\) |based |public )?(?:entit|institution|organi[sz]ation|non-?profit|non-governmental)/i.test(part));
  if (!parts.length) return undefined;
  if (parts.some((part) => /\b(?:not|ineligible|cannot|exclud\w*|except|no)\b/i.test(part))) return "no";
  if (parts.some((part) => /\((?:foreign (?:organi[sz]|institut)\w+)\) are eligible to apply/i.test(part))) return "yes";
  return parts.some((part) => /\b(?:only|jointly|partner\w*|collaborat\w*|cooperative|sub-?award\w*|contribut\w*|consorti\w*|if|unless)\b/i.test(part)) ? "unclear" : "yes";
}

// Where the agency ticked only "others", the notice says who can apply. These are the set phrases of two agencies.
const NSF_WHO: [RegExp, Who][] = [[/Institutions of Higher Education \(IHEs\)[^•]{0,140}campus located in the US/i, "researcher"], [/-\s?Non-profit, non-academic organizations/i, "nonprofit"], [/-\s?For-profit organizations: ?US-based/i, "business"]];
const STATE_WHO: [RegExp, Who][] = [[/^(?:registered )?(?:not-for-profit|non-?profit) org/i, "nonprofit"], [/^individuals\b/i, "person"], [/^(?:public and private |foreign )?(?:educational institutions|institutions of higher education)/i, "researcher"], [/^for[- ]profit/i, "business"], [/^govern/i, "public"]];
function whoInNotice(agency: string, note: string): Who[] {
  const text = note.replace(/\bU\.\s?S\./g, "US");
  if (agency.startsWith("NSF")) return /Proposals may only be submitted by the following/i.test(text) ? inOrder(NSF_WHO.filter(([phrase]) => phrase.test(text)).map(([, w]) => w)) : [];
  if (!agency.startsWith("DOS")) return [];
  const parts = text.split(/[.;:•]/).map((part) => part.trim().replace(/^and /, "")).filter((part) => !/\bnot\b(?!-)/i.test(part));
  return inOrder(STATE_WHO.filter(([phrase]) => parts.some((part) => phrase.test(part))).map(([, w]) => w));
}

export function usReader(record: any): Reader {
  const s = record.synopsis ?? record.forecast ?? {}, agency = String(s.agencyCode ?? "");
  const codes = new Set<string>((s.applicantTypes ?? []).map((a: any) => String(a.id)));
  // "Unrestricted" comes with "subject to any clarification" in the notice, so it does not tell us who can apply.
  const anyone = codes.has(ANYONE);
  const said = anyone ? [] : [...US_WHO].filter(([code]) => codes.has(code)).map(([, w]) => w);
  // By law, a National Research Service Award is for citizens and permanent residents. Its boxes only say which organisations may host one.
  const note = plainText(s.applicantEligibilityDesc), abroad = /\bNRSA\b|Kirschstein/.test(record.opportunityTitle) ? "no" : fromAbroad(note);
  const ticked = inOrder(said.map(([w]) => w)), who = ticked.length ? ticked : whoInNotice(agency, note);
  const eligibility = anyone
    ? ["Any type of applicant, unless the official notice says otherwise"]
    : ticked.map((w) => { const kinds = said.filter(([x, kind]) => x === w && kind).map(([, kind]) => kind); return kinds.length ? `${US_NAMES[w]}: ${kinds.join(", ")}` : US_NAMES[w]; });
  if (eligibility.length && abroad === "no") eligibility.push("Organizations outside the United States cannot apply");
  if (eligibility.length && abroad === "yes") eligibility.push("Organizations outside the United States");
  // An embassy funds work in its own country. The types of applicant are American, so they place a grant in the United States for every other agency.
  const embassy = String(s.agencyDetails?.agencyName ?? s.agencyName ?? "").match(/^U\.S\. Mission to (?:the Kingdom of )?(?!the )(.+)$/)?.[1];
  const home = agency.startsWith("DOS") ? embassy : who.length && abroad !== "unclear" ? "United States" : undefined;
  const text = plainText(s.synopsisDesc ?? s.forecastDesc);
  const named: string[] = (s.fundingActivityCategories ?? []).map((c: any) => US_TOPICS[c.id]).filter(Boolean);
  return {
    who,
    where: abroad === "yes" ? ["Worldwide"] : abroad === "no" ? ["United States"] : home ? [home] : [],
    topics: topicsFrom(named, record.opportunityTitle, text),
    eligibility,
    research: /^(?:HHS-NIH|NSF|DOD|NASA)/.test(agency) || /\bresearch\b(?! reserve)/i.test(record.opportunityTitle),
  };
}

/** An agency often ticks many subjects at once. Then only those that the notice also talks about are kept. */
function topicsFrom(ticked: string[], title: string, text: string): string[] {
  const told = topicsIn(title, text), topics = [...new Set(ticked)];
  if (!topics.length) return told;
  const kept = topics.length === 1 ? topics : told.filter((t) => topics.includes(t));
  return [...new Set([...(kept.length ? kept : topics.slice(0, 1)), ...topicsIn(title, "")])].slice(0, 3);
}

// ---------------------------------------------------------------- What a record states

const isMoney = (s: unknown): s is string => typeof s === "string" && /\d/.test(s);

// The UK site stores "until the end of 31 March" as 1 April 00:00 and shows visitors 31 March, 11:59pm.
export function ukClosingDay(stored: string | null | undefined): string | null {
  const m = stored?.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (!m) return null;
  return m[2] === "00:00" ? new Date(Date.parse(m[1]) - 864e5).toISOString().slice(0, 10) : m[1];
}

// The page keeps its text as a tree of nodes.
const plain = (node: any): string => (node?.value ?? (node?.content ?? []).map(plain).join(" "));

export function ukFacts(html: string): OfficialFacts {
  const data = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  const f = data && JSON.parse(data[1])?.props?.pageProps?.grantDetail?.fields;
  if (!f?.grantName) throw new Error("the page has no grant data");
  const min = f.grantMinimumAwardDisplay;
  const max = f.grantMaximumAwardDisplay;
  const deadline = ukClosingDay(f.grantApplicationCloseDate);
  return {
    title: f.grantName.trim(),
    deadline,
    funding: isMoney(max) ? (isMoney(min) ? `${min} to ${max}` : `Up to ${max}`) : max === "Various" ? max : null,
    opened: f.grantApplicationOpenDate?.slice(0, 10) ?? null,
    unsure: deadline ? undefined : "no closing date",
    reader: ukReader(f, `${f.grantShortDescription ?? ""} ${plain(f.grantEligibilityTab)}`),
  };
}

function usDay(s: string | null | undefined): string | null {
  const at = Date.parse(`${s?.match(/^[A-Z][a-z]{2} \d{1,2}, \d{4}/)?.[0]} UTC`);
  return Number.isNaN(at) ? null : new Date(at).toISOString().slice(0, 10);
}

export function usFacts(record: any): OfficialFacts {
  const s = record?.synopsis;
  if (!record?.opportunityTitle) throw new Error("the record has no title");
  // The site has no way to say "no closing date", so agencies type 2099.
  const day = usDay(s?.responseDate), deadline = day && day < "2090" ? day : null;
  return {
    title: plainText(record.opportunityTitle),
    deadline,
    funding: fundingAmount(s?.awardCeiling, s?.estimatedFunding),
    opened: usDay(s?.postingDate),
    unsure: !s ? "a forecast, not open yet" : !deadline ? "no closing date" : /deadlines? var(?:y|ies)|earlier than/i.test(s.responseDateDesc ?? "") ? "the deadline varies" : undefined,
    forecast: !s,
    reader: usReader(record),
  };
}

// Grants.gov sends 0, "none" or an empty value when the agency gave no amount.
function parseAmount(value: unknown): number | null {
  const n = Number(String(value ?? "").replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function fundingAmount(awardCeiling: unknown, estimatedFunding: unknown): string | null {
  const ceiling = parseAmount(awardCeiling);
  if (ceiling !== null) return `Up to $${ceiling.toLocaleString("en-US")}`;
  const estimated = parseAmount(estimatedFunding);
  // This is the money for the whole programme, not for one applicant.
  if (estimated !== null) return `~$${estimated.toLocaleString("en-US")} in total (estimated)`;
  return null;
}

// ---------------------------------------------------------------- What it is about

// The words are the starts of words in a listing's title and text.
const TOPIC_WORDS: Record<string, string> = {
  education: "school|teach|education|curricul|literacy|apprentic|internship|scholarship|doctoral|skills|learning",
  business: "business|enterprise|entrepreneur|start-?ups?\\b|sme\\b|smes\\b|supply chain|manufactur|export|scale-? ?ups?\\b|commerciali[sz]",
  community: "communit|neighbou?rhood|volunteer|housing|charit|residents|places of worship|cohesion",
  climate: "climate|environmental|natural environment|net zero|energy|emission|carbon|woodland|forest|trees?\\b|nature\\b|wildlife|conservation|biodivers|hydrogen|electric|recycl|heat network|boiler|species|birds?\\b",
  health: "health|medic|disease|cancer|hiv\\b|aids\\b|hospital|patient|clinical|asthma|alzheimer|injur|life sciences?\\b",
  arts: "arts?\\b|cultur|heritage|museum|film|music|creative|theat|festival|screen\\b|video game|historic",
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
  if (r.research && next.fit) next.fit.research = true;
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
