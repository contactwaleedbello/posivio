// Smoke test: connects to the compiled MCP server over stdio and exercises every tool.
// Run: node smoke-test.mjs
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_SRC = path.resolve(__dirname, "../data/opportunities.json");

// Use a temp copy of the data so save_opportunity doesn't touch the real dataset.
const tmpDir = mkdtempSync(path.join(tmpdir(), "opp-mcp-"));
const DATA_TMP = path.join(tmpDir, "opportunities.json");
copyFileSync(DATA_SRC, DATA_TMP);

// Serve the dataset over local HTTP for refresh_data. It is too large to pass in an
// environment variable: Linux rejects any single value over 128 KB (spawn E2BIG).
const dataServer = createServer((_req, res) => {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(readFileSync(DATA_SRC));
});
await new Promise((resolve, reject) => {
  dataServer.once("error", reject);
  dataServer.listen(0, "127.0.0.1", resolve);
});

const transport = new StdioClientTransport({
  command: "node",
  args: [path.resolve(__dirname, "build/index.js")],
  env: { ...process.env, HOME: tmpDir, OPPORTUNITIES_DATA_PATH: DATA_TMP,
    OPPORTUNITIES_DATA_URL: `http://127.0.0.1:${dataServer.address().port}/opportunities.json` },
});

const client = new Client({ name: "smoke-test", version: "1.0.0" });
await client.connect(transport);

function show(label, result) {
  console.log("\n================ " + label + " ================");
  const text = (result.content || [])
    .map((c) => (c.type === "text" ? c.text : JSON.stringify(c)))
    .join("\n");
  console.log(text);
  if (result.isError) console.log("!! isError = true");
  console.log("==========================================");
}

// 1. List tools
const tools = await client.listTools();
console.log("TOOLS AVAILABLE:");
for (const t of tools.tools) {
  console.log(`  - ${t.name}: ${(t.description || "").slice(0, 80)}...`);
}

// 2. search_opportunities (no filters)
show("search_opportunities (default)", await client.callTool({ name: "search_opportunities", arguments: { limit: 5 } }));

// 3. search_opportunities (query + type)
show("search_opportunities (query='climate')", await client.callTool({ name: "search_opportunities", arguments: { query: "climate", limit: 5 } }));
show("search_opportunities (query='women climate')", await client.callTool({ name: "search_opportunities", arguments: { query: "women climate", limit: 5 } }));
show("search_opportunities (type='fellowship', scope='africa')", await client.callTool({ name: "search_opportunities", arguments: { type: "fellowship", scope: "africa", limit: 5 } }));

// Listings whose scope is unknown must rank below every known scope, with and without a query. With words, Africa comes first.
const { searchOpportunities } = await import("./build/search.js");
const byScope = ["unknown", "country", "thematic", "africa", "global"].map((scope) => ({
  id: scope, title: "Water grant", type: "grant", organization: "", scope, category: "grant", description: "", deadline: null, status: "active",
}));
for (const [query, first] of [[undefined, ["global", "africa"]], ["water", ["africa", "global"]]]) {
  assert.deepEqual(searchOpportunities(byScope, { query }).found.map((o) => o.scope), [...first, "thematic", "country", "unknown"]);
}
const unknownScope = await client.callTool({ name: "search_opportunities", arguments: { scope: "unknown", limit: 1 } });
assert.match(unknownScope.content[0].text, /scope: unknown — check the listing for who can apply/);

// find_matches
show("find_matches (nonprofit in Kenya, health)", await client.callTool({ name: "find_matches", arguments: { who: "nonprofit", country: "Kenya", topics: ["health"], women: true, limit: 3 } }));

// 4. get_opportunity
show("get_opportunity (id='tony-elumelu-foundation')", await client.callTool({ name: "get_opportunity", arguments: { opportunity_id: "tony-elumelu-foundation" } }));

// 5. get_application_tips
show("get_application_tips (id='echoing-green-fellowship')", await client.callTool({ name: "get_application_tips", arguments: { opportunity_id: "echoing-green-fellowship" } }));

// 6. schedule_application
show("schedule_application (id='rhodes-scholarship')", await client.callTool({ name: "schedule_application", arguments: { opportunity_id: "rhodes-scholarship" } }));

// 7. save_opportunity
show("save_opportunity", await client.callTool({ name: "save_opportunity", arguments: {
  title: "Test Grant for Clean Water",
  type: "grant",
  organization: "Example Foundation",
  scope: "thematic",
  description: "A seed grant for community clean-water projects.",
  eligibility: "Non-profits; demonstrated community impact",
  deadline: "2027-06-30",
  application_link: "https://example.org/clean-water",
  funding_amount: "$5,000",
  theme: "climate",
} }));

// Refresh twice: a local save must survive, without creating duplicates.
for (let i = 0; i < 2; i++) {
  const refreshed = await client.callTool({ name: "refresh_data", arguments: {} });
  assert.ok(!refreshed.isError, JSON.stringify(refreshed.content));
  const rows = JSON.parse(readFileSync(DATA_TMP, "utf8")).opportunities;
  assert.equal(rows.filter(o => o.id === "test-grant-for-clean-water").length, 1);
}

await client.close();
dataServer.close();
rmSync(tmpDir, { recursive: true, force: true });
console.log("\nDone. Temp data cleaned up.");
