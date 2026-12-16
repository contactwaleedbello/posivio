# Stage 06 — Calibrate / revision 2

## Objective and scope
The hard aesthetic gate. Develop three materially different directions, render each with the same real listings, inspect the rendered pixels, select one, and bind the selection to an exact `DESIGN.md` digest. No production code may be written until this stage is approved.

## Deliverables and artifact manifest
- `design/bundle.json` — thesis, 5 attributes, 5 anti-attributes, 10 references, 5 calibration targets, 3 directions with scores and studies, selected direction DIR-A, 26 contrast pairs, 5 critique records, rights and accessibility gates both `pass`, status `ready`.
- `design/DESIGN.md` — the design specification for DIR-A at revision 2, including a revision record for the copy-warmth pass.
- `design/studies/` — 6 direction studies (3 directions × desktop + mobile), 3 selected-direction target studies (dark browse, detail, install), the shared token sheet, and the shared content model.
- `design/references/` — 13 reference captures, all reference-only.

## Evidence and limitations
Three directions were authored and rendered as original HTML/CSS: **DIR-A "The Ledger"** (civic register, ruled table, serif voice), **DIR-B "The Field"** (warm sand and deep green, card grid, generous scale), **DIR-C "The Console"** (dark-native operator's tool, monospace, dense rows). All three rendered the same nine real listings from the dataset at the same 1280 px light comparison viewport, so the comparison is fair.

DIR-A was then inspected on all five required targets: browse 1280 light, browse 390 light, browse 1280 dark, detail 1280 light, install 1280 light. Every capture was inspected as rendered pixels, not read as source.

Ten references were visually inspected — Grants.gov, GOV.UK, Terra Viva, GrantMatch, Claude Connectors, Smithery, GetGrant, 990IQ, Grants Online, and the project's own baseline. All are `reference_only`; no third-party code, font, photograph or layout is reproduced.

## Decision journal
- **Selected DIR-A, with the accessibility score reviewed rather than accepted.** DIR-A leads on task clarity (4/4), coherence (4/4) and distinctiveness (4/4), and it is the only direction whose composition answers F-01's decision order structurally rather than as metadata inside a card. It also resolves the dataset problem better than either alternative: a table has a natural "not stated" cell, so an incomplete listing stops looking like a broken field (F-04). But its accessibility feasibility scored **2** — the lowest of the three — so the first 390 px capture was inspected, the table's column-semantics loss was found, and the remediation was applied and re-inspected *before* this rationale was written.
- **DIR-C rejected at equal task clarity on product fit.** The Console is genuinely the densest and clearest of the three, and it is the best fit for someone already inside an AI assistant. But browse must also serve people arriving cold from a search engine, and DIR-C's product fit scored 2.
- **DIR-B rejected on distinctiveness and rights.** Its warmth depends on the documentary-photography strategy of REF-03, whose rights this project does not hold, and its distinctiveness scored 2 — the most conventional of the three.
- **D-01 executed as a derived dark theme, not an inversion.** #102C23 measures 14.93:1 on white and fails as text on any dark ground (F-05), so the dark palette was rebuilt around a #0C1614 ground with the brand hue surviving as a #7FD6A5 accent.

## Challenges, attempts, outcomes and unresolved risks
**CR-01 (major, resolved).** The first 390 px capture showed the stacked table losing its column semantics — the `<thead>` was `display: none`, so the headers were gone from the accessibility tree entirely, and the cells carried no column names. A screen-reader user had no way to know that "31 Mar 2027" was the deadline rather than the funding amount. Remediation: the header row was made visually-hidden-but-present, every cell gained a `data-label`, and a `::before` rule renders the label. The retest capture shows FUNDING, DEADLINE and ACTION labelling their cells.

**CR-05 (major, resolved).** The hairline rule #D8D3C4 measured 1.43:1 against the page ground — far below the 3:1 that WCAG 2.2 requires of a non-text element carrying structure. With the alternating row wash in play, the rule is the primary row separator, so this was a real failure, not a decorative one. The rule was darkened to #91856B in light and lightened to #5E7B6F in dark, all five targets were re-rendered, and the recaptured study shows the separators now legible while the page keeps its refined character. Both changes are in the shipped token set rather than patched per page.

**Two tooling failures worth recording.** The first: four captures came out blank at 21–40 KB against a 900 KB baseline. The cause was not the pages — the CDP screenshot helper was passed a bare `127.0.0.1:4174/...` URL without a scheme, and `Page.navigate` treated it as invalid, silently capturing an unstyled blank page. The lesson is that a blank capture is not a styling failure, and the file size was the tell. The second, in revision 2: after the CR-03 fix the recaptured files came out at *byte-identical* sizes to the previous run, which looked like the browser was serving a stale stylesheet. It was not — the server was already sending the new CSS, and the pixel sample of the capture proved the search field had in fact changed. The second lesson is that a file-size fingerprint is evidence, not proof; sample the pixels before concluding that a change did not land.

**Revision 2 — the owner asked for a warmer register, and the structure stayed put.** CR-02 (minor) was resolved in revision 2 rather than deferred to stage 07, because the owner's brief was "warm the copy, keep the structure" and the three areas they named were all copy and surface: the hero headline and lede, the verification and scope copy, and the register's visual feel. The headline became "Find the funding you can actually apply for"; the lede now says what every entry carries and why it can be trusted; the bare "Verification" label became "What 'checked' means", stating the 47/176 split in full and telling the reader to treat the unchecked entries as a starting point rather than a fact. The paper warmed from #FBFAF6/#F3F1E8 to #FCFAF4/#F5F1E4, the hero gained a soft mint wash, and rows gained vertical breathing room. The table itself — column set, rules, status vocabulary, the fact that the table *is* the page surface — was not touched. All 26 contrast pairs were recomputed against the revised tokens and still pass at their recorded level.

**CR-03 (minor, resolved in revision 2).** The dark-theme search input painted white rather than the surface token. The cause was not a hard-coded colour but the UA's native search widget forcing its own canvas over the token; the fix was `appearance: none` on the input so `--surface` governs. Pixel-sampling the recaptured dark study confirms the field now renders on #16241F.

**Unresolved.** CR-04 (advisory, open) — the detail page's two columns bottom out at different heights.

**Limits.** Reviewer mode is `self_review` — no independent design reviewer was available in this environment. No user testing informed any score. DIR-B and DIR-C were not re-derived in dark theme, because selection was made against the shared light comparison viewport.

## Gate report
- **visual-directions** — pass. Three directions, pairwise differing on at least three of the seven dimensions, each with dimensions, trade-offs, six 0–4 scores with rationales, and at least one visually inspected reference. Verified by `design-guard.validateDesign` returning `{valid: true}`. Reviewer: AI, self-review.
- **visual-calibration** — pass. DIR-A inspected on all five targets as rendered pixels; DIR-B and DIR-C inspected on the shared comparison target and on mobile; three distinct artifact digests, no reused captures.
- **rights-accessibility** — pass. `rightsStatus: pass` — ten reference-only references, no third-party asset reproduced. `accessibilityStatus: pass` — 26 contrast pairs, every one computed with the guard's own `contrastRatio` against opaque sRGB values and none rounded up; all 26 pass their declared level, 15 of them above AA. Recomputed in revision 2 against the revised token values: 26/26 still pass.

## LinkedIn draft

**I rendered three websites with the same nine listings, then had to argue myself out of the one I liked least.**

The hardest part of a redesign is not making something look good. It is making the choice defensible — and the choice I actually wanted was not the one I made.

The three directions were a civic register (ruled table, serif, near-black green on paper), a warm field desk (sand and deep green, cards, generous type), and a dark operator's console (monospace, dense, for people already inside an AI assistant). All three rendered the same nine real funding listings at the same viewport, so the comparison was honest rather than a set of three different-looking screenshots.

My favourite on sight was the register. It also happened to score highest on task clarity, coherence and distinctiveness — the dimensions that map onto what the research actually found, namely that a programme officer decides in the order fit, then funding, then deadline, and that the interface should be structure rather than imagery.

But the register scored *worst* on accessibility, and that is where the interesting work was. At 390 pixels the table stacked into unlabelled blocks: I had removed the header row from the accessibility tree entirely, so a screen-reader user had no way to know that a date was a deadline rather than a funding amount. The fix was to keep the header present but visually hidden, and to label every stacked cell. Then I looked at the hairline rules and found they measured 1.43:1 against the page — well under the 3:1 that WCAG requires of a separator that carries structure. The rules got darker and every screen was re-rendered.

Then I asked for the direction to be revised, and the interesting constraint was what *not* to change. The register was correct on structure — it is a document, and the document is the product's differentiator — but it read cold to someone arriving cold. So the copy was warmed and the paper was warmed and the hero was given a soft wash, and the table was left exactly as it was. The headline now promises a thing rather than describing a dataset: *find the funding you can actually apply for*. The verification band stopped being a label and started being an explanation of what the number actually means — 47 entries checked by a person against the funder's own page, 176 taken from public listings and unchecked, and you should treat those as a starting point rather than a fact.

The direction I chose is not the one I picked first on taste. It is the one that survived being rendered, inspected and measured.

*Which would you have chosen — and which would you have checked?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-06-01 | fact | `design/bundle.json` scores and studies | ai | Researcher rubric; no user testing; self-review only |
| CL-06-02 | fact | `design/bundle.json` contrastPairs and guard results | ai | Opaque sRGB pairs computed mechanically; not a conformance claim for the shipped product |
| CL-06-03 | decision | DIR-A selectionRationale in `design/bundle.json` | ai | A design decision, not a measured outcome |
| CL-06-04 | fact | CR-01, CR-02, CR-03 and CR-05 in `design/bundle.json` | ai | Defects found and remediated in the study artifacts, not in the shipped site |
| CL-06-05 | decision | DIR-A revision 2 in `design/DESIGN.md` and `design/bundle.json` | ai | A revision decision, not a measured outcome |

Manuscript digest recorded in `publishing/ledger/`. Review status: pending. No public posting has been authorized.

### Visual plan
Suggested: a triptych of the three directions at the shared comparison viewport, captioned with the decision each one made. All three are original work, so rights are original. Alt text naming each direction and its defining choice. Do not attach the reference captures — they are reference-only.
