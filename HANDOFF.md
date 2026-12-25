# Handoff Notes — Posivio

## Status: v0.1.1 published; HTTP transport with OAuth 2.1 + DCR **deployed** at https://posivio.fly.dev/mcp and verified live; WorkBuddy agent test passed; Claude Desktop installation test deferred

## What this project is
An open-source MCP server that surfaces fellowships, grants, seminars, and events
to non-profits directly inside their AI agent (Claude first, then ChatGPT/Gemini),
with search + eligibility, direct application links, calendar reminders, and
application-success tips. Fully free, MIT-licensed, minimal budget.

## Decisions already made (do not re-litigate)
- Stack: Node.js + TypeScript, `@modelcontextprotocol/sdk`, stdio transport (Phase 1).
- Packaging: `@anthropic-ai/mcpb` → `manifest.json` → `mcpb pack` → `.mcpb` (Claude Desktop).
- Data: local JSON (`data/opportunities.json`), community-grown via PRs.
- License: MIT. Fully free, no paid tier.
- Scope order for search: global → africa → thematic → country → unknown.
- Phase 1 = local stdio (Claude/Cursor/Claude Code). Phase 2 = streaming-HTTP for
  ChatGPT/Gemini/website + OAuth DCR. Nothing hosted in Phase 1.

## Released vs. on main (2026-12-16)
- **[v0.1.1 desktop release](https://github.com/contactwaleedbello/posivio/releases/tag/v0.1.1)** (`f594ec4`): six local stdio tools. Inspector exercised all six on v0.1.0 and reproduced a refresh that erased a local save. In the unpacked v0.1.1 bundle, two successive refreshes kept 223 public entries plus one local test grant, without duplicates. The published download matched the tested bundle byte-for-byte. Installation inside Claude Desktop remains unverified.
- **HTTP transport with auth on `main`** (`73a9297`): `server/src/http.ts` + `server/src/auth.ts` now serve a read-only Streamable HTTP endpoint at `POST /mcp` protected by **OAuth 2.1 + Dynamic Client Registration** (self-contained in-process authorization server; auto-approves because the dataset is public/read-only; PKCE S256 enforced; `/register`, `/authorize`, `/token`, `/revoke`, protected-resource and authorization-server metadata). Adds `/health`, env-configurable `HOST`/`PORT`/`PUBLIC_URL`, CORS for browser clients, and deploy files (`Dockerfile`, `fly.toml`, `render.yaml`). `server/http-test.mjs` (17 assertions) verifies the full OAuth + MCP round-trip and local-save exclusion. Supersedes the loopback preview in `78c43f3`.
- **Live deployment (Fly.io, 2026-12-16):** app `posivio`, region `iad`, one `shared-cpu-1x` 256 MB machine (always on; ~$2.19/mo inside the Free plan's $5 credit). URL **https://posivio.fly.dev/mcp**. Verified against the live URL: `/health` → 200 `{ok:true, listings:223}`, unauthenticated `/mcp` → 401 with `resource_metadata="https://posivio.fly.dev/.well-known/oauth-protected-resource/mcp"`, Fly health check passing, and a full OAuth round-trip (metadata → DCR → PKCE authorize → token → initialize → tools/list [3 read-only tools] → search_opportunities). Deploy gotchas fixed in the deployed code: Fly health checks reach the machine over IPv6, so `fly.toml` sets `HOST="::"` (dual-stack), and host-header validation is only applied on loopback (the health checker uses the raw machine IP as `Host`).
- **Website:** `website/` is a static Next.js 16 export, rebuilt on 2026-12-24 to the approved design: `/`, `/install/`, `/browse/`, one page for each of the 223 listings, and a not-found page. `scripts/finish.mjs` removes the framework's own scripts after the build, so every page is one file (Browse is 66 KB compressed, other pages about 10 KB). `scripts/site.js` runs the search, the copy buttons and the day counts. `npm run check` tests the result in a browser, and `npm test` checks that a broken listings file stops the build. **Not deployed yet.**
- **Dataset:** `data/opportunities.json` contains 223 listings: 47 curated, 16 from Grants.gov, 80 from UK Find a Grant, and 80 from six RSS feeds. Scopes: 30 global, 25 Africa, 8 thematic, 137 country, 23 unknown. These are listing counts, not verified open calls. The collector runs separately; only optional Gemini extraction requires a key. After each collection, run `npm run check` in `collector/` to compare government listings with their official pages, then build the website again.

## Agent test (WorkBuddy, 2026-12-16)
- Installed the local stdio server as a WorkBuddy custom connector (`~/.workbuddy-ai/mcp.json`, absolute nvm node path, `OPPORTUNITIES_DATA_PATH` pointed at a scratch copy of the dataset so the repo file stays clean) and trusted it.
- All six tools passed through the agent: search (education grants, scope-prioritized), get details (WISE Prize for Education), tips, schedule (`esero-uk` → valid `.ics` with 3 VALARM triggers + Google Calendar link), save (test grant → PR snippet), and refresh ("Refreshed 223 remote opportunities; kept 1 local saves. Total: 224.").
- Observed for follow-up: free-text search is loose (unrelated results ranked below exact matches); one Grants.gov entry has an empty `organization` field.

## Tools (6 total, all working)
1. `search_opportunities` (filters + scope priority)
2. `get_opportunity` (eligibility + application information or a labeled source listing)
3. `save_opportunity` (append locally + PR snippet)
4. `schedule_application` (`.ics` with reminder alarms; Google Calendar link opens an event template)
5. `get_application_tips` (curated by type + theme)
6. `refresh_data` (current source defaults to GitHub and preserves local saves; v0.1.0 requires a URL and replaces the file)

## Build artifacts (in this folder)
- `posivio.mcpb` — the packaged Claude Desktop extension (gitignored).
- `server/build/` — compiled JS (gitignored).
- `server/node_modules/` — deps (gitignored).

## Commands
- Build server: `cd server && npm install && npm run build`
- Test tools (stdio): `cd server && node smoke-test.mjs`
- Test HTTP auth + MCP: `cd server && npm run test:http`
- MCP Inspector (GUI): `cd server && npm run inspect`
- Run HTTP server after building: `cd server && npm run start:http`; listens on `http://127.0.0.1:3000/mcp` (`HOST`, `PORT`, `PUBLIC_URL` override; `PUBLIC_URL` must be the public HTTPS URL when deployed).
- Package `.mcpb`: `cd server && npm run package`
- Run (Claude Code): `claude mcp add posivio -- node "$PWD/server/build/index.js"`

## Where to resume
1. **Deployed:** https://posivio.fly.dev/mcp (Fly.io app `posivio`; redeploy with `fly deploy --ha=false` from the repo root after `export PATH="$HOME/.fly/bin:$PATH"`). If the machine is ever replaced, a stuck health check usually means a lease held by an old deploy: wait for the lease to expire, `fly machine destroy <id> --force`, then deploy fresh.
2. **Next milestone:** compare the live dataset with `data/opportunities.json`, then deploy the website with the server (steps in `docs/install.md`, "Deploy"). The HTTP server serves the website at `/` beside the connector (`server/src/website.ts`) and the `Dockerfile` builds it, so one `fly deploy` updates both; then finish platform checks — Claude custom connector test in chat (added, awaiting token reset), ChatGPT custom MCP access, Gemini Connected Apps eligibility. Keep the local stdio client available.
3. **Still deferred by the maintainer:** install the released `.mcpb` in Claude Desktop and try search → eligibility → tips → calendar export in chat. The stdio agent path is already verified (WorkBuddy test above); only the packaged `.mcpb` install in Claude Desktop remains unverified.

## Important notes
- **Seed data is illustrative:** deadlines/eligibility MUST be verified on the
  official portal before relying on them.
- **Data path:** `OPPORTUNITIES_DATA_PATH` env var overrides the default; the bundle
  sets it to `${__dirname}/data/opportunities.json` in `manifest.json`.
- **`save_opportunity`** writes to the data file. If the installed bundle's directory
  is read-only (macOS sandbox), point `OPPORTUNITIES_DATA_PATH` at a writable path.
- **Node is not on PATH by default** — it lives in nvm (`~/.nvm/versions/node/v26.15.0`).
  `server/scripts/package.sh` auto-sources nvm; for manual commands, run
  `export PATH="$HOME/.nvm/versions/node/v26.15.0/bin:$PATH"` first.

## Key reference
- Full plan (schema, tool specs, roadmap, acceptance criteria): `PLAN.md`
