# Stage 04 — Define / revision 1

## Objective and scope
Turn the stage 03 synthesis into a scoped set of requirements with acceptance criteria, a prioritised MVP, and a design system that can survive what the data does not contain. Stage 04 approval authorizes requirements only — not visual direction and not implementation.

## Deliverables and artifact manifest
- `product/product.json` — scope thesis, goals, non-goals, target market, limitations; 4 roles; 16 requirements with 46 acceptance criteria; 6 metrics.
- `research/synthesis.json` — approved upstream synthesis (stages 02–03).

## Evidence and limitations
Every requirement cites its basis: F-01…F-06 as evidence, D-01/D-03 as decisions, and R-09 as the one hypothesis with an explicit validation plan. R-09 is the only requirement whose basis is a hypothesis, and it carries a measurement method and an owner rather than a claim.

Three requirements are deliberately `excluded` rather than absent: R-16 (personalised recommendations) is excluded because a recommendation that requires an account would breach the no-login constraint, and one that does not is only a static default ordering — which R-01 already covers.

## Decision journal
- **Role set of four.** Alternatives: one generic "user"; three role-specific personas. Chose four because ROLE-03 (the AI assistant user) is not a variation on ROLE-01, they never see the same page in the same way, and ROLE-04 (the curator) exists in the data even though there is no curator interface — and their work has to be visible in the interface regardless.
- **M-03 as a build-time metric rather than a visitor metric.** Alternatives: instrument the site; skip the metric. The privacy constraint forbids tracking, but "no field is blank in the rendered output" is a property of the artifact that a build can assert. Chose the measurable-in-build option over the unmeasurable-in-visitor one.
- **Two metrics left unmeasured.** M-01 (time to a shortlist) and M-02 (detail reach rate) are the metrics a product manager would actually want, and they are recorded as unavailable with the reason stated, rather than being quietly dropped or quietly faked with a tracker.

## Challenges, attempts, outcomes and unresolved risks
The product guard rejected the first product snapshot because seven must-functional requirements carried only success and constraint criteria with no failure criterion. That was a real gap: seven requirements described what happens when things work and what must always be true, but not what happens when the dataset is malformed, the clipboard is blocked, or a requested id does not exist. Seven failure criteria were written and added.

Unresolved: M-01 and M-02 remain unmeasurable under the current privacy posture. This is a genuine product tension, not an oversight, and it is recorded so that a future change to the measurement policy is a deliberate decision rather than a silent one.

## Gate report
- **requirements** — pass. 16 requirements with 46 acceptance criteria, all criterion ids globally unique, all basis ids traceable to approved evidence or decisions, no cyclic dependencies, no active requirement depends on an excluded one. Verified by `product-guard.validateProduct` returning `{valid: true}`. Reviewer: AI, self-review.
- **success-criteria** — pass. Every active requirement has criteria; every must requirement has a success or constraint criterion; every must-functional requirement has a failure criterion. Six metrics with definitions, methods, populations, owners and cadence; three are explicitly unavailable with the reason given.

## LinkedIn draft

**I wrote down sixteen requirements. One of them is "do not personalise."**

The temptation in a directory like this is to make it feel smart — recommendations, saved searches, a personalised feed. Every one of those needs an account, and accounts are the thing this project has decided not to have.

So R-16 says: personalised recommendations are excluded. Not "later" — excluded, with the reasoning attached. A recommendation that needs to know who you are to work is a different product with a different set of obligations. A recommendation that doesn't need to know who you are is just a default sort order, which the browse page already has.

The other fifteen requirements came out of the research findings, and each one names where it came from. That turned out to matter more than I expected, because it made three of them honest rather than aspirational.

One requirement has no evidence behind it at all. "Don't ship a web font" is a hypothesis — I have no measurement of what connection the target audience actually has. So it is written as a hypothesis with a validation plan and an owner, and it will be measured at build time or it will fail.

Two of the six metrics I actually wanted — how long people take to shortlist, whether they open a detail page — cannot be measured at all, because the project does not track visitors. Both are in the register marked unavailable, with the reason, rather than deleted or quietly faked with a tracker.

The most useful requirement is probably the least exciting one: every displayed number must be computed from the dataset at build time. No hand-written counts. My previous site contradicted its own data, and this is the specific rule that stops it happening again.

*What would you exclude rather than compromise on?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-04-01 | fact | `product/product.json` requirements and criteria | ai | Requirements derived from research synthesis; not implemented or user-tested |
| CL-04-02 | decision | D-01/D-03 in `context/decisions.jsonl` | ai | Internal decisions; no outcome claimed |
| CL-04-03 | fact | `product/product.json` metrics M-01, M-02 | ai | Explicitly unmeasurable under the current privacy posture |
| CL-04-04 | plan | R-09 validation plan | ai | A plan, not a measured result — must be qualified as such if published |

Manuscript digest recorded in `publishing/ledger/`. Review status: pending. No public posting has been authorized.

### Visual plan
Optional: an original traceability diagram, requirement → finding → acceptance criterion, showing the sixteen requirements hanging off seven findings and three decisions, with the excluded requirement drawn as a deliberate off-ramp. Original, no third-party assets. Alt text describing the structure and the excluded branch. Rights: original.


---

## Revision 2 addendum — the owner changed the job

Halfway through the design stage the owner read the approved direction back and re-framed the product: the website's job is to get Posivio into the visitor's AI assistant, not to be a search directory. Copy the link, open your agent, ask.

That invalidated the approved design direction, so the requirements were rewritten: a new primary actor (ROLE-05, the first-time visitor with an assistant), the install requirement re-ranked to the homepage's reason to exist, a new requirement that the lazy path is the default path (R-17), and a new requirement that collection sources never appear in the public interface (R-18). Search was demoted from the homepage to a secondary route.

*The hardest requirement to write was the one that says "do not show them where it came from" — because the honesty posture of the whole product is built on showing your sources. The resolution: the sources stay in the dataset and the MCP output; they are a presentation rule, not a data loss. The visitor gets sent to the funder's own page to apply. Honesty about what we know, silence about how we know it.*
