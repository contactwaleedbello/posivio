# Posivio

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![MCP](https://img.shields.io/badge/MCP-stdio-orange.svg)](https://modelcontextprotocol.io)

An open-source [Model Context Protocol](https://modelcontextprotocol.io) (MCP) server
that brings **fellowships, grants, internships, seminars, and events** directly into your AI
assistant — so non-profits and individuals in the space find eligible opportunities
without surfing the internet.

Built once as an MCP server; distributed as a Claude Desktop extension (`.mcpb`),
a Claude Code / Cursor stdio server, and (Phase 2) connectors for ChatGPT and Gemini.

## Features

- 🎯 **Matching** — say who is applying and where, and see only what is open to them, with the reason.
- 🔍 **Search** opportunities by type, scope, theme, country, deadline, and funding amount.
- 🔗 **Direct links** to the application site/portal.
- ✅ **Eligibility** summaries for every opportunity.
- 📅 **Calendar scheduling** — generates an `.ics` file + a Google Calendar link with reminders so you never miss a deadline.
- 💡 **Application tips** — what to use or do to strengthen your application.
- 🌍 **Scope-first search** — global → Africa → thematic → country, so you're never limited to your own country. Listings that don't say who can apply come last.
- 🤝 **Community-grown** — anyone can add opportunities via pull requests.

## Tools

| Tool | Purpose |
|---|---|
| `find_matches` | What one applicant can apply for, by who they are and where, with the reason |
| `search_opportunities` | Search and filter opportunities. It does not check who can apply |
| `get_opportunity` | Full detail incl. eligibility + application link |
| `save_opportunity` | Add a new opportunity (crowdsource) |
| `schedule_application` | Create `.ics` + Google Calendar entry with reminders |
| `get_application_tips` | Success suggestions for an application |
| `refresh_data` | Pull the latest dataset from the repo |

`find_funding` is a request that people pick for themselves. It asks the assistant to look in
Posivio first, then to search the web and keep what it finds apart, as "Not checked by Posivio".
Posivio itself never searches the web.

## Quick start

### Prerequisites
- Node.js ≥ 20

### Run locally (Claude Code / Cursor / stdio clients)

```bash
cd server
npm install
npm run build
```

Then add to your MCP client (example for Claude Code):

```bash
claude mcp add posivio -- node "$PWD/server/build/index.js"
```

### Install in Claude Desktop (`.mcpb` extension)

```bash
cd server
npm run build
npx @anthropic-ai/mcpb pack   # produces posivio.mcpb
```

Double-click the `.mcpb` file, or add it via Claude Desktop → Settings → Extensions.

See [`docs/install.md`](docs/install.md) for per-platform instructions.

### Website (home, search)

`website/` is a static Next.js export: a homepage where each assistant's logo opens its
install step, a search page and a page for every listing. Each finished page is
one file that loads nothing else. All its words are in `website/lib/copy.mjs`, its colours
come from `project/design/system/tokens.css` and its counts from the dataset, so build it
again whenever any of those change.

```bash
cd website
npm install
npm run build     # static export to website/out/
npm run preview   # serve the export locally
npm test          # build from broken and unusual listings, and test the matching; takes about a minute
npm run check     # test the export in a browser; needs Playwright and axe-core, see check.cjs
```

The hosted server serves these pages next to the connector, so `fly deploy` updates both: see
[Deploy](docs/install.md#deploy). `website/out/` also works on any static host.

On the Search page, five questions find the listings that fit someone. The matching runs in their
browser ([`website/scripts/match.js`](website/scripts/match.js)), and their answers never leave it.
A CV or a website can suggest the first three answers. A CV (PDF, Word, OpenDocument or text) is read
in the browser by [`website/scripts/cv.js`](website/scripts/cv.js), and goes nowhere. The server reads a
website once, returns only the suggestions, and keeps nothing: see [`server/src/site.ts`](server/src/site.ts).
PDFs are read with Mozilla's [PDF.js](https://github.com/mozilla/pdf.js) (Apache License 2.0).

The connector uses the same rules. After a change to `match.js`, `guess.js` or `website/lib/fit.mjs`, copy it to
`server/src/`: the server's tests say which file.

Both also offer the government grants that the server reads each day. The Search page asks for them
at `/more.json`, which is the same for everyone.

The server counts visits, copies, searches and answers as daily totals, and shows them on the
homepage and at `/numbers/`: see [Numbers](docs/install.md#numbers).

## Data & contributing

The dataset lives in [`data/opportunities.json`](data/opportunities.json). It grows two
ways, and the hosted server adds a third:

- **Community** — edit the JSON and open a pull request (see [`CONTRIBUTING.md`](CONTRIBUTING.md)).
- **Collector** — an ingestion pipeline in [`collector/`](collector/) that pulls from
  Grants.gov (US federal grants, keyless API), FundsforNGOs (global + Africa), and —
  optionally — any page via LLM extraction. See [`collector/README.md`](collector/README.md).
- **Government lists** — once a day the hosted server reads every open grant on
  [Grants.gov](https://www.grants.gov) (United States),
  [Find a grant](https://find-government-grants.service.gov.uk) (United Kingdom) and the
  [EU Funding & Tenders Portal](https://ec.europa.eu/info/funding-tenders/opportunities/portal/) (European
  Union). It keeps those whose own record says who can apply, from where and by when, and leaves out those
  for people who already hold a grant. See [`server/src/government.ts`](server/src/government.ts). EU records
  don't say who can apply, so [`server/src/europe.ts`](server/src/europe.ts) holds what each rulebook says. No person has checked them,
  and each one says so. Find a grant is public sector information licensed under the
  [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
  EU calls are © European Union, reused under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/):
  titles and texts are shortened, and who can apply is summed up from the rulebooks.

> ⚠️ **Note:** the bundled seed data is illustrative. Deadlines and eligibility
> criteria change; always verify on the official application portal before relying
> on them, and help keep the dataset accurate via PRs.

## Roadmap

See [`PLAN.md`](PLAN.md) for the full plan. Highlights:

- **Phase 1 (done):** local stdio MCP server for Claude / Cursor / Claude Code.
- **Phase 2 (in progress):** hosted streaming-HTTP transport with OAuth 2.1 + DCR → ChatGPT plugin + Gemini Connected App + an install website.

## License

[MIT](LICENSE)
