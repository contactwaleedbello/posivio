import { LLM_URLS, llmConfig } from "../config.js";
import { buildOpportunity, htmlToTextWithLinks, splitSentences } from "../normalize.js";
import type { Opportunity } from "../types.js";

async function llmComplete(prompt: string): Promise<string> {
  const cfg = llmConfig();
  if (!cfg.apiKey) throw new Error("LLM_API_KEY not set");
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  if (cfg.provider === "anthropic") {
    headers["x-api-key"] = cfg.apiKey;
    headers["anthropic-version"] = "2023-06-01";
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: cfg.model || "claude-sonnet-4-5",
        max_tokens: 4000,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const j: any = await res.json();
    return (j.content ?? []).map((c: any) => c.text ?? "").join("");
  }

  if (cfg.provider === "openai") {
    headers["Authorization"] = `Bearer ${cfg.apiKey}`;
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers,
      body: JSON.stringify({ model: cfg.model || "gpt-4o-mini", messages: [{ role: "user", content: prompt }] }),
    });
    const j: any = await res.json();
    return j.choices?.[0]?.message?.content ?? "";
  }

  if (cfg.provider === "gemini") {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${cfg.model || "gemini-3.5-flash-lite"}:generateContent?key=${cfg.apiKey}`,
      { method: "POST", headers, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) },
    );
    const j: any = await res.json();
    return (j.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? "").join("");
  }

  throw new Error(`Unknown LLM_PROVIDER: ${cfg.provider}`);
}

function extractJsonArray(s: string): string {
  const start = s.indexOf("[");
  const end = s.lastIndexOf("]");
  return start >= 0 && end > start ? s.slice(start, end + 1) : s;
}

// Strong signals that an item is a procurement tender, not a funding opportunity.
const PROCUREMENT_SKIP = [
  "procurement", "tender", "rfq", "itb", "invitation to bid", "supplier", "vendor",
  "quotation", "installation of", "hotel services", "construction", "cleaning",
  "aseo", "suministros", "fourniture", "provisión", "kits humanitarios",
];

// Expand paginated sources into a flat list of page URLs (page=N convention).
function expandLlmUrls(): string[] {
  const urls: string[] = [];
  for (const s of LLM_URLS) {
    if (s.pages) {
      for (let i = 1; i <= s.pages; i++) {
        urls.push(i === 1 ? s.url : `${s.url}?page=${i}`);
      }
    } else {
      urls.push(s.url);
    }
  }
  return urls;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const PROMPT = `Extract funding opportunities from the page text below. ONLY extract grants, fellowships, scholarships, awards, and calls for proposals that FUND organizations or individuals to do their own work, and internships. Return ONLY a JSON array of objects, no prose or markdown. Each object must have these keys:
{"title": string, "type": "grant"|"fellowship"|"internship"|"seminar"|"event"|"other", "organization": string, "description": string, "eligibility": string, "deadline": "YYYY-MM-DD"|null, "application_link": string, "funding_amount": string|null, "scope": "global"|"africa"|"thematic"|"country"|"unknown", "country": string|null}
EXCLUDE procurement, tenders, RFQs/RFIs, invitations to bid, supplier/vendor notices, requests for goods/services/construction, jobs, and consulting contracts. For application_link, use the URL shown in parentheses after a title when present. Set scope to "global" ONLY if the page says applicants from most countries can apply; international travel, partners or audiences do not count. Set scope to "country" and fill in country if applicants or projects must be in one country. If the page does not say who can apply, set scope to "unknown" and country to null. Use null or "" for unknown fields. Ignore news, articles, and non-opportunity content.

PAGE TEXT:
`;

export async function collectLlm(): Promise<Opportunity[]> {
  const cfg = llmConfig();
  if (!cfg.apiKey) {
    console.log("[llm] skipped — LLM_API_KEY not set (set it to enable this tier).");
    return [];
  }
  if (LLM_URLS.length === 0) {
    console.log("[llm] skipped — no URLs in LLM_URLS.");
    return [];
  }

  const urls = expandLlmUrls();
  console.log(`[llm] fetching ${urls.length} page(s)`);
  const out: Opportunity[] = [];
  for (const url of urls) {
    try {
      const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" } });
      const html = await res.text();
      const text = htmlToTextWithLinks(html, url).slice(0, 30000);
      const raw = await llmComplete(PROMPT + text);
      const jsonStr = extractJsonArray(raw);
      if (!jsonStr) continue; // no opportunities on this page
      const json = JSON.parse(jsonStr);
      for (const o of json) {
        if (!o?.title || !o?.application_link) continue;
        // Defense-in-depth: drop procurement/tender noise even if the LLM
        // missed the exclusion in the prompt.
        const check = `${o.title} ${o.description || ""}`.toLowerCase();
        if (PROCUREMENT_SKIP.some((k) => check.includes(k))) continue;
        out.push(
          buildOpportunity({
            title: o.title,
            link: o.application_link,
            description: o.description || "",
            organization: o.organization,
            type: o.type,
            scope: o.scope,
            country: o.country ?? null,
            deadline: o.deadline ?? null,
            funding: o.funding_amount ?? null,
            source: url,
            eligibility: o.eligibility ? splitSentences(String(o.eligibility)) : undefined,
          }),
        );
      }
    } catch (err) {
      console.error(`[llm] failed ${url}:`, err instanceof Error ? err.message : err);
    }
    await sleep(4000); // stay under rate limits between pages
  }
  return out;
}
