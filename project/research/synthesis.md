# Stage 03 — Research Synthesis

Project ID: `posivio` | Revision 1 | Date: 2026-12-16 | Status: **proposed**

## Findings

**F-01 · The three decisions are fit, amount, deadline — and they belong on top.**
*Pattern · medium confidence · evidence E-01, E-02, E-09 · counter E-17, E-18.*
GrantMatch, the UK government's own service framing and Grants.gov's authority
landing all point at the same decision order; commercial catalogues counter
with account-based matching. *Limits:* no user research; inference from
surfaces.

**F-02 · Verification visibility is a design asset.**
*Observation · medium confidence · evidence E-01, E-02, E-10.*
Both surfaces that made verification visible gained authority; Posivio buries
its caveat in the footer. *Limits:* authority inferred from placement.

**F-03 · Comparison needs structure, not imagery.**
*Pattern · medium confidence · evidence E-08, E-10, E-14 · counter E-05, E-18.*
Editorial grids and horizontal tile rails fail the "compare 223" job; Terra Viva
shows photography can carry warmth without blocking search. *Limits:* untested.

**F-04 · The current site fails its own dataset.**
*Observation · high confidence · evidence E-10.*
73/223 no deadline, 85/223 no eligibility, 34/223 no organisation — all
rendered through one fixed template, so gaps read as brokenness.

**F-05 · #102C23 is a light-theme ground and ink, never a dark-theme text colour.**
*Observation · high confidence · evidence E-11, E-07, E-08.*
Luminance ≈0.02 → ≈14.9:1 on white; unusable on dark grounds. Dark mode needs a
lighter brand ramp — exactly what Anthropic's and Smithery's dark canvases do.

**F-06 · Install and browse are different jobs with different grammars.**
*Pattern · medium confidence · evidence E-07, E-08, E-09 · counter E-13, E-17.*
Directory install = URL + capability line; catalogue marketing = hero scale.
Posivio needs a guide shape that still scans like a directory entry.

**F-07 · Scale is the default trust signal — but Posivio's scale is small.**
*Hypothesis · low confidence · evidence E-13, E-12, E-10 · counter E-01.*
Posivio can answer honestly (223 listings, 6 tools, 0 tracking, MIT) rather than
borrowing counts. *Limits:* untested hypothesis; Grants.gov shows authority can
substitute for scale.

## Opportunity statements

| ID | Opportunity | Adaptation | Priority |
|---|---|---|---|
| O-01 | Rebuild the card as a decision object — fit, amount, deadline on top | adapt | high |
| O-02 | Designed "unknown" states instead of empty fields; completeness as trust signal | adopt | high |
| O-03 | Let the brand colour do structural work via a documented tint ramp and a separate dark ground | adopt | high |
| O-04 | Two visual grammars: comparison-first browse, instruction-first install | adopt | medium |
| O-05 | Working search surface as the hero's primary action | adopt | medium |

Each opportunity in `synthesis.json` carries ≥2 materially distinct alternatives
(including non-build options such as hiding incomplete listings, single-theme
only, one-grammar-for-all) with trade-offs, validation plans and risks.

## Contradiction log

- **C-01 (resolved)** — Authority via institutional chrome vs per-listing
  honesty vs scale/accounts. Posivio has neither chrome nor accounts → adopt
  per-listing verification + honest counts; reject the matching model.
- **C-02 (resolved)** — Warm photographic identity vs comparison structure.
  Take Terra Viva's warmth and green-on-white restraint; reject photography
  and Smith's density.
- **C-03 (unresolved)** — Scale signal vs authority seal. To be settled at
  stage 06 by comparing a count-led hero with a quality-led hero.
- **C-04 (unresolved)** — Warmth vs analysis as the lead register. "Warm
  institutional without photography" must be developed as a direction.
- **C-05 (resolved)** — Install page as directory entry vs guide. Guide-first,
  but keep a scannable capability line.

## Local adaptation

The dataset's centre of gravity is the UK (59 of 223) with a meaningful Africa
block (25) and long tail of collected feed listings (176 of 223 come from the
collector, many without deadlines). The design therefore must:
1. look credible to a UK grant officer and an African field NGO equally,
2. never imply more verification than the data carries,
3. treat absence of a deadline as normal, not as a defect.

## Unanswered questions / primary research proposed

1. Does the "unknown deadline" treatment read as *honest* or as *low quality*?
   (5 users, 2 Africa, 2 UK, 1 global)
2. Do non-profits want the MCP connector, or the website, first? (informs the
   hero order)
3. Does a per-listing verification state change willingness to apply?

## Stage 04 handoff (not started)

Stage 04 product strategy should convert O-01…O-05 into requirements and
acceptance criteria for the website redesign. Stage 06 may start in parallel
since its inputs (research synthesis + brand + dataset reality) are now
sufficient.

## Gate report

| Criterion | Status | Evidence |
|---|---|---|
| evidence-synthesis | **pass** | 7 findings, each with evidence IDs, confidence, rationale and limits; `research-guard` validates bundle+synthesis clean |
| alternatives | **pass** | Every opportunity lists ≥2 materially distinct alternatives including non-build options |

**Limitations:** no primary research; 2 comparators are leads only; findings
remain surface-level inference.
