import { pathToFileURL } from "node:url";
import { loadDataset, saveDataset } from "./merge.js";
import { fundingAmount } from "./sources/grantsgov.js";
import type { Opportunity } from "./types.js";
import { today } from "./types.js";

// Compares listings with the official page they link to, for the two government sites that
// publish their facts as data. Our deadline and amount are set to the official ones, and the
// date of the comparison is recorded in `official_check`. That is not a review: nobody has
// read the page, and nothing here says who can apply.

export interface OfficialFacts {
  title: string;
  deadline: string | null;
  funding: string | null;
  opened: string | null;
  // Why this record cannot confirm the listing, if it cannot.
  unsure?: string;
}

const UK = "find-government-grants.service.gov.uk";
const US = "www.grants.gov";

const isMoney = (s: unknown): s is string => typeof s === "string" && /\d/.test(s);

// The UK site stores "until the end of 31 March" as 1 April 00:00 and shows visitors 31 March, 11:59pm.
export function ukClosingDay(stored: string | null | undefined): string | null {
  const m = stored?.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  if (!m) return null;
  return m[2] === "00:00" ? new Date(Date.parse(m[1]) - 864e5).toISOString().slice(0, 10) : m[1];
}

export function ukFacts(html: string): OfficialFacts {
  const data = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  const f = data && JSON.parse(data[1])?.props?.pageProps?.grantDetail?.fields;
  if (!f?.grantName) throw new Error("the page has no grant data");
  const min = f.grantMinimumAwardDisplay;
  const max = f.grantMaximumAwardDisplay;
  const deadline = ukClosingDay(f.grantApplicationCloseDate);
  return {
    title: f.grantName,
    deadline,
    funding: isMoney(max) ? (isMoney(min) ? `${min} to ${max}` : `Up to ${max}`) : max === "Various" ? max : null,
    opened: f.grantApplicationOpenDate?.slice(0, 10) ?? null,
    unsure: deadline ? undefined : "no closing date",
  };
}

function usDay(s: string | null | undefined): string | null {
  const at = Date.parse(`${s?.match(/^[A-Z][a-z]{2} \d{1,2}, \d{4}/)?.[0]} UTC`);
  return Number.isNaN(at) ? null : new Date(at).toISOString().slice(0, 10);
}

export function usFacts(record: any): OfficialFacts {
  const s = record?.synopsis;
  if (!record?.opportunityTitle) throw new Error("the record has no title");
  const deadline = usDay(s?.responseDate);
  return {
    title: record.opportunityTitle,
    deadline,
    funding: fundingAmount(s?.awardCeiling, s?.estimatedFunding),
    opened: usDay(s?.postingDate),
    unsure: !s ? "a forecast, not open yet" : !deadline ? "no closing date" : /deadlines? var(?:y|ies)|earlier than/i.test(s.responseDateDesc ?? "") ? "the deadline varies" : undefined,
  };
}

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
  const why = sameGrant(o.title, facts.title) ? facts.unsure : `the page is now about “${facts.title.trim()}”`;
  if (why) return { state: "unsure", note: why, listing: bare };
  const changes: string[] = [];
  const next: Opportunity = { ...bare };
  if (o.deadline !== facts.deadline) {
    changes.push(`deadline ${o.deadline} → ${facts.deadline}`);
    next.deadline = facts.deadline;
  }
  if (!sameAmount(o.funding_amount, facts.funding)) {
    changes.push(`amount ${o.funding_amount} → ${facts.funding}`);
    next.funding_amount = facts.funding;
  }
  if (next.deadline && next.deadline < date) next.status = "closed";
  else if (o.status === "closed") next.status = "active";
  next.official_check = { date, source: o.application_link, fields: ["deadline", "funding_amount"], opened: facts.opened };
  return { state: changes.length ? "corrected" : "matched", note: changes.join("; "), listing: next };
}

// null means the site answered that the page no longer exists. Any other failure throws.
export async function readOfficial(link: string): Promise<OfficialFacts | null> {
  const url = new URL(link);
  const signal = AbortSignal.timeout(20000);
  if (url.host === US) {
    const res = await fetch("https://api.grants.gov/v1/api/fetchOpportunity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opportunityId: Number(url.pathname.split("/").pop()) }),
      signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return usFacts((await res.json())?.data);
  }
  const res = await fetch(url, { redirect: "manual", signal });
  if (res.status === 404 || res.status === 410 || /page-not-found/.test(res.headers.get("location") ?? "")) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return ukFacts(await res.text());
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const all = loadDataset();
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
