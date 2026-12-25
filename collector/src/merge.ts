import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Opportunity } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = process.env.OPPORTUNITIES_DATA_PATH || path.resolve(__dirname, "../../data/opportunities.json");

interface Dataset {
  schema_version: number;
  updated_at: string;
  note?: string;
  opportunities: Opportunity[];
}

export function loadDataset(): Opportunity[] {
  if (!existsSync(DATA_PATH)) return [];
  const raw = readFileSync(DATA_PATH, "utf-8");
  const parsed = JSON.parse(raw) as Opportunity[] | Dataset;
  return Array.isArray(parsed) ? parsed : parsed.opportunities ?? [];
}

export function saveDataset(opportunities: Opportunity[]): void {
  mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  const dataset: Dataset = {
    schema_version: 1,
    updated_at: new Date().toISOString().slice(0, 10),
    note: "Community + collected dataset. Verify deadlines and eligibility on the official portal before applying.",
    opportunities,
  };
  writeFileSync(DATA_PATH, JSON.stringify(dataset, null, 2) + "\n", "utf-8");
}

/** The same words in another order, or with another "the", name the same opportunity. Two feeds often carry it. */
export const nameKey = (title: string): string =>
  [...new Set(title.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w && !["a", "an", "and", "for", "in", "of", "the", "to"].includes(w)))].sort().join(" ");

export function mergeOpportunities(newOnes: Opportunity[]): { added: number; skipped: number; total: number } {
  const existing = loadDataset();
  const ids = new Set(existing.map((o) => o.id));
  const names = new Set(existing.map((o) => nameKey(o.title)));
  let added = 0;
  let skipped = 0;
  for (const o of newOnes) {
    if (!o.id || ids.has(o.id) || names.has(nameKey(o.title))) {
      skipped++;
      continue;
    }
    existing.push(o);
    ids.add(o.id);
    names.add(nameKey(o.title));
    added++;
  }
  if (added > 0) saveDataset(existing);
  return { added, skipped, total: existing.length };
}
