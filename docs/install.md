# Installation

## Option A — Claude Desktop (`.mcpb` extension)

1. Get the bundle: either build it yourself (below) or download the latest
   `posivio.mcpb` from GitHub Releases.
2. Install it:
   - **Double-click** the `.mcpb` file, or
   - Open **Claude Desktop → Settings → Extensions → Install from file** and select it.
3. It appears as **Posivio**. In a chat, ask things like:
   - *"I run a nonprofit in Kenya. What health grants can I apply for?"*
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

A person who opens `/mcp` in a browser is sent to the website's homepage. Any
other `GET /mcp` returns 405, which connectors expect.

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
| `STATE_DIR` | none | Folder for the daily totals and the sign-ins. Without one, a restart empties both. |
| `GOVERNMENT_LISTS` | off | `on` also reads the open grants on three official sites (United States, United Kingdom and European Union), once a day. The first read takes about 2 minutes. They are kept in `STATE_DIR`. |
| `NUMBERS_PASSWORD` | none | Password for `/numbers/private`, 12 characters or more. Without one the page stays closed. |
| `WEBSITE_PATH` | `website/out` | Built website, served at `/`. Without one the server runs as an API only. |

### Deploy

A `Dockerfile`, `fly.toml` (Fly.io) and `render.yaml` (Render) are in the repo
root. The image holds the server, the dataset and the website built from them, so
one deploy updates all three. Set `PUBLIC_URL` to the deployed HTTPS URL before the
first request — clients discover OAuth metadata from it. The website always shows
`https://posivio.fly.dev/mcp`; for another address, change `ENDPOINT` in
`website/lib/copy.mjs`.

A deploy replaces the dataset on the server with the one in your checkout. If the
live file may hold something the repository does not, compare them first:

```bash
fly ssh sftp get /app/data/opportunities.json ~/posivio-live-data.json -a posivio
```

The first deploy with a disk needs two commands before it, once. The first creates the
disk. The second sets the password for the numbers page: put your own in, with 12
characters or more, and keep the single quotes.

```bash
fly volumes create posivio_data --region iad --size 1 -a posivio
```

```bash
fly secrets set --stage NUMBERS_PASSWORD='choose-a-long-password' -a posivio
```

That first deploy signs every connected assistant out one last time. After it, sign-ins
are saved on the disk and a deploy keeps them. The site is offline for a few seconds
during each deploy, because one disk serves one machine.

Then, from the repo root on an up-to-date `main`:

```bash
fly deploy --ha=false
```

After deploying, verify against the live URL: `/` shows the website, `GET /health`
answers and, about two minutes later, says how many government grants it has read, unauthenticated `POST /mcp` returns 401 with `WWW-Authenticate`, and the
full OAuth + tools flow works. To test the whole live website in a browser, build the
same commit in `website/` and run `SITE=https://posivio.fly.dev npm run check`.

To go back, find the image of the release before and deploy it. That restores its
dataset too:

```bash
fly releases --image -a posivio
```

```bash
fly deploy --ha=false -a posivio --image <image of the earlier release>
```

### Numbers

The homepage shows four totals on cards: visitors, links copied, searches answered and
assistants connected. `/numbers/` shows each one day by day, with a table. Everyone can see
both. A number that is still 0 has no card.

`/numbers/private` has more, for the owner: how many assistants are in use, what finds
nothing, and a warning if the numbers are not being saved. The browser asks for a name and
a password: any name will do.

The server saves daily totals and, for each connected assistant, its sign-in and the first
and last day it was used. It never saves who someone is, their address on the network, or
what they typed or asked. `/privacy/` says this to visitors and lets them turn counting off.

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
