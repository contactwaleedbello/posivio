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

## Read-only HTTP preview (source build)

For the read-only Streamable HTTP preview, build the current `server/` source,
then run `npm run start:http` from that directory. Connect an MCP client to
`http://127.0.0.1:3000/mcp` (set `PORT` to change the port). This loopback
endpoint exposes search, details and tips; it excludes local saves. It is
separate from the v0.1.1 desktop release.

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
