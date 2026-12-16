# Installation

## Option A — Claude Desktop (`.mcpb` extension)

1. Get the bundle: either build it yourself (below) or download the latest
   `posivio.mcpb` from GitHub Releases.
2. Install it:
   - **Double-click** the `.mcpb` file, or
   - Open **Claude Desktop → Settings → Extensions → Install from file** and select it.
3. It appears as **Posivio**. In a chat, ask things like:
   - *"Find climate grants I'm eligible for."*
   - *"Show me details of the Tony Elumelu Foundation programme."*
   - *"Remind me to apply to the Rhodes Scholarship."*

## Option B — Claude Code (stdio)

```bash
cd server
npm install
npm run build
claude mcp add posivio -- node "$PWD/build/index.js"
```

## Option C — Cursor / VS Code / other stdio clients

Add a stdio MCP server with:

- **command:** `node`
- **args:** `/absolute/path/to/server/build/index.js`

For example, in Cursor's `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "posivio": {
      "command": "node",
      "args": ["/absolute/path/to/server/build/index.js"]
    }
  }
}
```

## Option D — Hosted HTTP endpoint (OAuth 2.1 + Dynamic Client Registration)

The same server exposes a **read-only** Streamable HTTP endpoint at `POST /mcp`
for remote connectors (Claude custom connectors, ChatGPT custom MCP apps, Gemini
Connected Apps, and the website). It serves search, details and tips; it never
exposes `save_opportunity`, `refresh_data`, or entries saved locally.

**Authentication:** OAuth 2.1 with Dynamic Client Registration, implemented
in-process. There are no user accounts — because the dataset is public and
read-only, authorization requests are approved immediately (PKCE S256 is still
required). Endpoints:

- `GET /.well-known/oauth-protected-resource/mcp` — protected resource metadata
- `GET /.well-known/oauth-authorization-server` — authorization server metadata
- `POST /register` — dynamic client registration
- `GET /authorize` → redirect with code; `POST /token`; `POST /revoke`

**Run locally:**

```bash
cd server
npm install
npm run build
npm run start:http
# listens on http://127.0.0.1:3000/mcp; OAuth issuer http://localhost:3000
```

Environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `HOST` | `127.0.0.1` | Bind address. Use `0.0.0.0` in containers. |
| `PORT` | `3000` | Listen port. |
| `PUBLIC_URL` | `http://localhost:$PORT` | Externally reachable base URL used in OAuth metadata. Must be HTTPS off localhost. |
| `OPPORTUNITIES_DATA_PATH` | `data/opportunities.json` | Dataset file. |

**Deploy:** a `Dockerfile`, `fly.toml` (Fly.io) and `render.yaml` (Render) are
in the repo root. Set `PUBLIC_URL` to the deployed HTTPS URL before the first
request — clients discover OAuth metadata from it. After deploying, verify
against the live URL: `GET /health`, unauthenticated `POST /mcp` returns 401
with `WWW-Authenticate`, and the full OAuth + tools flow works.

**Test the HTTP transport locally:** `cd server && npm run test:http` runs the
OAuth 2.1 + DCR + MCP round-trip against a temporary dataset.

> A loopback-only preview of this transport shipped in `78c43f3`; the current
> code adds OAuth 2.1/DCR, `/health`, CORS for browser clients, and deploy configs.

## Building the `.mcpb` bundle yourself

```bash
cd server
npm install
bash scripts/package.sh
```

This compiles the TypeScript, bundles `node_modules` + the dataset, validates the
manifest, and writes `posivio.mcpb` to the project root.

## Configuring the data path

By default the server reads `data/opportunities.json`. Override it with the
`OPPORTUNITIES_DATA_PATH` environment variable if you keep the dataset elsewhere
(e.g. a shared, writable location).

In builds after v0.1.0, ask Posivio to `refresh_data` to download the latest
public dataset from GitHub. Locally saved entries take precedence on matching
IDs. To use another compatible dataset, set `OPPORTUNITIES_DATA_URL`.
The published v0.1.0 bundle replaces the local file when refreshing; back up
local saves first if using that version.

## Signing (optional)

For distribution, sign the bundle so others can verify it:

```bash
npx @anthropic-ai/mcpb sign posivio.mcpb
```

Unsigned bundles still install locally but show a "not signed" notice.
