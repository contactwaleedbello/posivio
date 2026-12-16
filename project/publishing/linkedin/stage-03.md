# Stage 03 — Synthesize / revision 1

## Objective and scope
Turn the stage 02 evidence into findings, opportunities and conflicts — and record the places where the evidence contradicts itself. A synthesis that only contains agreement is a summary, not an analysis.

## Deliverables and artifact manifest
- `research/synthesis.json` — findings F-01…F-07, opportunities O-01…O-05 (each with at least two alternatives), conflicts C-01…C-05, limitations.
- `research/synthesis.md` — human-readable stage 03 report including the contradiction log.

## Evidence and limitations
Findings are traceable to evidence ids; pattern findings required provenance from at least two independent source families to be admitted. Five conflicts were logged, of which C-03 and C-04 remain unresolved and are carried forward as open items rather than being argued away.

The dataset itself was treated as evidence: a 223-listing profile (type mix, scope mix, 73 with no deadline, 85 with no eligibility, 34 with no organisation, 4 deadlines already past, deadline range 2026-11-04 to 2031-03-31).

## Decision journal
- **F-05 (the brand colour is a light-theme ground, not a dark-theme ink).** Alternatives: accept the brand hex on both themes and fail contrast; darken the whole brand; derive a tint ramp. Chose the ramp. This finding is the reason the dark theme exists as a derived surface set rather than an inversion, and it directly constrains stage 08's token design.
- **F-06 (install and browse are different grammars).** Alternatives: one page template everywhere; treat install as a marketing page. Chose distinct grammars sharing tokens — a procedure for install, a register for browse. This became a hard requirement in the stage 06 direction selection.
- **O-01…O-05 prioritization.** Each opportunity carries at least two alternatives and an explicit selection, so a later stage cannot silently pick one.

## Challenges, attempts, outcomes and unresolved risks
The synthesis guard rejected the first pass because two findings referenced evidence ids that had been removed when the blocked sources were demoted, and because two findings with `opposingEvidenceIds` had no linked conflict record. Rather than deleting the opposition, conflict records C-04 and C-05 were written to hold it — the contradiction is the finding.

C-03 and C-04 remain open. They are not blocking, because both concern tone and density rather than structure, but they are carried into stage 07 and stage 10 as review items.

## Gate report
- **evidence-synthesis** — pass. Seven findings, five opportunities, five conflicts, all traced to evidence ids; pattern findings carry two or more provenance families. Reviewer: AI, self-review.
- **alternatives** — pass. Every opportunity records at least two alternatives with a selection and rationale.

## LinkedIn draft

**The most useful thing my research produced was two places where the evidence refused to agree with itself.**

I had expected stage three to be tidier than stage two. It was not. Five contradictions came out of the research, and two of them are still open.

One is small and concrete: the "fit status" pattern that GrantMatch uses — a plain-language label like "good fit" or "check one thing" — is genuinely excellent, but it depends on eligibility data that most directories simply do not have. Mine does not have it for 85 of 223 listings. So the pattern that worked best in the research is the one pattern I could not honestly copy. That tension is now written into the design instead of being resolved away.

The other is about tone. A directory that reads as authoritative makes people trust the data. A directory that reads warm makes people apply. Research says the two pull in opposite directions, and I do not yet have evidence that settles which one a small field organisation needs more.

The dataset gave me a third finding that surprised me most. My own site was failing its own data — 73 listings with no deadline, 85 with no eligibility, 34 with no organisation named, and nothing in the interface to distinguish "no deadline" from "we did not collect it." The fix was not to fill in the blanks. It was to make the blanks a designed state.

Findings, opportunities, and the contradictions between them.

*Which would you rather a funding tool did: be trusted, or be applied to?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-03-01 | fact | `research/synthesis.json` findings and conflicts | ai | Researcher synthesis; contradictions deliberately left open |
| CL-03-02 | fact | dataset profile at analysis time | ai | Counts from the file, not a live feed |
| CL-03-03 | decision | D-01 in `context/decisions.jsonl` | ai | Internal decision; no outcome claimed |

Manuscript digest recorded in `publishing/ledger/`. Review status: pending. No public posting has been authorized.

### Visual plan
Optional: a small original diagram showing the tension between "authoritative" and "warm" as two forces on one axis, with the two open conflicts marked at their current position. Original, no third-party assets. Alt text describing the tension, not the styling. Rights: original.
