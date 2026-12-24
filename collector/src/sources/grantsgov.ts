import { GRANTS_GOV } from "../config.js";
import { buildOpportunity, stripHtml, splitSentences } from "../normalize.js";
import type { Opportunity } from "../types.js";

interface Hit {
  id: string;
  number: string;
  title: string;
  agency: string;
  openDate: string;
  closeDate: string;
  oppStatus: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function mmddyyyyToIso(s: string): string | null {
  const m = s?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const pad = (n: string) => n.padStart(2, "0");
  return `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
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

async function post(url: string, body: unknown): Promise<any> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

export async function collectGrantsGov(limit = GRANTS_GOV.maxDetailFetches): Promise<Opportunity[]> {
  const out: Opportunity[] = [];

  const search = await post(`${GRANTS_GOV.base}/search2`, {
    keyword: "",
    oppStatuses: GRANTS_GOV.statuses,
    eligibilities: GRANTS_GOV.eligibilities,
    sortBy: "openDate|desc",
    rows: Math.min(limit * 2, 200),
    startRecordNum: 0,
  });
  const hits: Hit[] = search?.data?.oppHits ?? [];
  console.log(`[grantsgov] ${hits.length} hits, fetching details for up to ${limit}`);

  for (const hit of hits.slice(0, limit)) {
    try {
      const detail = await post(`${GRANTS_GOV.base}/fetchOpportunity`, { opportunityId: Number(hit.id) });
      const syn = detail?.data?.synopsis ?? {};
      const description = syn.synopsisDesc ? stripHtml(syn.synopsisDesc) : "";

      // Skip research/technical grants that don't fit the non-profit audience.
      const haystack = `${hit.title} ${description}`.toLowerCase();
      if (GRANTS_GOV.skipKeywords.some((k) => haystack.includes(k))) {
        continue;
      }

      const eligibility = syn.applicantEligibilityDesc
        ? splitSentences(stripHtml(syn.applicantEligibilityDesc))
        : [];
      const deadline = hit.closeDate ? mmddyyyyToIso(hit.closeDate) : null;
      const funding = fundingAmount(syn.awardCeiling, syn.estimatedFunding);

      out.push(
        buildOpportunity({
          title: hit.title,
          link: `https://www.grants.gov/search-results-detail/${hit.id}`,
          description,
          organization: hit.agency,
          type: "grant",
          scope: "country",
          country: "United States",
          deadline,
          funding,
          source: "https://api.grants.gov",
          eligibility,
        }),
      );
    } catch (err) {
      console.error(`[grantsgov] fetchOpportunity failed (${hit.id}):`, err instanceof Error ? err.message : err);
    }
    await sleep(150);
  }

  return out;
}
