# Posivio — GPFE Project Brief

Project ID: `posivio` | Stage 01 (Understand) | Revision 1 | Date: 2026-12-16
Workspace: `project/` (GPFE records). Product source: `website/`, `server/`, `data/`.

## Requested outcome (owner instruction, 2026-12-16)

Run the GPFE Intelligence building process for the Posivio website rather than
shipping the ad-hoc static export that was built earlier. Brand color supplied
by owner: **`#102C23`** (deep forest green). Sequence demanded: research and
design taste first, then the design system, then the website. No production
code change until stages 06–08 are approved.

## What Posivio is today (verified from repo)

- Open-source (MIT) MCP server surfacing fellowships, grants, seminars and
  events to non-profits inside AI assistants. Live hosted endpoint:
  `https://posivio.fly.dev/mcp` (OAuth 2.1 + DCR, read-only, 3 tools).
- Local stdio client: 6 tools (search, get, save, schedule `.ics`, tips, refresh).
- Dataset: `data/opportunities.json`, 223 listings — 159 grants, 37 fellowships,
  10 seminars, 2 events, 15 other; scopes: 104 country, 86 global, 25 Africa,
  8 thematic. Deadlines: 150 dated (4 already passed as of 2026-12-16),
  73 undated. Funding amount present on 141; tips on 47; eligibility empty on 85;
  organization empty on 34.
- Existing website (`website/`, Next.js 16 static export, 227 pages): home
  browse with search/filters/sort/pagination, 223 statically generated detail
  pages, `/install` page. Built with default Next.js scaffolding aesthetics —
  no brand system, no token layer, generic cards. **Not deployed.**

## Audiences and jobs

| Audience | Job to be done | Evidence status |
|---|---|---|
| Non-profit staff (programme / grants / MEL leads) | Find relevant funding and fellowships without wading through portals | Inferred from product brief + dataset structure |
| Small non-profit leaders in low-resource contexts (Africa first per scope priority) | Quick eligibility check, deadline reminder, application tips | Inferred from scope ordering and dataset |
| AI-assistant users (Claude, ChatGPT, Gemini) | Connect a trustworthy source of funding data inside their assistant | Owner-reported connector test; platform checks pending |
| Open-source contributors | Add or correct an opportunity | Repo CONTRIBUTING.md exists |

## Brand

- Brand color: `#102C23` (owner-supplied). It is a near-black forest green;
  its very low luminance (~0.022) makes it a primary ink/ground candidate but
  forbids its use as body text on dark surfaces. All derived roles must be
  contrast-verified against it.
- Voice: plain, practical, non-profit-first, no hype. "Verify on the official
  portal" is a recurring honesty motif that must survive the redesign.

## Constraints

- Static export (no server runtime for the site); deployable to any static host.
- Must stay fully free, MIT, no tracking or paid tier.
- Dataset content is community-maintained and partly unverified (feed listings);
  the UI must keep the "source listing — portal unverified" distinction.
- Existing URL structure (`/`, `/install/`, `/opportunity/<id>/`) should be
  preserved to avoid breaking links.
- Accessibility baseline WCAG 2.2 AA; light and dark themes; mobile-first
  responsive.

## Assumptions (to confirm or correct by owner)

- A1: The website's primary job is browse + install (no accounts, no saved
  lists on the web).
- A2: `#102C23` is the single brand anchor; no other brand assets (logo, type)
  exist yet.
- A3: The redesign applies to the existing Next.js static export, not a new
  framework.
- A4: English-only for now.

## Capabilities available for this run

| Capability | Status | Evidence |
|---|---|---|
| search | available | WebSearch tool used in this session |
| fetch | available | WebFetch tool |
| browser / visual inspection | available | Headless Google Chrome screenshots (`--screenshot`) verified on example.com |
| filesystem | available | Workspace + `project/` directory |
| execution | available | Node v26.15.0, npm, Next.js build |
| testing | partial | No Playwright/axe installed; Chrome headless + Node scripts; Lighthouse not confirmed |
| subagents | not used | Sequential specialist passes (self-review labelled) |
| design_tool | unavailable | No Figma; HTML/CSS screen studies rendered in Chrome |
| repository | available | git repo on `main` at `0bdfe55` |
| deploy | not authorised | No static host deploy for the website yet |
| publish | not authorised | LinkedIn/Medium drafts only |

## Research questions (feed stage 02)

- Q-01: How do comparable funding-discovery products (Grants.gov, FundsforNGOs,
  Instrumentl, Candid, Terra Viva Grants, UK Find a Grant) present listings,
  filters and deadline urgency — and where do non-profit users report friction?
- Q-02: How do AI-connector products (Claude connectors, ChatGPT apps, Gemini
  Connected Apps, MCP directories like Smithery) present "connect" flows and
  trust signals?
- Q-03: What visual systems do credible institutional/civic and developer-tool
  sites use (type, color, density) that a forest-green brand could join without
  copying?
- Q-04: What accessibility and dark-theme constraints apply to a near-black
  green brand anchor, and what do current WCAG 2.2 AA criteria require for
  filters, status and focus states?
- Q-05: What does the existing Posivio website actually render like today
  (baseline audit) — what works and what fails taste/usability?

## Non-goals for this pass

- No accounts, saved lists, analytics, payments.
- No changes to the MCP server or dataset content.
- No live deployment (needs separate explicit authorization).
- No social publishing.

## Risks (initial)

- R1: `#102C23` is so dark it cannot carry text on dark themes; deriving
  lighter brand tints risks losing brand recognition.
- R2: Dataset quality gaps (missing deadlines 73, missing eligibility 85,
  empty organization 34) make cards look broken if design does not handle
  unknown states gracefully.
- R3: Redesign of an already-built static site can regress build/links.
- R4: GPFE gate requires explicit owner approval at each stage; proceeding
  past an unapproved gate would violate the process.

## Gate (stage 01)

- scope: pass — website redesign scope bounded to browse, detail, install.
- assumptions: pass — A1–A4 recorded, flagged for owner confirmation.
- capabilities: pass — report above; deploy/publish explicitly absent.

Approval request: confirm brief + assumptions (approve / revise / pause).
