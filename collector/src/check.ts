import { pathToFileURL } from "node:url";
import { loadDataset, saveDataset } from "./merge.js";
import { fillGaps, ukFacts, usFacts, type OfficialFacts } from "./records.js";
import { stripHtml } from "./normalize.js";
import type { Opportunity } from "./types.js";
import { today } from "./types.js";

// Compares listings with the official page they link to, for the two government sites that
// publish their facts as data. Our deadline and amount are set to the official ones, and the
// date of the comparison is recorded in `official_check`. That is not a review: nobody has
// read the page. Who can apply, where, and the subject are taken from the page too, but only to
// fill gaps. They are never compared.

const UK = "find-government-grants.service.gov.uk";
const US = "www.grants.gov";
const US_PAGE = `https://${US}/search-results-detail/`;
const US_API = "https://api.grants.gov";
// A feed that lists US grants from Grants.gov under their official names.
const US_FEED = "https://grantsfornonprofits.org/feed.xml";

const wordsIn = (t: string) => t.toLowerCase().replace(/&[a-z]+;/g, " ").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1);

// Every word of our title must be in the official one, so a page reused for another grant confirms nothing.
export function sameGrant(ours: string, official: string): boolean {
  const theirs = new Set(wordsIn(official));
  return wordsIn(ours).every((w) => theirs.has(w));
}

const numbers = (t: string | null) => (t ?? "").match(/[£$]?\d[\d,.]*(?: ?(?:million|billion))?/g) ?? [];

// "Up to £520,000" and "From £1 to £520,000" state the official "£1 to £520,000" in other words.
export function sameAmount(ours: string | null, official: string | null): boolean {
  if (ours === official) return true;
  const a = numbers(ours);
  const b = numbers(official);
  if (!a.length || /total/.test(ours!) !== /total/.test(official ?? "")) return false;
  return a.length === b.length ? a.every((n, i) => n === b[i]) : /^up to/i.test(ours!) && a.at(-1) === b.at(-1);
}

export type Outcome = { state: "matched" | "corrected" | "unsure"; note: string; listing: Opportunity };

export function applyFacts(o: Opportunity, facts: OfficialFacts, date: string): Outcome {
  const { official_check: _old, ...bare } = o;
  const same = sameGrant(o.title, facts.title);
  const why = same ? facts.unsure : `the page is now about “${facts.title.trim()}”`;
  if (why && !same) return { state: "unsure", note: why, listing: bare };
  const next = fillGaps(bare, facts.reader);
  // A forecast's dates are estimates, so it has no deadline yet.
  if (why) return { state: "unsure", note: why, listing: facts.forecast ? { ...next, status: "upcoming", deadline: null } : next };
  const changes: string[] = [];
  if (o.deadline !== facts.deadline) {
    changes.push(`deadline ${o.deadline} → ${facts.deadline}`);
    next.deadline = facts.deadline;
  }
  if (!sameAmount(o.funding_amount, facts.funding)) {
    changes.push(`amount ${o.funding_amount} → ${facts.funding}`);
    next.funding_amount = facts.funding;
  }
  next.status = next.deadline && next.deadline < date ? "closed" : facts.opened && facts.opened > date ? "upcoming" : "active";
  // With the official day, the listing opens by itself.
  if (next.status === "upcoming" && facts.opened) next.opens = facts.opened;
  else delete next.opens;
  next.official_check = { date, source: o.application_link, fields: ["deadline", "funding_amount"], opened: facts.opened };
  return { state: changes.length ? "corrected" : "matched", note: changes.join("; "), listing: next };
}

async function askUs(call: string, body: unknown): Promise<any> {
  const res = await fetch(`${US_API}/v1/api/${call}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json())?.data;
}

const name = (t: string) => wordsIn(stripHtml(t)).join(" ");

/** The one official record with exactly this title. With several, the one with our deadline. */
export function pickRecord(o: Opportunity, hits: { id: string; title: string; closeDate?: string }[]): string | null {
  const day = o.deadline?.replace(/^(\d+)-(\d+)-(\d+)$/, "$2/$3/$1");
  const same = hits.filter((h) => name(h.title) === name(o.title));
  return (same.length === 1 ? same[0] : same.find((h) => day && h.closeDate === day))?.id ?? null;
}

/** Moves a listing from the public feed to its official page, with the official description. */
export function moveToRecord(o: Opportunity, id: string, record: any): Opportunity {
  const s = record.synopsis ?? record.forecast ?? {};
  return { ...o, application_link: US_PAGE + id, source: US_API, description: stripHtml(String(s.synopsisDesc ?? s.forecastDesc ?? "")).slice(0, 600) || o.description };
}

// null means the site answered that the page no longer exists. Any other failure throws.
export async function readOfficial(link: string): Promise<OfficialFacts | null> {
  const url = new URL(link);
  const signal = AbortSignal.timeout(20000);
  if (url.host === US) {
    return usFacts(await askUs("fetchOpportunity", { opportunityId: Number(url.pathname.split("/").pop()) }));
  }
  const res = await fetch(url, { redirect: "manual", signal });
  if (res.status === 404 || res.status === 410 || /page-not-found/.test(res.headers.get("location") ?? "")) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return ukFacts(await res.text());
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const all = loadDataset();
  for (const [i, o] of all.entries()) {
    if (o.source !== US_FEED || o.status === "closed") continue;
    try {
      const id = pickRecord(o, (await askUs("search2", { keyword: wordsIn(o.title).join(" ").slice(0, 120), oppStatuses: "forecasted|posted", rows: 25 }))?.oppHits ?? []);
      if (!id || all.some((x) => x.application_link === US_PAGE + id)) continue;
      all[i] = moveToRecord(o, id, await askUs("fetchOpportunity", { opportunityId: Number(id) }));
      console.log(`official page found: ${o.title}`);
    } catch (err) {
      console.error(`failed: ${o.title} — ${err instanceof Error ? err.message : err}`);
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  const official = all.map((o, i) => ({ o, i })).filter(({ o }) => URL.canParse(o.application_link) && [UK, US].includes(new URL(o.application_link).host));
  const tally = { matched: 0, corrected: 0, unsure: 0, gone: 0, failed: 0 };
  let next = 0;
  // Three at a time, with a pause, to be gentle with both sites.
  await Promise.all([1, 2, 3].map(async () => {
    while (next < official.length) {
      const { o, i } = official[next++];
      try {
        const facts = await readOfficial(o.application_link);
        if (facts) {
          const r = applyFacts(o, facts, today());
          all[i] = r.listing;
          tally[r.state]++;
          if (r.state !== "matched") console.log(`${r.state}: ${o.title} — ${r.note}`);
        } else {
          const { official_check: _old, ...bare } = o;
          all[i] = { ...bare, status: "closed" };
          tally.gone++;
          console.log(`gone: ${o.title} — deadline was ${o.deadline}`);
        }
      } catch (err) {
        // Keep the listing and its last check date as they are.
        tally.failed++;
        console.error(`failed: ${o.title} — ${err instanceof Error ? err.message : err}`);
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  }));
  console.log(`\n${official.length} of ${all.length} listings link to an official government page.`, tally);
  if (!dryRun && tally.failed < official.length) saveDataset(all);
  if (tally.failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
