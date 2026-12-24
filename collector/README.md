# Posivio Collector

The ingestion pipeline that grows the Posivio dataset from the internet. It's a
**separate** program from the MCP server: you run it (or schedule it), it fetches
opportunities and merges them into `data/opportunities.json`, and the MCP server
reads the refreshed dataset.

## Sources

| Source | Type | Needs a key? |
|---|---|---|
| FundsforNGOs | RSS feed (global + Africa grants) | No |
| Opportunities for Africans | RSS (Africa scholarships, fellowships, grants) | No |
| Opportunity Desk | RSS (global + Africa fellowships, awards) | No |
| Scholars4Dev | RSS (scholarships for developing-country students) | No |
| Terra Viva Grants | RSS (developing-country grants: agriculture, energy, environment) | No |
| Grants for Nonprofits | RSS (US federal and state grants; only state grants are set to United States) | No |
| Grants.gov | Official REST API (US federal grants, filtered to nonprofits) | No |
| UK Find a Grant | HTML → LLM extraction (paginated) | Yes (any LLM) |

The LLM tier is **off by default** — it only runs if you set `LLM_API_KEY`.

## Usage

```bash
cd collector
npm install
npm run build

# Dry run (preview, don't write)
npm run collect -- --dry-run

# Collect everything (RSS + Grants.gov + LLM if configured)
npm run collect

# Only one source
npm run collect -- --source rss
npm run collect -- --source grantsgov --limit 10
npm run collect -- --source llm
```

Output merges new opportunities into `../data/opportunities.json`, de-duplicating
by id. It never overwrites existing (hand-curated or community) entries.

## Enabling the LLM tier (the "rest of the internet")

1. Copy `.env.example` to `.env` and fill in your key:

   ```bash
   cp .env.example .env
   # edit .env:
   #   LLM_PROVIDER=anthropic        # anthropic | openai | gemini
   #   LLM_API_KEY=sk-ant-...        # your real key
   #   LLM_MODEL=claude-sonnet-4-5   # optional (overrides per-provider default)
   ```

2. Add page URLs to `LLM_URLS` in `src/config.ts` (a few are pre-seeded).

3. Run it:

   ```bash
   npm run collect -- --source llm
   ```

The collector fetches each page, asks the LLM to extract opportunities as JSON,
and normalizes them into the schema. `.env` is gitignored, so your key never
touches the repo or shell history.

## Adding sources

- **More RSS feeds:** add `{ url, scope?, country?, countryByCategory?, organizationFrom? }` to `RSS_FEEDS` in `src/config.ts`.
  - Set `scope` and `country` only if they are true for every listing in the feed.
  - Use `countryByCategory` if only some listings are limited to one country. Listings
    tagged with one of its `categories` get that `country`.
  - Leave them all out if you are not sure. The collector then reads the scope from the
    listing's text. If it finds no country, it sets `scope` to `unknown`, never `global`.
    Change it to `global` by hand only if the listing says that anyone can apply.
  - Set `organizationFrom` only if the feed always names the funder in its title or description.
    Otherwise the collector leaves `organization` blank. Fill it in by hand before you publish the data.
- **More APIs:** add a new file in `src/sources/` following `grantsgov.ts`, and wire
  it into `src/index.ts`.
- **More LLM pages:** add URLs to `LLM_URLS`.

## Guardrails

- Respect `robots.txt` and each site's terms; prefer APIs and RSS over HTML scraping.
- Rate-limit: the Grants.gov source inserts a 150 ms delay per detail request.
- Never commit API keys — they're read from environment variables only.
