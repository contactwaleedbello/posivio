# Posivio — Project Plan

> An open-source MCP server that puts available fellowships, grants, seminars, and
> events directly in front of non-profits and individuals in the space — no surfing
> required. Built once as an MCP server, then distributed as connectors/plugins
> across AI agents.

---

## 1. Vision

People and small non-profits miss out on funding and development opportunities
because discovery is scattered across the internet. This project aggregates
**fellowships, grants, seminars, and events** and surfaces them inside the AI
assistant a user already lives in (Claude, ChatGPT, Gemini, Cursor), with:

- **Search** for available *and eligible* opportunities.
- **Direct link** to the application site/portal.
- **Brief eligibility** description.
- **Calendar scheduling + reminders** so users don't miss deadlines.
- **Success tips** — what to use/do to strengthen the application.

**Guiding principles:**

1. **Fully free and open source** (MIT). No paid tier, no hosted paywall.
2. **Minimal budget** — no app server in Phase 1; the dataset lives in the repo.
3. **Open to the public** — community-maintained data via pull requests.
4. **Build once, deploy everywhere** — one MCP server, thin per-platform packaging.

---

## 2. Goals & Non-Goals

### Goals
- Search and retrieve opportunities by type, scope, theme, country, deadline, and eligibility.
- Return eligibility + direct application links.
- Generate calendar events (.ics + Google Calendar link) with reminders.
- Provide application-success tips.
- Let the community add opportunities (crowdsourced, open source).
- Work on free accounts of as many AI platforms as possible.

### Non-Goals (for now)
- A hosted web application with user accounts (Phase 2+).
- Automated scraping of grant databases (Phase 3, after curated + paste-a-link are stable).
- Paid tiers / monetization.

---

## 3. Platform Support Matrix

| Platform | Phase 1 (local stdio) | Phase 2 (hosted HTTP) | Free account? |
|---|---|---|---|
| Claude Desktop | ✅ `.mcpb` extension | ✅ remote connector | ✅ Free = 1 connector |
| Claude Code | ✅ `claude mcp add` (stdio) | ✅ | ✅ |
| Cursor / VS Code | ✅ stdio | ✅ | ✅ |
| ChatGPT | ❌ | ✅ "plugin" (custom MCP server) | ❌ Free/Plus can't add custom MCP; Business/Enterprise full, Pro read-only |
| Gemini app | ❌ | ✅ "Connected Apps" | ✅ personal Google account (US, 18+, English) |
| Website (install/browse) | ❌ | ✅ | ✅ |

> **Key consequence:** Phase 1 targets Claude + local stdio clients. ChatGPT, Gemini,
> and the website are unlocked in Phase 2 by adding a **streaming-HTTP transport** to
> the *same* server — no rework of tools or data.

---

## 4. Architecture

```
opportunities.json (data)  ←  single source of truth, in the repo
        │
        ├── MCP server (Node + TS, @modelcontextprotocol/sdk)
        │        │
        │        ├── stdio transport   → Claude Desktop / Claude Code / Cursor   (Phase 1)
        │        └── streaming-HTTP    → ChatGPT / Gemini / website              (Phase 2)
        │
        └── Website (Next.js) + connectors  (Phase 2)
```

**The "community without a server" model:** because nothing is hosted in Phase 1,
the dataset is a JSON file in the open-source GitHub repo. Community members add
opportunities via pull requests, and a `refresh_data` tool pulls the latest
`opportunities.json` from the repo (GitHub raw = static hosting, $0, no app server).

---

## 5. Tech Stack (Final)

| Concern | Decision |
|---|---|
| Runtime | Node.js ≥ 20 |
| Language | TypeScript |
| MCP SDK | `@modelcontextprotocol/sdk` (official) |
| Transport (Phase 1) | **stdio** — nothing hosted online |
| Transport (Phase 2) | streaming-HTTP + OAuth 2.0 with Dynamic Client Registration (DCR) |
| Data store | JSON file (`data/opportunities.json`); SQLite/Postgres later |
| Calendar | generated `.ics` + Google Calendar template link (no OAuth needed) |
| Packaging | `@anthropic-ai/mcpb` → `manifest.json` → `mcpb pack` → `.mcpb` |
| Testing | MCP Inspector |
| License | MIT |

---

## 6. Folder Structure

```
posivio/
├── server/
│   ├── src/
│   │   ├── index.ts              # stdio MCP server entry point
│   │   ├── data.ts               # load/save opportunities.json
│   │   ├── search.ts             # filtering + eligibility matching
│   │   ├── calendar.ts           # .ics + Google Calendar link
│   │   └── tips.ts               # curated + optional LLM-generated tips
│   ├── package.json
│   ├── tsconfig.json
│   └── build/                    # compiled output (gitignored)
├── data/
│   └── opportunities.json        # seed dataset (community-editable)
├── manifest.json                 # MCPB manifest
├── docs/
│   └── install.md                # per-platform install instructions
├── README.md
├── CONTRIBUTING.md               # how to add opportunities
├── LICENSE                       # MIT
└── .gitignore
```

---

## 7. Data Model

Each opportunity in `data/opportunities.json`:

```json
{
  "id": "slug-or-uuid",
  "title": "string",
  "type": "grant | fellowship | seminar | event | other",
  "organization": "string",              // host / funder
  "scope": "global | africa | thematic | country | unknown",
  "country": "string | null",            // when scope = country
  "region": "string | null",             // e.g. "West Africa" when scope = africa, or the group of countries when scope = unknown
  "theme": ["string"],                   // e.g. ["climate", "education"]
  "category": "string",
  "description": "string",
  "eligibility": ["string"],             // structured criteria
  "deadline": "YYYY-MM-DD | null",       // null = no known date
  "rolling": "boolean (optional)",       // true only if confirmed rolling
  "application_link": "url",
  "funding_amount": "string | null",     // e.g. "up to $50,000"
  "tips": ["string"],                    // success suggestions
  "tags": ["string"],
  "source": "string",                    // where it was found
  "added_by": "string | null",
  "added_at": "ISO date",
  "status": "active | upcoming | closed"
}
```

**Scope ordering** (user requirement): search returns results in priority order —
`global` (anyone can apply) → `africa` → `thematic` → `country` → `unknown` — so a user
is not limited to their own country, and a listing never ranks as `global` by default.

---

## 8. MCP Tools

### 8.1 `search_opportunities`
Search for available and eligible opportunities.
- **Params:** `query` (string, optional), `type` (enum, optional),
  `scope` (enum: global/africa/thematic/country/unknown, optional), `country` (optional),
  `theme` (optional), `deadline_before` / `deadline_after` (date, optional),
  `open_only` (bool, default true), `limit` (int, default 10, max 25).
- **Returns:** summary cards — id, title, type, organization, scope, deadline,
  funding_amount, application_link. Sorted by scope priority, then nearest deadline.

### 8.2 `get_opportunity`
Full detail for one opportunity.
- **Params:** `opportunity_id` (string) — or `title` if id unknown.
- **Returns:** all fields including eligibility, description, application_link, tips.

### 8.3 `save_opportunity`
Add a new opportunity (crowdsource loop). Used when a user pastes a link/details.
- **Params:** `title`, `type`, `organization`, `scope`, `description`,
  `eligibility` (string), `deadline`, `application_link`, `funding_amount` (optional),
  `country` (optional), `theme` (optional), `tips` (optional).
- **Behavior:** appends to local `data/opportunities.json` and writes a ready-to-paste
  snippet/PR for contributing upstream.

### 8.4 `schedule_application`
Create a calendar entry + reminders so the user is reminded to apply.
- **Params:** `opportunity_id` (or `title` + `deadline`).
- **Returns:** path to a generated `.ics` file, a Google Calendar "add event" link,
  and suggested reminder offsets (e.g. 2 weeks, 1 week, 2 days before deadline).

### 8.5 `get_application_tips`
Success suggestions for a specific application.
- **Params:** `opportunity_id` (or `type` + `eligibility`).
- **Returns:** curated tips for the opportunity type + tailored suggestions.

### 8.6 `refresh_data` (Phase 1.5)
Pull the latest `opportunities.json` from the GitHub repo so the dataset stays
current without reinstalling.

---

## 9. Calendar & Tips Design

- **Calendar (no OAuth):** generate a standard `.ics` (works in Google, Outlook,
  Apple Calendar) plus a Google Calendar deep link
  (`https://calendar.google.com/calendar/render?action=TEMPLATE&...`) with the
  deadline and pre-deadline reminders baked in.
- **Tips:** curated per-type guidance (e.g. "grants → prepare a theory of change and
  budget"; "fellowships → tailor your personal statement"). Optionally, allow a
  user-supplied LLM API key to generate bespoke tips locally — never required.

---

## 10. Roadmap

### Phase 0 — Setup & Seed
- Init repo, LICENSE (MIT), README, .gitignore, CONTRIBUTING.
- Define `opportunities.json` schema; seed 30–50 real opportunities across
  global → africa → thematic → country scopes.

### Phase 1 — Core MCP Server (stdio)
- Scaffold `server/` with TypeScript + `@modelcontextprotocol/sdk`.
- Implement `search_opportunities`, `get_opportunity`, `save_opportunity` with clear
  tool descriptions.
- Load/save `data/opportunities.json`.

### Phase 2 — Calendar & Tips
- Implement `schedule_application` (.ics + Google Calendar link + reminders).
- Implement `get_application_tips`.

### Phase 3 — Test with MCP Inspector
- Run MCP Inspector; confirm every tool; fix any errors; capture returned output.

### Phase 4 — Package with MCPB
- Install `@anthropic-ai/mcpb`.
- Create `manifest.json`; validate; `mcpb pack` → produce `.mcpb` file.
- Install the `.mcpb` extension in Claude Desktop; smoke-test end-to-end.

### Phase 5 — Community Pipeline
- `refresh_data` tool (pull latest JSON from repo).
- CONTRIBUTING guide + PR template for adding opportunities.

### Phase 6 — Hosted + Other Platforms (future)
- Add streaming-HTTP transport to the same server + OAuth 2.0/DCR.
- Deploy on a minimal/free host (Fly.io / Render / Cloudflare).
- Publish connectors: ChatGPT plugin, Gemini Connected App.
- Build the install/browse website (Next.js).

---

## 11. Open-Source Plan

- **License:** MIT.
- **Repo:** public GitHub under `posivio`.
- **Contribution model:** PRs to `data/opportunities.json`; issue templates for
  "add an opportunity."
- **Distribution:** npm package for the server, `.mcpb` extension for Claude Desktop,
  and (Phase 2) a directory listing for ChatGPT/Gemini.

---

## 12. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Data quality / staleness | Curated seed + community PR pipeline + `refresh_data`; `status` field marks closed. |
| ChatGPT Free/Plus can't add custom MCP | Provide website/web-app fallback in Phase 2; prioritize Claude + Gemini free. |
| MCPB CLI specifics may vary | Confirm exact `mcpb` flags against the CLI docs at Phase 4; validate `manifest.json`. |
| Scope creep | Strict phase gating; Phase 1 is local stdio only, no hosting. |
| Remote MCP auth complexity | Defer OAuth/DCR to Phase 2; Phase 1 needs no auth. |

---

## 13. Acceptance Criteria (Phase 1–4 MVP)

- [x] `search_opportunities` returns correct, scope-prioritized results from the seed data. (verified via smoke test + WorkBuddy agent, 2026-12-16)
- [x] `get_opportunity` returns eligibility + direct application link. (verified via smoke test + WorkBuddy agent, 2026-12-16)
- [x] `save_opportunity` persists a new entry locally. (verified via smoke test + WorkBuddy agent, 2026-12-16)
- [x] `schedule_application` produces a valid `.ics` + Google Calendar link. (verified via smoke test + WorkBuddy agent, 2026-12-16)
- [x] `get_application_tips` returns useful suggestions. (verified via smoke test + WorkBuddy agent, 2026-12-16)
- [x] MCP Inspector CLI exercised all six tools in the published v0.1.0 bundle (2026-12-16; results and refresh limitation in `HANDOFF.md`).
- [ ] `mcpb pack` produces a `.mcpb` file that installs and runs in Claude Desktop.
