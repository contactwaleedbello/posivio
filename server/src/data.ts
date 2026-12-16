import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Opportunity } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Resolves to <project>/data/opportunities.json when running from server/build/.
// Override with the OPPORTUNITIES_DATA_PATH env var (needed for .mcpb packaging).
const DEFAULT_DATA_PATH = path.resolve(__dirname, "../../data/opportunities.json");

interface Dataset {
  schema_version: number;
  updated_at: string;
  note?: string;
  opportunities: Opportunity[];
}

export function getDataPath(): string {
  return process.env.OPPORTUNITIES_DATA_PATH || DEFAULT_DATA_PATH;
}

export function loadOpportunities(): Opportunity[] {
  const p = getDataPath();
  if (!existsSync(p)) {
    return [];
  }
  const raw = readFileSync(p, "utf-8");
  const parsed = JSON.parse(raw) as Opportunity[] | Dataset;
  if (Array.isArray(parsed)) {
    return parsed;
  }
  return parsed.opportunities ?? [];
}

export function saveOpportunities(opportunities: Opportunity[]): void {
  const p = getDataPath();
  mkdirSync(path.dirname(p), { recursive: true });
  const dataset: Dataset = {
    schema_version: 1,
    updated_at: new Date().toISOString().slice(0, 10),
    note: "Community-maintained dataset. Verify deadlines and eligibility on the official portal before applying.",
    opportunities,
  };
  const temp = `${p}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temp, JSON.stringify(dataset, null, 2) + "\n", { flag: "wx" });
    renameSync(temp, p);
  } finally {
    rmSync(temp, { force: true });
  }
}

export function addOpportunity(opportunity: Opportunity): { saved: boolean; path: string; duplicate: boolean } {
  const all = loadOpportunities();
  const existing = all.find((o) => o.id === opportunity.id);
  if (existing) {
    return { saved: false, path: getDataPath(), duplicate: true };
  }
  all.push(opportunity);
  saveOpportunities(all);
  return { saved: true, path: getDataPath(), duplicate: false };
}

export function findOpportunity(all: Opportunity[], idOrTitle: string): Opportunity | undefined {
  const lower = idOrTitle.trim().toLowerCase();
  return (
    all.find((o) => o.id.toLowerCase() === lower) ||
    all.find((o) => o.title.toLowerCase() === lower) ||
    all.find((o) => o.title.toLowerCase().includes(lower))
  );
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
