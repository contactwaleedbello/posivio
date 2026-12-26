# Contributing to Posivio

Thanks for helping non-profits find funding and development opportunities! 🎉

There are two main ways to contribute:

1. **Add or fix opportunities** (the highest-impact contribution).
2. **Improve the MCP server code** (tools, search, calendar, tips).

## Adding or fixing an opportunity

All opportunities live in [`data/opportunities.json`](data/opportunities.json). Each
entry looks like this:

```json
{
  "id": "chevening-scholarship",
  "title": "Chevening Scholarship",
  "type": "fellowship",
  "organization": "UK Foreign, Commonwealth & Development Office",
  "scope": "global",
  "country": null,
  "region": null,
  "theme": ["education", "leadership"],
  "category": "scholarship",
  "description": "Fully-funded master's degrees in the UK for future leaders.",
  "eligibility": [
    "Citizen of a Chevening-eligible country",
    "Have an undergraduate degree",
    "At least two years of work experience"
  ],
  "deadline": "2026-11-04",
  "application_link": "https://www.chevening.org/apply/",
  "funding_amount": "Full tuition + stipend",
  "tips": ["Tailor your leadership essays to your career plan."],
  "tags": ["uk", "masters", "leadership"],
  "source": "https://www.chevening.org",
  "added_by": null,
  "added_at": "2026-12-16",
  "status": "active",
  "fit": {
    "who": ["student", "person"],
    "where": ["Worldwide"],
    "not_where": ["United Kingdom"]
  }
}
```

### Rules

- **`id`** must be a unique lowercase slug (no spaces; use hyphens).
- **`type`** is one of: `grant`, `fellowship`, `internship`, `seminar`, `event`, or `other`. A scholarship is a `fellowship`.
- **`scope`** is one of: `global`, `africa`, `thematic`, `country`, or `unknown`.
  - `global` — open to applicants in most countries.
  - `africa` — for African applicants or organizations.
  - `thematic` — focused on a theme (climate, health, women, tech, education, media).
  - `country` — only for applicants or projects in one country (set `country`).
  - `unknown` — the source does not say who can apply, or names a group of countries that no other value fits (put the group in `region`). Use this instead of guessing `global`.
- **`theme`** starts with one to three of these words: `education`, `business`, `community`, `climate`, `health`, `arts`, `media`, `science`, `food`, `rights`, `leadership`. You can add others after them.
- **`fit`** says who the listing is for, so that the website can match it to a visitor's answers. Leave out any part that the source does not state. The website then says "Check who can apply".
  - `who` — any of `person`, `student`, `researcher`, `nonprofit`, `business`, `public` (a government or public body).
  - `where` — `Worldwide`, a group (`Africa`, `Sub-Saharan Africa`, `Southern Africa`, `European Union`, `Commonwealth`, `Latin America and the Caribbean`), or country names as in [`website/lib/fit.mjs`](website/lib/fit.mjs). England, Scotland, Wales and Northern Ireland have their own names.
  - `not_where` — countries that are left out.
  - `research` — `true` if the funder pays mostly for research. Leave it out otherwise.
  - `only` — `women` or `under-35`, if nobody else can apply. Put the exact age in `eligibility`.
  - `team` — leave it out if someone can apply alone. Otherwise `any` (it needs partners), `abroad` (partners in other countries), `host` (a host institution in Europe), or `local` (people in the first place in `where` can apply alone, and everyone else needs a partner there).
  - `work` — the country where the work must happen, if people in other countries may apply too.
- **`region`** is the state or city, if the listing is for a part of a country.
- **`deadline`** is `YYYY-MM-DD`, or `null` if unknown or rolling. Set `"rolling": true` only when the funder confirms rolling applications.
- **`opens`** is when applications open, if that is still to come: `YYYY-MM-DD`, or `YYYY-MM` if the funder gives only the month. Set `status` to `upcoming` too. On that day the listing becomes open by itself. With only a month, it says that it may be open. Leave `opens` out if the funder gives neither.
- **`application_link`** must be the official portal (not a blog or news article).
- **`source`** is where you found it (official site preferred).
- **`added_by`** is `null` if a person read the funder's page. Use `"assistant"` if an AI assistant read it, so that Posivio can say so.
- Keep descriptions concise and eligibility as short bullet strings.

### How to submit

1. Fork the repo and edit `data/opportunities.json`.
2. Keep the file valid JSON (run `node -e "JSON.parse(require('fs').readFileSync('data/opportunities.json'))"` to check).
3. Open a pull request with a short description of what you added and your source.

You can also [open an issue](https://github.com/contactwaleedbello/posivio/issues/new)
with the title "Add opportunity: <name>" and paste the details — a maintainer will
add it.

## Reading a new EU call

The server reads the open calls on the EU Funding & Tenders Portal each day. Their records don't say who can
apply, so each call needs a rule in [`server/src/europe.ts`](server/src/europe.ts), taken from its rulebook.
A call without a rule is not shown, and the server's log names it.

1. Open the call document that the call's page links to. For Erasmus+, open the Programme Guide.
2. Read who can apply, from which countries, how many partners it takes, who can lead and the largest grant.
3. Add a rule for that year's call. Leave the call out if you can't tell who can apply.
4. Run `npm run build && node government-test.mjs` in `server/`.

Rulebooks change every year, so a rule never covers next year's calls.

## Improving the server code

- Code lives in [`server/src/`](server/src/).
- Run `npm run build` in `server/` to type-check and compile.
- Test with the MCP Inspector: `npx @modelcontextprotocol/inspector node server/build/index.js`.
- Follow existing patterns in `src/index.ts`, `src/search.ts`, etc.

## Guidelines

- Be respectful and inclusive.
- Verify facts before adding them — this tool helps people apply for real funding.
- When in doubt about a deadline or eligibility, use `null` / omit rather than guessing.
