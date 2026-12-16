import { collectRss } from "./sources/rss.js";
import { collectGrantsGov } from "./sources/grantsgov.js";
import { collectLlm } from "./sources/llm.js";
import { mergeOpportunities } from "./merge.js";
import type { Opportunity } from "./types.js";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  // Load .env from the current directory if present, so API keys stay out of
  // shell history. Safe to ignore if there's no .env file.
  try {
    process.loadEnvFile();
  } catch {
    /* no .env — keys come from the real environment */
  }

  const source = arg("source") ?? "all";
  const limitArg = arg("limit");
  const limit = limitArg ? Number(limitArg) : undefined;
  const dryRun = process.argv.includes("--dry-run");

  const collected: Opportunity[] = [];
  if (source === "all" || source === "rss") collected.push(...(await collectRss()));
  if (source === "all" || source === "grantsgov") collected.push(...(await collectGrantsGov(limit)));
  if (source === "all" || source === "llm") collected.push(...(await collectLlm()));

  if (dryRun) {
    console.log(`\nDry run: ${collected.length} collected (not written). Sample:`);
    for (const o of collected.slice(0, 30)) {
      console.log(`  - ${o.title} | ${o.scope}${o.country ? "/" + o.country : ""} | ${o.deadline ?? "rolling"} | ${o.type}`);
    }
    return;
  }

  const res = mergeOpportunities(collected);
  console.log(`\nDone. Added ${res.added}, skipped ${res.skipped} duplicates, dataset total ${res.total}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
