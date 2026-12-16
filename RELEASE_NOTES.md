# Posivio v0.1.0

First release of **Posivio** — an open-source MCP server that puts fellowships, grants, seminars, and events directly inside your AI assistant, so non-profits and individuals find eligible opportunities without surfing the internet.

## What's included

- **MCP server** (stdio) with 6 tools:
  - `search_opportunities` — search/filter by type, scope, theme, country, deadline, funding
  - `get_opportunity` — full details + eligibility + direct application link
  - `save_opportunity` — add an opportunity (crowdsourcing)
  - `schedule_application` — `.ics` file + Google Calendar link with reminders
  - `get_application_tips` — success suggestions tailored to type + theme
  - `refresh_data` — pull the latest dataset from a remote URL
- **Claude Desktop extension** — `posivio.mcpb` (attached to this release)
- **223 opportunities** across 9 sources, ordered global → africa → thematic → country
- **Collector** — an ingestion pipeline (Grants.gov API + 6 RSS feeds + optional LLM extraction)

## Install

### Claude Desktop
Download `posivio.mcpb` (attached below), double-click it, and approve the install prompt.

### Claude Code / Cursor
```bash
cd server && npm install && npm run build
claude mcp add posivio -- node "$PWD/build/index.js"
```

Full instructions in [`docs/install.md`](docs/install.md).

## Notes

- Deadlines and eligibility are sourced automatically and should be **verified on the official portal** before applying.
- To grow the dataset, open an **"Add an opportunity"** issue or a pull request to `data/opportunities.json`.

## License

MIT
