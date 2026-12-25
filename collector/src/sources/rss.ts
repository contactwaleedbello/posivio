import Parser from "rss-parser";
import { RSS_FEEDS } from "../config.js";
import { buildOpportunity, extractOrganization, stripHtml } from "../normalize.js";
import type { Opportunity } from "../types.js";

const parser = new Parser();

// Titles that are advice/articles/list posts, not actual open opportunities.
const SKIP_PATTERNS = [
  /sample proposal/i,
  /\bways to\b/i,
  /\bhow to (ask|request)\b/i,
  /\bfunding sources\b/i,
  /\bwhere .* can seek funding\b/i,
  /costs .* overlook/i,
  /\bshow donors\b/i,
  /\bhot jobs?\b/i,
  /\bjob opportunities\b/i,
  /\btrainee\b/i,
  /weekly roundup/i,
  /^top \d+\+/i,
  /^new scholarships in/i,
];
/** True for a title that is no opening someone can apply to. Internships are openings, and jobs are not. */
export const skipped = (title: string) => SKIP_PATTERNS.some((re) => re.test(title));

const FEED_TIMEOUT_MS = 15000;
const MAX_ITEMS_PER_FEED = 40;

export async function collectRss(): Promise<Opportunity[]> {
  const out: Opportunity[] = [];
  for (const feed of RSS_FEEDS) {
    try {
      const res = await fetch(feed.url, {
        signal: AbortSignal.timeout(FEED_TIMEOUT_MS),
        headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" },
      });
      if (!res.ok) {
        console.error(`[rss] ${feed.url} -> HTTP ${res.status}`);
        continue;
      }
      const parsed = await parser.parseString(await res.text());

      for (const raw of (parsed.items ?? []).slice(0, MAX_ITEMS_PER_FEED)) {
        const item = raw as unknown as {
          title?: string;
          link?: string;
          contentSnippet?: string;
          content?: string;
          summary?: string;
          categories?: string[];
        };
        const title = item.title?.trim() ?? "";
        const link = item.link?.trim() ?? "";
        if (!title || !link) continue;
        if (skipped(title)) continue;

        const description = item.contentSnippet || item.content || item.summary || "";
        const rule = feed.countryByCategory;
        const limited = rule && item.categories?.some((c) => rule.categories.includes(c));
        out.push(
          buildOpportunity({
            title,
            link,
            description,
            organization: extractOrganization(feed.organizationFrom, title, stripHtml(description), item.categories),
            scope: limited ? "country" : feed.scope,
            country: limited ? rule.country : feed.country,
            source: feed.url,
            tags: item.categories?.filter((c) => c.length > 1 && c.length < 40),
          }),
        );
      }
    } catch (err) {
      console.error(`[rss] failed ${feed.url}:`, err instanceof Error ? err.message : err);
    }
  }
  return out;
}
