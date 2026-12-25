import { isClosed, type Opportunity } from "./types.js";

// Search returns results in priority order: global → africa → thematic → country,
// so a user is never limited to their own country. Listings with an unknown scope come
// last. When a free-text query is present, relevance (number of matching terms) takes
// precedence over scope.
const SCOPE_PRIORITY: Record<string, number> = {
  global: 0,
  africa: 1,
  thematic: 2,
  country: 3,
  unknown: 4,
};

export interface SearchOptions {
  query?: string;
  type?: string;
  scope?: string;
  country?: string;
  theme?: string;
  deadlineBefore?: string;
  deadlineAfter?: string;
  openOnly?: boolean;
}

function haystack(o: Opportunity): string {
  return [
    o.title,
    o.organization,
    o.description,
    o.category,
    ...(o.tags ?? []),
    ...(o.theme ?? []),
    ...(o.eligibility ?? []),
  ]
    .join(" ")
    .toLowerCase();
}

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length >= 2 && !FILLERS.has(t));
}

// Words that say nothing about a listing. "grants for women in Kenya" is a search for grants, women and Kenya.
const FILLERS = new Set(["a", "an", "and", "any", "are", "at", "by", "for", "from", "in", "is", "of", "on", "or", "that", "the", "to", "with"]);

function matchScore(o: Opportunity, tokens: string[]): number {
  // As on the website, a word matches the start of a word: "art" does not find "participation".
  const words = ` ${tokenize(haystack(o)).join(" ")}`;
  return tokens.filter((t) => words.includes(` ${t}`)).length;
}

function compareDeadline(a: Opportunity, b: Opportunity): number {
  const ad = a.deadline ?? "9999-12-31";
  const bd = b.deadline ?? "9999-12-31";
  return ad.localeCompare(bd);
}

/** Every match, best first. The caller decides how many to show. */
export function searchOpportunities(all: Opportunity[], opts: SearchOptions = {}): Opportunity[] {
  let results = all.slice();

  const queryTokens = opts.query ? tokenize(opts.query) : [];
  const hasQuery = queryTokens.length > 0;

  if (opts.openOnly !== false) {
    results = results.filter((o) => !isClosed(o));
  }
  if (opts.type) {
    results = results.filter((o) => o.type === opts.type);
  }
  if (opts.scope) {
    results = results.filter((o) => o.scope === opts.scope);
  }
  if (opts.country) {
    const c = opts.country.toLowerCase();
    results = results.filter((o) => (o.country ?? "").toLowerCase().includes(c));
  }
  if (opts.theme) {
    const t = opts.theme.toLowerCase();
    results = results.filter(
      (o) =>
        (o.theme ?? []).some((x) => x.toLowerCase().includes(t)) ||
        (o.tags ?? []).some((x) => x.toLowerCase().includes(t)) ||
        o.category.toLowerCase().includes(t),
    );
  }
  if (opts.deadlineBefore) {
    results = results.filter((o) => o.deadline && o.deadline <= opts.deadlineBefore!);
  }
  if (opts.deadlineAfter) {
    results = results.filter((o) => o.deadline && o.deadline >= opts.deadlineAfter!);
  }

  // Free-text relevance scoring: keep anything matching at least one term,
  // and remember each item's score for sorting.
  const score = new Map<string, number>();
  if (hasQuery) {
    results = results.filter((o) => {
      const s = matchScore(o, queryTokens);
      if (s > 0) score.set(o.id, s);
      return s > 0;
    });
  }

  results.sort((a, b) => {
    if (hasQuery) {
      const sa = score.get(a.id) ?? 0;
      const sb = score.get(b.id) ?? 0;
      if (sa !== sb) return sb - sa; // more matching terms first
    }
    // Posivio's own listings first. There are many more government grants.
    const own = +(a.added_by === "government") - +(b.added_by === "government");
    if (own !== 0) return own;
    const pa = SCOPE_PRIORITY[a.scope] ?? 4;
    const pb = SCOPE_PRIORITY[b.scope] ?? 4;
    if (pa !== pb) return pa - pb;
    const d = compareDeadline(a, b);
    if (d !== 0) return d;
    return a.title.localeCompare(b.title);
  });

  return results;
}
