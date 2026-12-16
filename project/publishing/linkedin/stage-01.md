# Stage 01 — Understand / revision 1

## Objective and scope
Establish what Posivio is, who it serves, what the constraints are, and what the team can actually do. No production code was written at this stage. The brief exists so later stages have a stable thing to be wrong about.

## Deliverables and artifact manifest
- `context/project-brief.md` — requested outcome, audiences, brand notes, constraints, assumptions A1–A4, research questions Q-01…Q-05, non-goals, risks R1–R4, gate report.
- `context/capabilities.json` — detected capability report.
- `context/risks.json` — R-01…R-05.
- `context/decisions.jsonl` — D-01, D-02, D-03.

## Evidence and limitations
Capabilities were detected from tool descriptions and safe checks, not inferred from names alone: search, fetch, browser, filesystem, execution and repository access available; testing partial; subagents not used; design tool unavailable; deploy/publish unavailable. The key constraint that shaped everything downstream is that the site ships as a static export — no server rendering, no runtime API — which is why the data layer was designed to compile into the bundle rather than fetch.

## Decision journal
- **D-01 — derive a contrast-verified tint ramp from `#102C23`.** Alternatives: use the brand hex unmodified everywhere; adopt a different palette. Selected the ramp because the raw brand colour measures 14.93:1 on white but fails as text on any dark ground, so a single-hex palette could not satisfy both themes. Trade-off: the ramp adds a token surface that stage 08 must keep honest.
- **D-02 — follow the GPFE stage gates, including the no-production-code-before-approval rule.** Alternative: redesign directly. This costs time but is the only reason a design decision can be traced to evidence.
- **D-03 — preserve the existing URL structure** (`/`, `/install/`, `/opportunity/<id>/`). Alternative: a new route scheme. Chosen because 223 already-published URLs and the README's install instructions both point at them.

## Challenges, attempts, outcomes and unresolved risks
The brief initially under-specified what "research and taste first" meant operationally. Resolved by writing it into the brief as a hard constraint rather than an intention. Risk R-04 (approval gates) was accepted knowingly — it is slower, and it is the point.

## Gate report
- **scope** — pass. Brief states requested outcome, audiences, in-scope and non-goals. Reviewer: AI, self-review.
- **assumptions** — pass. A1–A4 recorded with the consequence of each if wrong.
- **capabilities** — pass. `capabilities.json` lists available/unavailable/unknown with restrictions and evidence.

## LinkedIn draft

**A dataset can be right and the site that serves it can still fail.**

I rebuilt a directory of 223 non-profit funding opportunities last month. The data was fine. The page was the problem.

When I looked at what I had actually shipped, the site could not tell you which of its own listings had a deadline, which had none, and which had never been checked against the funder's own portal. Seventy-three listings had no date. Thirty-four had no organisation named. If a funding deadline is the only number that matters, then a list that cannot say "we do not know" is a list that will eventually lie to someone.

So I went back to the beginning and wrote a brief before touching any code. The first thing it settled was not a colour or a layout — it was what the product actually promises. Posivio is not a marketing site for a dataset. It is a desk where someone decides whether to apply this month.

The brief also killed a plan. I had a 40-item backlog of visual improvements ready to implement. The brief made the honest question unavoidable: does this change help a programme officer in Nairobi decide, this week, whether a grant is theirs? Most of the backlog was not about that.

Three assumptions are written down where I can be wrong about them, and the risks are named rather than avoided. It is not a glamorous stage. It is the stage that decides what later work is for.

Next: go and look at how other services actually present this problem, rather than how I think they do.

*What does your team write down before it starts building?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-01-01 | fact | dataset profile, `data/opportunities.json` | ai | Counts derived from the file at analysis time; no user research |
| CL-01-02 | fact | `context/project-brief.md` | ai | Internal planning document |
| CL-01-03 | decision | D-01/D-02/D-03 in `context/decisions.jsonl` | ai | Internal decisions, no outcome claimed |

Manuscript digest recorded in `publishing/ledger/`. Review status: pending. No public posting has been authorized.

### Visual plan
Optional: one screenshot of the shipped baseline showing the ambiguity problem — a listing row where the deadline cell is empty and the reader cannot tell whether that means "no deadline" or "we didn't collect it". Original capture, no third-party assets. Alt text must describe the ambiguity, not the styling. Rights: original. Not attached until captured and reviewed.
