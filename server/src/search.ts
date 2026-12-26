import { asWords, ideasIn, lookUp } from "./find.js";
import { GROUPS, PLACES } from "./fit.js";
import { forMatching } from "./listing.js";
import { isClosed, type Opportunity } from "./types.js";

// Without words, search returns results in priority order: global → africa → thematic → country,
// so a user is never limited to their own country. Listings with an unknown scope come last.
// With words, the listings that fit them best come first, and what people in Africa can apply for comes
// before the rest unless the words name another place. find.js reads the words, as on the website.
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

const LONGEST = 300; // longer than any search, so that one request cannot hold up the server
const WHERE = { places: PLACES, groups: GROUPS };

/** What searching compares. Each listing is read once. */
const shapes = new WeakMap<Opportunity, object>();
function shape(o: Opportunity) {
  let made = shapes.get(o);
  if (!made) {
    const text = [o.title, o.type, o.organization, o.description, o.category, o.country, o.region, ...(o.tags ?? []), ...(o.theme ?? []), ...(o.eligibility ?? [])].filter(Boolean).join(" ");
    made = { ...forMatching(o), name: asWords(`${o.title} ${o.organization ?? ""}`), text: asWords(text), about: ideasIn(text), own: o.added_by !== "government", o };
    shapes.set(o, made);
  }
  return { ...made, closed: isClosed(o) };
}

function compareDeadline(a: Opportunity, b: Opportunity): number {
  const ad = a.deadline ?? "9999-12-31";
  const bd = b.deadline ?? "9999-12-31";
  return ad.localeCompare(bd);
}

/** Every match, best first. The caller decides how many to show. `sure` is false when no listing has all the words, and these are only the closest. The last `near` only come close. */
export function searchOpportunities(all: Opportunity[], opts: SearchOptions = {}): { found: Opportunity[]; sure: boolean; near: number } {
  let results = all.slice();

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

  results.sort((a, b) => {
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

  if (!opts.query?.trim()) return { found: results, sure: true, near: 0 };
  const { all: found, sure, near, ask } = lookUp(results.map(shape), opts.query.slice(0, LONGEST), WHERE, new Date().toISOString().slice(0, 10));
  if (!ask.kind && !ask.who && !ask.place && !ask.about.length && !ask.rest.length) return { found: results, sure: true, near: 0 }; // only small words, such as "for the"
  return { found: found.map((l: { o: Opportunity }) => l.o), sure, near };
}
