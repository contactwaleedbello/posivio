# Stage 02 — Discover / revision 1

## Objective and scope
Search authorized public sources for how non-profit funding discovery is actually done, inspect the regions that matter, and log evidence with its limits. The point was not to collect inspiration — it was to find out whether the assumptions in the stage 01 brief survive contact with real services.

## Deliverables and artifact manifest
- `research/questions.json` — Q-01…Q-06.
- `research/bundle.json` — 17 sources, 16 evidence records, coverage table, budget, 6 logged queries, stop reason, limitations.
- `research/report.md` — human-readable stage 02 report with gate report and coverage table.
- `research/references/` screenshots of inspected sources (not part of the state manifest; retained as evidence).

## Evidence and limitations
Sixteen retrievals against a budget of sixteen queries and sixteen retrievals; the budget was raised once from a lower initial value when the first pass needed more retrievals than it had allowed, and that change is recorded rather than hidden.

Regions researched: Global (non-profit funding discovery), Sub-Saharan Africa, Europe (UK), North America, Europe (non-UK). Regions explicitly out of scope: South America, South-East Asia, Central Asia, Middle East, Oceania. North Africa was planned and not reached — this is a real coverage gap, not an oversight, and it is recorded as a limitation. Two sources (FundsforNGOs, Instrumentl) were blocked by bot protection, demoted to `access: "lead"`, and their evidence records removed rather than cited from a snippet.

Every evidence record references a source whose `access` is `retrieved`. Researched regions each carry at least one retrieved, evidence-bearing source whose region field matches the region name exactly.

## Decision journal
- **Region scope.** Alternatives: search only English-language Western directories; search the regions where Posivio's listings actually concentrate. Chose the second — Africa has 25 listings in the dataset and no inspected Western directory had a comparable local view. Cost: coverage is now genuinely regional, which also means it is genuinely incomplete in five named regions.
- **Blocked sources demoted, not paraphrased.** Two sources would have been the most quotable for eligibility and deadline conventions. Both were blocked. Neither was cited from a search-result snippet. Their absence from the evidence set is the honest outcome.

## Challenges, attempts, outcomes and unresolved risks
The guard rejected the first bundle for six separate reasons: an invalid timestamp format, evidence pointing at non-retrieved sources, a target region not present in the coverage list, budget and query fields nested under the wrong key, researched regions lacking a matching evidence-bearing source, and evidence not linked to any logged query. All six were fixed by changing the data rather than by relabelling the checks. One duplicate region entry was merged.

Unresolved: North Africa unresearched; two blocked sources; no coverage of South-East Asia or South America even though the dataset contains global-scope listings that would plausibly serve those regions.

## Gate report
- **research-performed** — pass. Six logged queries, sixteen retrievals, seventeen sources, all evidence linked to retrieved sources. Reviewer: AI, self-review.
- **traceability** — pass. Every evidence record cites a retrieved source id; every source carries a locator and an access status.
- **coverage-limitations** — pass. Out-of-scope regions and the North Africa gap are named explicitly; budget and stop reason recorded. Not a claim of complete coverage.

## LinkedIn draft

**Five regions researched. Four more deliberately skipped. Both facts matter.**

I spent this stage looking at how other people actually find funding for non-profits — not the marketing pages, the working search interfaces. Grants.gov, GOV.UK, the Terra Viva grants directory, GrantMatch, GetGrant, 990IQ, Grants Online, and the MCP server directories Smithery and Claude's connectors, because those turned out to be closer to what Posivio actually is.

The useful finding was about structure, not styling. Almost every directory I inspected put a photograph or a marketing card at the top, then buried the two things a programme officer needs — how much, and by when — inside a detail page. GrantMatch was the exception: it put a fit status and the deadline-in-days directly on the preview. That single layout decision is what I keep coming back to.

I also looked for the parts of the world the big directories ignore. Most of the ones aimed at non-profits are US and UK centric. Posivio's dataset has 25 Africa listings and I found no Western directory with a comparable local view, so I researched Sub-Saharan Africa specifically rather than assuming the UK/US pattern held.

Five regions researched. South America, South-East Asia, Central Asia, the Middle East and Oceania were skipped, and North Africa was planned but never reached. Two of my best sources were behind bot protection, so I dropped them entirely instead of citing them from a search snippet.

Knowing where you did not look is part of the result.

*What region would you have insisted on covering first?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-02-01 | fact | `research/bundle.json` sources and evidence | ai | Public sources inspected visually; no user research |
| CL-02-02 | fact | `research/bundle.json` coverage table | ai | Coverage is partial by design and recorded as such |
| CL-02-03 | decision | `research/report.md` region scope decision | ai | Internal decision, no outcome claimed |

Manuscript digest recorded in `publishing/ledger/`. Review status: pending. No public posting has been authorized.

### Visual plan
Optional: a grid of the inspected directory headers, each captioned with what it made me reconsider. All reference-only sources — do not redistribute the screenshots; use descriptions instead. Rights: reference_only. Suggestion only.
