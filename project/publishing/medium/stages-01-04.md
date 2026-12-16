# Medium manuscript — Stages 01–04 (PROVISIONAL)

Status: provisional (revision 2 — install-first re-scope). Stage 04 was re-opened when the owner re-framed the product: the website's job is to get Posivio into the visitor's AI assistant, with search demoted to a secondary path. This manuscript is re-reviewed against the revision-2 requirements and becomes final only after stage 04 approval.

## Title
The dataset was right. The page was wrong.

## Subtitle
Four stages of research, contradiction and scoping on a directory of 223 non-profit funding opportunities — and why the most important requirement turned out to be "don't personalise".

---

## The problem

Posivio is a directory of non-profit funding opportunities — grants, fellowships, seminars and events — with a read-only MCP endpoint so that AI assistants can query the same data. The dataset was collected months ago. The site that served it shipped. And then, when I looked at it properly rather than admiring it, the thing that was wrong was not the data.

It was that the page could not tell you what it knew.

Seventy-three of the 223 listings had no deadline. Eighty-five had no eligibility criteria. Thirty-four had no organisation named. The interface had no way to distinguish "this funder publishes no deadline" from "we have not collected it yet", because both rendered as an empty cell. For a product whose entire value proposition is helping a programme officer decide whether to apply this month, that is not a cosmetic problem. It is the product quietly failing at the one job it exists to do.

This is a four-stage account of fixing that, from the brief through the research, the synthesis, and the requirements.

## Stage 01 — a brief, before a backlog

I am not a team. This is one person and an AI assistant, working through a staged process that required a written brief before any production code, and required that brief to name what was out of scope.

The brief did two useful things and one awkward thing.

The two useful things were settling the audience and settling the constraints. The site ships as a static export — no server rendering, no runtime API — which meant the entire dataset has to be compiled into the bundle and all filtering happens client-side. That single constraint shaped every later decision about performance and about what the page could and could not claim in real time. The brand colour was also fixed early: `#102C23`, a deep forest green.

The awkward thing was a backlog of about forty visual improvements that I had ready to implement. Writing the brief forced the honest question: does this change help a programme officer in Nairobi decide, this week, whether a grant is theirs? Most of the backlog was not about that. It was not thrown away, but it was reclassified as something that has to earn its place later.

I also wrote down what I was assuming, and what would happen if each assumption turned out to be wrong. Three decisions came out of this stage and stayed stable:

- **D-01.** Derive a contrast-verified tint ramp from `#102C23` rather than using the brand hex everywhere. The raw brand colour measures 14.93:1 against white — excellent — and fails completely as text on any dark ground. A single-hex palette could not satisfy both themes.
- **D-02.** Follow the staged process, including the rule that no production code ships before the design stages are approved. It costs time. It is also the only reason a design decision can be traced back to a finding.
- **D-03.** Preserve the existing URL structure — `/`, `/install/`, `/opportunity/<id>/`. Two hundred and twenty-three published listing URLs and the repository README both depend on them.

## Stage 02 — where the data lives, and where nobody looks

Stage 02 was research: search public sources, inspect the ones that matter, and log the evidence with its limits.

The useful finding was structural rather than visual. Almost every directory I inspected put a photograph or a marketing card at the top, then buried the two things a programme officer needs — how much, and by when — inside a detail page. GrantMatch was the exception: it put a fit status and the deadline-in-days directly on the preview card. That single layout decision stayed with me for the rest of the process.

I also looked for the parts of the world the large directories ignore. Most of the ones aimed at non-profits are US- and UK-centric. Posivio's dataset has 25 listings for Africa, and I found no Western directory with a comparable local view, so I researched Sub-Saharan Africa specifically rather than assuming the UK/US pattern held.

Five regions were researched: global funding discovery, Sub-Saharan Africa, Europe (UK), North America, and Europe outside the UK. Five were explicitly out of scope — South America, South-East Asia, Central Asia, the Middle East and Oceania — and North Africa was planned but never reached. That last one is a genuine gap rather than a considered exclusion, and it is recorded as such.

Two of my most quotable sources, FundsforNGOs and Instrumentl, were behind bot protection. Both would have been perfect for describing how eligibility and deadline conventions differ across directories. I could not inspect them, so they were dropped from the evidence set entirely — not cited from a search-result snippet, not paraphrased from memory. Their absence is the honest outcome.

The mechanical part of this stage was less interesting and more useful. The research bundle failed its first validation for six separate reasons: an invalid timestamp, evidence pointing at sources that had not actually been retrieved, a target region missing from the coverage list, budget fields nested under the wrong key, researched regions with no matching evidence, and evidence not linked to any logged query. Every fix was a change to the data, not a relabelling of the check.

## Stage 03 — the part that was supposed to be tidier and wasn't

I expected synthesis to be cleaner than research. It was not. Five contradictions came out of the stage 02 evidence, and two of them are still open right now.

**The pattern I could not honestly copy.** GrantMatch's plain-language fit status — "good fit", "check one thing" — was the single best pattern I found. It depends entirely on eligibility data. My dataset does not have eligibility for 85 of 223 listings. So the best pattern in the research was the one pattern the data could not support. That tension did not get resolved; it got written into the design requirements as a constraint.

**The tone conflict.** Research said a directory that reads as authoritative makes people trust the data, and a directory that reads warm makes people apply. Those pull in opposite directions, and I have no evidence that settles which one a small field organisation needs more. This one is still open, and it is tracked as an open conflict rather than being quietly decided by whoever wrote the CSS last.

**The dataset as evidence.** The profile of the corpus turned out to be a finding in its own right: 159 grants, 37 fellowships, 10 seminars; 104 country-scoped, 86 global, 25 regional; 73 with no deadline; 47 curated by a person and 176 collected automatically with nobody checking them; 4 deadlines already in the past.

The synthesis validator rejected my first pass because two findings cited evidence records that had been deleted when the blocked sources were demoted, and because two findings with recorded opposition had no corresponding conflict entry. The fix was not to delete the opposition — it was to write conflict records C-04 and C-05 to hold it. The contradiction *is* the finding.

## Stage 04 — sixteen requirements, and one exclusion

Stage 04 turned the synthesis into scope. Sixteen requirements, 46 acceptance criteria, four roles, six metrics. Every requirement names its basis: a finding, a decision, or — in exactly one case — a hypothesis.

That hypothesis is "do not ship a web font". I have no measurement of what connection the target audience actually has; I am asserting it from experience. So it is written as a hypothesis with a validation plan, an owner, and a measurable threshold, and it will either be measured at build time or it will fail.

The requirement register rejected itself once. Seven must-functional requirements described what happens when things work and what must always be true, but not what happens when the dataset is malformed, when the clipboard write is blocked, or when a requested listing id does not exist. Those seven failure criteria were missing, and they are the criteria I would most want a colleague to check, because they are where an honest product actually lives.

**R-16 is the requirement I did not write.** Personalised recommendations are excluded, not deferred. A recommendation that requires an account would breach the no-login constraint and pull in a data-protection posture this project has explicitly declined. A recommendation that does not require an account is a default sort order, which the browse page already provides. Recording it as excluded — with the reasoning attached — is more useful than leaving it off the list, because the next person to propose it will find the argument already made.

**Two metrics are marked unavailable.** "Time to a shortlist" and "detail-page reach rate" are exactly what I would want to know and cannot measure, because the project does not track visitors. Both are in the register with the reason stated. A third metric — "no field is blank in the rendered output" — is build-time and measurable without touching visitor data, which is why it survived while the other two did not.

**And the smallest requirement may be the load-bearing one.** Every number the site displays must be computed from the dataset at build time. No hand-written counts. The previous site contradicted its own data; this is the specific rule that stops it happening again.

## Where this stands

Four stages in: a brief, researched evidence with named gaps, a synthesis that keeps its contradictions open, and a requirement register where every line traces to a source and every exclusion explains itself.

Next is the part I am least sure about and most invested in: three materially different visual directions, rendered with the same real listings, compared honestly, and only then a choice — with the alternative that lost recorded as clearly as the one that won.

*This is a provisional manuscript. It covers stages 01–04 and will be finalised only after stage 04 approval, re-reviewed against all four approved revisions.*

---

## Visual plan
1. **The blank cell.** A crop of the previous interface where a deadline cell was empty, captioned with what the visitor could not tell. Original capture. Alt text must describe the ambiguity, not the styling.
2. **The coverage map.** An original diagram of the five researched regions against the five skipped ones, with North Africa marked as planned-but-missed rather than skipped. Rights: original.
3. **The traceability spine.** Requirement → finding → acceptance criterion, with R-16 drawn as a deliberate off-ramp labelled with its exclusion reasoning. Rights: original.
4. **Reference directories.** Described in text only. All inspected directories are reference-only sources and their screenshots must not be redistributed.

## Limitations
No user testing informed any finding, requirement or score. All counts describe the dataset as it stood at the time of analysis. Two sources could not be inspected and were excluded. Two of the five recorded conflicts remain unresolved and are carried forward rather than settled.

## References
Public sources inspected in stage 02 are listed in the project's research bundle with their locators and access status. Stage 03 findings F-01…F-07 and conflicts C-01…C-05 are internal synthesis records; their upstream sources are public and cited individually in the research bundle.


## Revision 2 — the re-scope that changed what the homepage is for

Halfway through the design stage, the owner read the approved direction back and said something that invalidated it in one sentence: the website's job is not to let people search — it is to get Posivio into the assistant they already use.

That is a different product from the one the first four stages described. The research had found that a programme officer decides in the order fit, then funding, then deadline, and the register was built around that order. But the register assumed the visitor was going to browse. The owner's point was that most of them are not: they already work inside Claude or ChatGPT or Gemini, and the fastest way for them to get funding data is to connect Posivio and ask in plain language.

So the scope was rewritten. The homepage's primary action became the copy-link handoff; search moved to `/browse/` as a secondary path for people who cannot install or want to look first. Three requirements were added or changed:

- **R-17 (new, must).** The lazy path is the default path: one visible primary action above the fold, and everything else on the page is optional reading. A visitor who reads only the first screen can still complete the install.
- **R-18 (new, must).** Collection sources stay out of the public interface. The owner treats them as the product's trade secret, and the visitor is sent to the funder's own page to apply instead.
- **R-06 (re-ranked).** Installing the connector is no longer a page-level requirement — it is the homepage's reason to exist, and it now belongs to a new primary actor, ROLE-05, the first-time visitor with an AI assistant.

The lesson from the first pass holds and got sharper: a design direction is only as good as the job it was pointed at. DIR-A was a good answer to "help me search 223 listings". It was the wrong answer to "get me into my assistant". Both are true, and the second one is the product.
