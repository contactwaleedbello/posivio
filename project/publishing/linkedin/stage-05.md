# Stage 05 — Architect / revision 1

## Objective and scope
Define the structural UX — domain objects, routes, and the flow graphs with their recovery paths — using abstract controls only, deliberately deferring visual direction to stage 06.

## Deliverables and artifact manifest
- `product/ux.json` — 10 domain entities, 3 routes, 6 flows, limitations.
- `product/product.json` — approved upstream requirement register (stage 04).

## Evidence and limitations
Entities, routes and flows are derived from the stage 04 requirements, which are themselves traced to the stage 03 findings. The requirement → route → flow chain is now complete and machine-verified.

Structural reachability is a property of the graph, not a property of the experience. Nothing here has been tested with a user.

## Decision journal
- **Three routes, not a router framework.** Alternatives: a client-side router with query-string state; three static routes. Chose static routes because the site is a static export and every route is a URL someone might have bookmarked. Filters live in component state, not in the path, except where a deep link genuinely helps.
- **Two flows for browsing, not one.** FL-01 models the programme officer filtering; FL-06 models the grant seeker reading what is published and what is not. The UX guard rejected an earlier version that had only FL-01, because R-03 and R-05 name ROLE-02 as their actor and no ROLE-02 flow existed. That was a real modelling error: I had collapsed "programme officer" and "grant seeker" into one persona even though the requirement register deliberately separated them. FL-06 was written and now covers the grant seeker's critical path — reading published eligibility and understanding stated absences.
- **The install flow has its own error branch.** FL-03 models a clipboard rejection with a manual-copy recovery path, because the endpoint URL is the one string a developer must not fail to copy.
- **The MCP flow is modelled as a contract, not a route.** FL-04 models the call contract between an assistant and the endpoint. It is a flow with no browser route of its own, which is why it terminates at "assistant answers with the sourced listing".

## Challenges, attempts, outcomes and unresolved risks
The UX guard rejected the first snapshot for five distinct reasons: two error nodes (N-35, N-45) had no recovery edge and therefore no path to success or exit; R-03 and R-05 had no role-compatible flow; and R-13 had neither a role-compatible route nor flow.

The two dead-end error nodes were the most instructive. Both represented real failure modes — a missing listing id over MCP, and an element that kept a light-theme surface in dark mode — and in my first pass they simply stopped. A flow where the error state terminates has no recovery, which means the graph describes a dead end rather than a behaviour. Both now have a recovery edge back into the flow.

R-13's route coverage was a genuine gap: the requirement that the endpoint returns the same honesty treatment as the site was in the requirement register but had no place in the route inventory. It is now on RT-02 and RT-03, and FL-03 covers the install-page description of what the tools permit.

Unresolved: role is a specification of intended use, not an enforced permission model. There is no authentication, so every role reaches every route. FL-05's error branch routes a visual defect into a build checklist rather than a user-facing recovery, which is honest for a static site but is not a runtime fix.

## Gate report
- **critical-journeys** — pass. Six flows covering browse-and-filter, read-a-record, install-the-endpoint, query-the-endpoint, theme-application, and the grant seeker's read. Every flow has one entry, a reachable success, all nodes reachable, and every nonterminal node with a path to success or exit. Verified by `product-guard.validateProduct` with the UX snapshot returning `{valid: true}`. Reviewer: AI, self-review.
- **recovery-paths** — pass. Every error node carries an explicit recovery edge: N-06 → N-07 (clear filters), N-16 → N-15 (the gap states its reason and the record completes), N-25 → N-26 (manual copy when the clipboard is blocked), N-35 → N-37 (corrected query), N-45 → N-47 (bind to a theme token and rebuild).

## LinkedIn draft

**My flow graph had two dead ends, and both were errors I had written without a way out.**

Stage five is where the structure of a product gets specified — the routes, the domain objects, the journeys, and specifically what happens when things go wrong. I expected the interesting part to be the happy paths. It was not.

Two of my error states simply stopped. A missing listing id over the MCP endpoint ended the flow. An element that kept a light-theme surface in the dark theme also ended the flow. Both were real failure modes, and in both cases I had written the error and then not written the recovery, which means the graph was describing a dead end rather than a behaviour.

The fix is unglamorous and forced the structure to be honest. A missing id now routes to a recovery where the assistant re-issues the call with a corrected query. The unbound surface routes to a token binding and a rebuild. Every error state now has somewhere to go.

The validator also caught something I had decided without noticing. I had written the requirements with two distinct people in mind — a programme officer evaluating incoming funding, and a grant seeker looking for money for one specific project — and then written only one browsing flow, for the officer. The requirements that belonged to the seeker had no flow at all.

That is the kind of thing that only shows up when the structure is explicit. In the interface it would have looked like one generic user, and the grant seeker's actual need — knowing what has *not* been published — would have quietly lost its own path through the product.

Six flows now: filter, read, install, query, theme, and the grant seeker's read. Every error has a way out.

*What does your error path do?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-05-01 | fact | `product/ux.json` routes, flows and recovery edges | ai | Structural properties verified programmatically; no user testing |
| CL-05-02 | decision | Route and flow modelling decisions in this packet | ai | Internal decisions; no outcome claimed |

Manuscript digest recorded in `publishing/ledger/`. Review status: pending. No public posting has been authorized.

### Visual plan
Suggested: an original flow diagram for the grant seeker's path, showing the error branch returning to the record rather than terminating. Original, no third-party assets. Alt text describing the branch and its recovery. Rights: original. Not attached until drawn and reviewed.
