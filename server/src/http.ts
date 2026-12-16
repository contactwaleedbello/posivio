import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { loadOpportunities } from "./data.js";
import { registerReadTools } from "./read-tools.js";

const host = "127.0.0.1";
const port = Number(process.env.PORT ?? 3000);
const app = createMcpExpressApp({ host });

app.post("/mcp", async (req, res) => {
  // Non-browser clients omit Origin. Browser requests must be same-origin.
  if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`) {
    res.sendStatus(403);
    return;
  }
  const server = new McpServer({ name: "posivio", version: "0.1.1" });
  registerReadTools(server, () => loadOpportunities().filter(o => o.added_by !== "local-mcp-user"));
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.once("close", () => { void server.close(); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request failed:", error);
    if (!res.headersSent) res.status(500).json({ jsonrpc: "2.0", id: null, error: { code: -32603, message: "Internal server error" } });
  }
});

app.all("/mcp", (_req, res) => { res.set("Allow", "POST").sendStatus(405); });
app.listen(port, host, () => console.error(`Posivio read-only MCP: http://${host}:${port}/mcp`));
