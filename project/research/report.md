# Stage 02 — Global Research Report

Project ID: `posivio` | Revision 1 | Date: 2026-12-16 | Status: **proposed** (awaiting owner approval)

## Approved brief and question coverage

Brief: `context/project-brief.md` (stage 01). Questions Q-01 … Q-06 in
`research/questions.json`. All six questions received at least one
visually inspected source and one counter-source, except Q-06 which was
answered from first-party dataset profiling (E-10) plus observed patterns.

## Search protocol

| Item | Value |
|---|---|
| Channels | Web search (3 queries), text fetch (1 page), headless-Chrome visual capture (14 surfaces) |
| Dates | 2026-12-16, 19:02–19:17 UTC+8 |
| Languages | English only |
| Budget | 14 logged queries (max 14), 14 retrieved sources (max 16) |
| Stopping reason | Each design question had an inspected source plus a counter-source; target region plus four comparator regions covered with retrieved evidence |

## Coverage

| Region | Status | Sources |
|---|---|---|
| Global (non-profit funding discovery) | researched | SRC-04, 07, 08, 09, 15 |
| Sub-Saharan Africa | researched | SRC-16 (regional directory), SRC-04, SRC-15 |
| Europe (UK) | researched | SRC-05, 06, 12, 14 |
| North America | researched | SRC-01, 13 |
| Europe (non-UK) | researched | SRC-11 |
| South America / South-East Asia / Central Asia / Middle East / Oceania | out_of_scope | — no comparable product and no dataset coverage |
| North Africa | planned | deferred to a later pass |

**Material gaps:** North Africa, South-East Asia and Oceania have neither
dataset coverage nor an inspected comparator. The dataset itself is heavily
weighted to the UK (59 of 223) and Nigeria/Kenya/Ghana (7 Africa entries),
so a global claim on the site would be dishonest — this shapes the copy.

## Landscape comparison

| Product | Geography | User/job | Observed workflow | Sources | Limitations |
|---|---|---|---|---|---|
| Grants.gov | North America | Federal grant applicants | Authority chrome + one search entry; explicit scope disclaimer | SRC-01 | Landing only; results view read as text |
| Find a Grant (GOV.UK) | UK | Community/voluntary orgs | Service explicitly framed as: find funding, filter, check eligibility, learn how to apply | SRC-05 | Guidance text, not UI |
| GOV.UK | UK | Everyone | Display type on saturated ground, single large search field, scale-driven hierarchy | SRC-06 | Cookie banner overlay |
| GrantMatch | UK | Charities/CICs | Sector + region filters, per-grant fit and caveat statuses | SRC-12 | Sample cards are illustrative |
| GetGrant | Europe | SMEs and project teams | Scale-led hero, database framing, sign-in gate | SRC-11 | Consent modal; vendor counts |
| 990IQ | North America | Funders/analysts | Database query + topic chips, high-contrast display type | SRC-13 | Different user |
| Terra Viva Grants | Global (developing countries) | Field NGOs | Organic green brand, white canvas, single search field, photographic hero | SRC-04 | Rights/weight cost of photography |
| Grants Online | UK | Practitioners | Editorial image grid of funding news | SRC-14 | Image-heavy |
| Anthropic connectors | Global | Connector users | Dark canvas, serif display, category sidebar + search, logo-tile cards | SRC-07 | Multi-listing marketplace |
| Smithery | Global | MCP users | Dark, dense tile grid, one search field, lime accent | SRC-08 | Horizontal density |
| Posivio (baseline) | Global | Non-profits | Fixed 3-column card grid, 4-field filter bar, footer-only disclaimer | SRC-15 | First-party |

## Pattern candidates and counterexamples

1. **Decision-first cards** (GrantMatch, GOV.UK guidance) — countered by
   catalogue/matching models (GetGrant, 990IQ) that push decisions into an
   account-based workflow Posivio does not have.
2. **Verification as visible authority** (Grants.gov, GrantMatch) — no
   counterexample found; Posivio currently hides this in its footer.
3. **Structure beats imagery for comparison** (Grants Online, Smithery) —
   countered by Terra Viva, where photography carries brand warmth without
   obstructing search.
4. **Scale numbers as default trust** (GetGrant, 990IQ) — countered by
   Grants.gov's institutional seal, which Posivio cannot claim.
5. **Install = one URL + capability line** (Anthropic, Smithery) — countered
   by catalogue marketing pages (GetGrant, Terra Viva).

## Coverage gaps, contradictions and primary research needs

- No non-profit user interviews were run. Every user-side claim is inference.
- Two high-traffic comparators (FundsforNGOs, Instrumentl) were blocked by bot
  protection; they remain **leads**, not evidence.
- OpenAI's app directory only rendered a loading state; the ChatGPT path in
  `/install/` must stay conservative.
- Next primary research: five non-profit staff members (two Africa, two UK,
  one global) completing one real search task on the current site, plus a
  card-comprehension test of the "unknown deadline" state.

## Gate report

| Criterion | Status | Evidence |
|---|---|---|
| research-performed | **pass** | 14 retrieved sources, 16 evidence records, 8 logged queries |
| traceability | **pass** | Every claim carries source + locator; `research/bundle.json` validates clean against `research-guard` |
| coverage-limitations | **pass** | Six regions out_of_scope and one planned, each with a stated reason; two comparators recorded as leads with reasons |

**Research status: `complete` for the scope above; the underlying findings
remain surface-level and hypothesis-grade until primary research is run.**

## Stage close → next stage

Stage 03 synthesis is in `research/synthesis.md` and `research/synthesis.json`
(7 findings, 5 opportunities, 5 conflict records — validated). Next: stage 06
design taste, using `research/synthesis.md` O-01…O-05 as design constraints and
the reference ledger as the visual source set.
