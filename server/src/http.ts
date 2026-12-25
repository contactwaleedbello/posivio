import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { getOAuthProtectedResourceMetadataUrl, mcpAuthRouter } from "@modelcontextprotocol/sdk/server/auth/router.js";
import { requireBearerAuth } from "@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js";
import { loadOpportunities } from "./data.js";
import { registerReadTools } from "./read-tools.js";
import { createPosivioAuthProvider, SUPPORTED_SCOPES } from "./auth.js";
import { assistantOf, Numbers } from "./numbers.js";
import { countFromPages, numbersPage } from "./numbers-page.js";
import { siteReader } from "./site.js";
import { cards, details } from "./public-numbers.js";
import { serveWebsite } from "./website.js";
import { GovernmentGrants } from "./government.js";
import { forWebsite } from "./more.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(path.resolve(__dirname, "../package.json"), "utf-8")) as { version: string };
const SERVER_VERSION = pkg.version;

// --- Configuration -----------------------------------------------------------
// HOST defaults to loopback; hosts such as Fly.io/Render set HOST/PORT themselves.
// PUBLIC_URL is the externally reachable base URL (e.g. https://posivio.fly.dev)
// and is used for OAuth issuer/resource metadata. It must be HTTPS off localhost.
const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 3000);
const publicUrl = (process.env.PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/+$/, "");
const publicUrlObj = new URL(publicUrl);
const mcpUrl = new URL(`${publicUrl}/mcp`);
const websitePath = process.env.WEBSITE_PATH ?? path.resolve(__dirname, "../../website/out");
const hasWebsite = existsSync(path.join(websitePath, "index.html"));

// STATE_DIR is a folder that outlives a deploy, such as a Fly volume. It holds the daily totals and the
// sign-ins. Without one, both live in memory and a restart empties them.
const stateDir = process.env.STATE_DIR || undefined;
const numbers = new Numbers(stateDir);
const provider = createPosivioAuthProvider(stateDir, (client) => numbers.add(`connect:${assistantOf(client)}`));

// Host-header validation (DNS-rebinding protection) is applied by the SDK only
// when binding to loopback. Deployed instances (HOST=:: / 0.0.0.0) sit behind
// the platform proxy, whose health checks address the machine by raw IP, and
// /mcp is protected by bearer auth rather than by the Host header.
const app = createMcpExpressApp({ host });

// Behind a hosting proxy (Fly/Render) so rate limiting sees the real client IP.
app.set("trust proxy", 1);

// Posivio's own listings. Those that someone saved on their own computer never belong here.
const ownListings = () => loadOpportunities().filter((o) => o.added_by !== "local-mcp-user");
// GOVERNMENT_LISTS=on also reads the open grants of two government sites each day.
const government = new GovernmentGrants(stateDir);
if (process.env.GOVERNMENT_LISTS === "on") government.start();

function countListings() {
  try {
    const own = ownListings();
    return { listings: own.length, government: government.besides(own).length, governmentRead: government.date };
  } catch {
    return { listings: 0 };
  }
}

// --- Public endpoints --------------------------------------------------------
app.get("/health", (_req, res) => {
  res.json({ ok: true, name: "posivio", version: SERVER_VERSION, ...countListings() });
});

// The website's own pages report what people do, one word at a time. Only totals are kept.
app.post("/count", countFromPages(numbers, publicUrlObj.origin));
// The Search page asks for the government grants when someone searches or answers the questions. Everyone gets the same file.
app.get("/more.json", forWebsite(() => government.besides(ownListings())));
// Suggests answers to the questions from a website that a visitor names. It keeps neither.
app.post("/read-site", siteReader(publicUrlObj.origin));
app.get("/numbers/private", numbersPage(numbers, provider, process.env.NUMBERS_PASSWORD));

// --- OAuth 2.1 (authorization server + protected resource metadata) ----------
// Serves /.well-known/oauth-authorization-server, /.well-known/oauth-protected-resource/mcp,
// /register (dynamic client registration), /authorize, /token and /revoke.
app.use(
  mcpAuthRouter({
    provider,
    issuerUrl: publicUrlObj,
    baseUrl: publicUrlObj,
    resourceServerUrl: mcpUrl,
    resourceName: "Posivio",
    scopesSupported: [...SUPPORTED_SCOPES],
    clientRegistrationOptions: { clientSecretExpirySeconds: 0 }, // otherwise an assistant is cut off 30 days after it connects
  }),
);

const bearerAuth = requireBearerAuth({
  verifier: provider,
  resourceMetadataUrl: getOAuthProtectedResourceMetadataUrl(mcpUrl),
});

// --- MCP endpoint (read-only, stateless Streamable HTTP) ---------------------
// Browser-based MCP clients need CORS; requests are authenticated by bearer token,
// never by cookies, so a permissive origin policy does not expose user data.
app.use("/mcp", (req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin ?? "*");
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Authorization, Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version",
  );
  res.setHeader("Access-Control-Expose-Headers", "WWW-Authenticate, Mcp-Session-Id");
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});

app.post("/mcp", bearerAuth, async (req, res) => {
  const server = new McpServer({ name: "posivio", version: SERVER_VERSION });
  // Read-only tools only; locally saved entries stay private to the local stdio server.
  registerReadTools(
    server,
    () => { const own = ownListings(); return [...own, ...government.besides(own)]; },
    (what) => {
      numbers.add(`answer:${what}`);
      const use = provider.used(String(req.auth?.extra?.connection));
      if (use) numbers.add(use === "first" ? "used" : "used-again");
    },
  );
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.once("close", () => {
    void server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request failed:", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32603, message: "Internal server error" },
      });
    }
  }
});

// Someone who opens the link in a browser gets the homepage, which shows how to add it. Only browsers ask for
// "text/html" by name: a connector asks for "text/event-stream" here, and needs the 405 below.
app.get("/mcp", (req, res, next) => {
  res.vary("Accept");
  if (!hasWebsite || !/\btext\/html\b/i.test(req.headers.accept ?? "")) return next();
  res.set("Cache-Control", "no-store").redirect(302, "/");
});

app.all("/mcp", (_req, res) => {
  res.set("Allow", "POST, OPTIONS").sendStatus(405);
});

// --- Website -----------------------------------------------------------------
// Comes last, so it can never take an address that the connector uses. Without a
// built website (`npm run build` in website/) the server still runs, as an API only.
if (hasWebsite) {
  // The install steps moved to the homepage. A browser keeps "#chatgpt", which opens that assistant's window there.
  app.get("/install", (_req, res) => res.redirect(301, "/"));
  app.use(serveWebsite(websitePath, { "/index.html": () => cards(numbers), "/numbers/index.html": () => details(numbers) }));
}

app.get("/", (_req, res) => {
  res.json({
    name: "posivio",
    version: SERVER_VERSION,
    description: "Read-only MCP endpoint for non-profit opportunities.",
    mcp: mcpUrl.href,
    documentation: "https://github.com/contactwaleedbello/posivio",
  });
});

// --- Start -------------------------------------------------------------------
const httpServer = app.listen(port, host, (error) => {
  if (error) throw error; // Express reports a port it could not open here; stop loudly instead of looking started
  const address = httpServer.address();
  const boundPort = typeof address === "object" && address ? address.port : port;
  const displayHost = host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
  console.error(`Posivio read-only MCP: http://${displayHost}:${boundPort}/mcp`);
  console.error(`Public URL: ${publicUrl}/mcp (OAuth 2.1 + DCR enabled)`);
  console.error(hasWebsite ? `Website: ${publicUrl}/` : `Website: none built at ${websitePath}`);
});

// A host stops the old version this way at each deploy, so save what the last few seconds changed.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    numbers.save();
    provider.save();
    process.exit(0);
  });
}
