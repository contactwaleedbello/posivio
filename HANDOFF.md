# Handoff Notes — Posivio

## Status: v0.1.1 published; read-only HTTP tested locally; Claude Desktop installation test deferred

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
- Scope order for search: global → africa → thematic → country.
- Phase 1 = local stdio (Claude/Cursor/Claude Code). Phase 2 = streaming-HTTP for
  ChatGPT/Gemini/website + OAuth DCR. Nothing hosted in Phase 1.

## What is done
- **Phase 0:** repo init (git), LICENSE (MIT), README, CONTRIBUTING, .gitignore,
  `data/opportunities.json` with 77 opportunities (47 curated + 30 collected).
- **Phase 1:** `server/` TypeScript + `@modelcontextprotocol/sdk` stdio server.
- **Phase 2:** calendar (`.ics` + Google Calendar link + reminders) and tips tools.
- **Phase 3:** On 2026-12-16 the published GitHub release asset matched the local bundle byte-for-byte. MCP Inspector CLI exercised all six tools against the unpacked release with a temporary dataset and home directory. Climate grant search returned results; the Echoing Green detail and tips tools returned eligibility and application guidance. A saved test grant was available to a new server process, and its calendar export contained the requested deadline and 14-, 7-, and 2-day alarms. With `OPPORTUNITIES_DATA_URL` set to the public raw dataset, refresh loaded 223 records and replaced the temporary dataset, dropping the local test entry.
- **Phase 4:** `manifest.json` validated, `.mcpb` bundle built and runtime-tested.
- **Phase 3 (collector):** `collector/` ingestion pipeline — Grants.gov keyless API +
  4 RSS feeds (FundsforNGOs, Opportunities for Africans, Opportunity Desk,
  Scholars4Dev) + gated LLM tier. Dataset grew to 99 opportunities across 5 sources.

## Tools (6 total, all working)
1. `search_opportunities` (filters + scope priority)
2. `get_opportunity` (eligibility + direct link)
3. `save_opportunity` (append locally + PR snippet)
4. `schedule_application` (.ics + Google Calendar link + reminders)
5. `get_application_tips` (curated by type + theme)
6. `refresh_data` (current source defaults to GitHub and preserves local saves; v0.1.0 requires a URL and replaces the file)

## Build artifacts (in this folder)
- `posivio.mcpb` — the packaged Claude Desktop extension (gitignored).
- `server/build/` — compiled JS (gitignored).
- `server/node_modules/` — deps (gitignored).

## Commands
- Build server: `cd server && npm install && npm run build`
- Test tools: `cd server && node smoke-test.mjs`
- MCP Inspector (GUI): `cd server && npm run inspect`
- Package `.mcpb`: `cd server && npm run package`
- Run (Claude Code): `claude mcp add posivio -- node "$PWD/server/build/index.js"`

## Immediate next steps (in order)
1. Install `posivio.mcpb` in Claude Desktop and smoke-test in chat.
2. v0.1.1 is published. Inspector verified that refreshing twice from the unpacked release preserved one local save (223 remote + 1 local). The downloaded release matched the tested asset byte-for-byte.
3. Grow the dataset via community PRs (Phase 5).
4. Phase 6: `npm run start:http` in `server/` runs the loopback-only Streamable HTTP endpoint. Inspector verified search, details and tips; private local saves were hidden and refresh was unavailable. Public hosting, authentication, platform integrations and the website are still pending.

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
