import { readFileSync } from "node:fs";
import path from "node:path";

export * from "./format.js";

const DATA_PATH = path.resolve(process.cwd(), "..", "data", "opportunities.json");

/** Load the community dataset at build time (server components only). */
export function loadOpportunities() {
  const raw = readFileSync(DATA_PATH, "utf-8");
  const parsed = JSON.parse(raw);
  const list = Array.isArray(parsed) ? parsed : parsed.opportunities ?? [];
  // Local-only saves made through the stdio server never belong on the public site.
  return list.filter((o) => o.added_by !== "local-mcp-user");
}
