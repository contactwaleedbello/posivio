# DESIGN.md — Posivio

Status: proposed
Project ID: posivio | Stage: 06 | Revision: 1 | Direction: DIR-A
Approval: recorded separately by orchestrator; bind exact artifact digest after owner review.

## Design thesis

Posivio serves two groups at once: non-profit programme staff who must decide fast whether a funding opportunity is theirs, and teams who are already living inside an AI assistant and want the same answers without leaving it. Their trust must survive incomplete data — 73 of 223 listings have no deadline, 85 have no eligibility, and 34 have no organisation named. The interface should feel like a well-run civic desk: a deep forest green (#102C23) as the ground and ink, a serif voice with a neutral sans body, and a table whose rows answer fit, amount and deadline at a glance. The critical move is making *unknown* a designed state with a stated reason — so the product's honesty becomes its visual signature rather than a footnote.

Attributes and anti-attributes, with concrete implications:

| Attribute | Observable rule |
|---|---|
| Decision-first | Fit, funding and deadline are visually ranked above description, themes and tags. The description truncates; the three decision fields never do. |
| Honest surfaces | A missing value is rendered as "Not stated", "No date in dataset" or "Rolling — check listing" with a reason attached. No blank cell, no em-dash stand-in, no fabricated default. |
| One green, many roles | #102C23 is expanded into a documented tint ramp (brand-050 → brand-900) with separate light and dark derivations, each mapped to a named semantic role. |
| Restraint over spectacle | No photography, no gradient behind text, no decorative motion. Hierarchy comes from scale, weight, rules and space. |
| Calm density | Enough information to compare 223 listings without the noise of an analytics dashboard. Table rows stay scannable at nine visible per screen. |

Anti-attributes: no stock photography of beneficiaries; no infinite-scroll feed; no fake urgency counters or invented scarcity; no login wall or dark patterns; no ornamental animation.

## Evidence and direction choice

**References.** Ten references were captured and visually inspected (all `rights: reference_only`, `use: reference` — no asset is reused):

- REF-01 Grants.gov — the "Informative status" notice block teaches that scope limits deserve a first-class styled element, not a footnote.
- REF-02 GOV.UK — a saturated brand ground with a single search surface on it; hierarchy produced by type scale, not chrome.
- REF-03 Terra Viva Grants Directory — green-on-white restraint with one accent action; warmth carried by type and spacing rather than photography.
- REF-04 GrantMatch — per-listing caveat status as a designed, colour-coded element with amount and deadline beside it.
- REF-05 Claude Connectors — near-black canvas with a warm off-white and a serif display face.
- REF-06 Smithery — server/directory listing grammar with monospace metadata.
- REF-07 GetGrant, REF-08 990IQ — catalogue density and filter behaviour.
- REF-09 Grants Online — a public-sector register layout.
- REF-10 Posivio baseline — the current site, captured at 1280 and 390, which fails its own dataset (finding F-04).

**Transfer rules.** Take the *principle* (disclaimer as a designed block; one dominant search action; status as a designed element; scale over chrome), never the trade dress, code, fonts, layout or imagery. No reference font, photograph or layout is reproduced. Two sources — FundsforNGOs and Instrumentl — were blocked by bot protection and recorded as leads only, not inspected.

**The three directions.** All three rendered the same nine real listings from `data/opportunities.json` at the same comparison viewport (1280 px, light) so the comparison is fair.

| | DIR-A The Ledger | DIR-B The Field | DIR-C The Console |
|---|---|---|---|
| Metaphor | A civic register on ink | A warm field-desk for humans | An operator's terminal |
| Composition | Ruled 4-column table | 3-column card grid | Dense 5-column console rows |
| Typography | Serif display + sans body + mono data | Serif display, generous, humanist | Mono-forward, compact, terminal |
| Colour | Near-black green ink on warm paper | Deep green hero, sand + paper cards | Dark-native, green/amber on black |
| Product fit | 3 | 3 | 2 |
| Task clarity | **4** | 3 | 4 |
| Coherence | **4** | 4 | 3 |
| Distinctiveness | **4** | 2 | 3 |
| Accessibility feasibility | 2 | 3 | 3 |
| Engineering feasibility | 4 | 4 | 3 |

**Selection: DIR-A.** It scores highest on the three dimensions that carry the product promise — decision clarity (4), coherence (4) and distinctiveness (4) — and those map directly onto findings F-01 (the decision order is fit → amount → deadline), F-03 (structure beats imagery) and F-02 (verification is a design asset, not a footnote). DIR-A also resolves the dataset problem better than either alternative: a table has natural "not stated" cells, so an incomplete listing stops looking like a broken field and starts looking like a record of what the funder has and has not published. That is the single most honest thing the interface can do, and it is exactly what the baseline fails to do.

The selection is not a clean sweep, and the trade-off is real:

- DIR-A's accessibility feasibility scored **2**, the weakest of the three. The first-pass 390 px capture showed the table stacking into unlabelled blocks — the column semantics were lost and the alternating wash weakened row boundaries. This was remediated before selection was finalised (see Calibration), which is why the score was reviewed rather than accepted as fatal. The underlying risk — that a register reads cold to a first-time visitor who wanted a friendly answer — remains real and is tracked as R-03/CR-02.
- DIR-B was rejected for the strongest brand statement but the weakest distinctiveness (2): its warm sand-and-deep-green cards are the most conventional of the three, and its hero photograph strategy (REF-03's warmth) cannot be reproduced without rights-cleared imagery this project does not have.
- DIR-C was rejected despite equal task clarity (4) because its product fit is 2: it optimises for a user already inside an AI assistant, which is the install audience, while the browse page must also serve people arriving cold from a search engine.

**Limitations.** No user testing informed any score; the rubric reflects researcher judgement against the stage-01 brief and the stage-03 findings. No Figma or design-tool output was produced — the screen studies are the artifacts. DIR-B and DIR-C were not re-derived in dark theme, because the selection was made against the shared light comparison viewport and the dark derivation was applied to the selected direction only.

## Typography

- **Display / heading:** `"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Times New Roman", serif`. System-resident on macOS and iOS; falls back to Georgia then generic serif elsewhere. No web-font download — the whole site stays on one request for its CSS.
- **Body / UI:** `Inter` if the reader has it, then `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- **Data / metadata:** `ui-monospace, "SFMono-Regular", "SF Mono", Menlo, Consolas, monospace` for deadlines, counts and endpoints — the register voice needs numbers to look like figures in a ledger, not like body copy.
- **Scale:** h1 46/1.08 desktop → 30 px mobile (browse hero); detail h1 40 px → 30 px; section labels 11 px uppercase with 0.12 em tracking; body 15/1.5 desktop, 16/1.6 in the card direction; table title 19 px serif; micro-labels 11–13 px.
- **Numerals:** `font-variant-numeric: tabular-nums` on the mono family so deadline columns align down the page.
- **Measure:** body text 52–62 ch; table description 42 ch (truncated to two lines at desktop).
- **Wrapping:** the h1 may break on the em-dash but must not hyphenate; table titles wrap to a maximum of two lines.

## Color

The brand hue #102C23 has a relative luminance of 0.0203: **14.93:1 on white**, 14.30:1 on the warm paper #FCFAF4. It is superb as an ink and a light-theme ground, and unusable as text on a dark surface (finding F-05, decision D-01). The dark theme therefore does not invert the brand colour — it rebuilds the palette around a deep green-black ground (#0C1614) with the brand hue surviving as a tint accent.

**Light theme roles**

| Role | Value | Contrast evidence |
|---|---|---|
| `--bg` page ground | #FCFAF4 | — |
| `--bg-2` banded ground | #F5F1E4 | — |
| `--surface` input/card | #FFFFFF | — |
| `--ink` primary text | #102C23 | 14.29:1 on --bg, 13.19:1 on --bg-2 |
| `--ink-2` secondary text | #3E4438 | 9.63:1 on --bg |
| `--muted` labels | #5F6355 | 5.91:1 on --bg, 5.46:1 on --bg-2 |
| `--accent` links, scope tags | #1B5642 | 8.19:1 on --bg, 8.55:1 on --surface |
| `--warn` urgency, unverified | #8A5A00 | 5.67:1 on --bg, 5.01:1 on --warn-soft #F6EBD5 |
| `--rule` hairline | #91856B | 3.48:1 on --bg, 3.22:1 on --bg-2 (non-text, structural) |
| `--rule-strong` major rule | #102C23 | 14.29:1 on --bg |

**Dark theme roles (derived, not inverted)**

| Role | Value | Contrast evidence |
|---|---|---|
| `--bg` | #0C1614 | — |
| `--bg-2` | #101F1A | — |
| `--surface` | #16241F | — |
| `--ink` | #E8EDE9 | 15.54:1 on --bg, 13.57:1 on --surface |
| `--ink-2` | #C3CFC8 | 11.4:1 on --bg |
| `--muted` | #A9B8B0 | 8.92:1 on --bg, 7.79:1 on --surface |
| `--accent` | #7FD6A5 | 10.58:1 on --bg, 9.24:1 on --surface |
| `--warn` | #E0B25A | 9.37:1 on --bg, 8.18:1 on --surface |
| `--rule` hairline | #5E7B6F | 3.98:1 on --bg, 3.47:1 on --surface (non-text, structural) |
| `--on-brand` on accent | #08110E | 10.6:1 on #7FD6A5 |

**Brand tint ramp** (derived from #102C23, decision D-01): brand-900 #0B1F19 · brand-800 #123227 · brand-700 #164434 · brand-600 #1B5642 · brand-500 #2A7355 · brand-400 #3E9170 · brand-300 #6FB79A · brand-200 #A6D6C4 · brand-100 #D6EDE4 · brand-050 #EEF7F3. The ramp is a design-system concern (stage 08); stage 06 uses brand-600 for the light accent and brand-300 for the dark accent.

**Status is never colour-alone.** Every status carries a distinct dot treatment (solid green = checked, solid amber = rolling or source-listing-only, dashed outline = portal not checked) *and* a text label. The shape difference survives greyscale and colour-vision differences.

OKLCH is not used. All values are plain sRGB hex so contrast can be computed exactly, and no claim is made from lightness alone.

## Composition and layout

- Container: 1180 px maximum, 32 px gutters desktop, 16 px mobile.
- Grid: a 12-column intent, expressed as two explicit splits — hero `1.25fr / 0.75fr` (statement | record figures), detail `1.35fr / 0.65fr` (narrative | record panel).
- Breakpoints: 900 px (hero and detail collapse to one column; table becomes a stacked record) and 720 px (toolbar wraps, figures strip reflows).
- The toolbar is a full-bleed band, not a card, so filters read as a control surface rather than content.
- Vertical rhythm is a 4 px base unit expressed through 8/12/16/22/26/40/48 px steps. Whitespace separates groups; hairline rules separate rows.
- Density target: nine register rows visible above the fold at 1280 × 1100.

## Surfaces and components

- **Surfaces:** flat paper, hairline rules, one warm band for the hero and the disclaimer. No shadows except the single inset search surface on the field direction (rejected). No cards on the browse page — the table *is* the surface. The detail page's record panel is the one bordered box.
- **Borders:** 1 px `--rule` (#91856B light / #5E7B6F dark) for internal separation, 2 px `--rule-strong` for the masthead, the table head and the footer — these three rules are the register's signature. The hairline is deliberately the strongest value the register can carry while remaining a hairline: it clears the 3:1 non-text contrast threshold on every ground it appears on, because with the alternating row wash in play the rule is the primary means of separating adjacent rows.
- **Radius:** 0 in the ledger direction. The one exception is the search input and button, which share square edges to read as a form field.
- **Status dots:** 8 px, 1 px dashed border for the unknown state, paired with a text label.
- **Scope/type tags:** 11 px uppercase, 1 px border, green on a soft green ground for scope only.
- **Buttons:** the primary action is a solid ink rectangle with reversed-out text (13.54:1). The secondary action is a link with a 1 px underline in the accent colour.
- **Focus:** a 3 px solid accent ring with 2 px offset on every interactive element — a rule, not a per-component exception.
- **Disclaimer band:** a full-width `--bg-2` band above the footer, two columns on desktop, stacking on mobile. This is the "Informative status" pattern from REF-01, applied to verification state.

## Iconography, imagery and data visualisation

There is no imagery. The wordmark is a typographic lockup — "Posivio" in serif with "FUNDING REGISTER" in tracked uppercase beside it. There are no icons except the status dots, which are geometric CSS shapes rather than a glyph set. No photography is used anywhere, which keeps the site free of rights obligations and keeps the first paint at one request.

Data visualisation is limited to the figure group (223 listings · 104 countries · 6 tools · Free) set as a serif-numeral `<dl>`, and the table columns. Both are text: the count is legible to a screen reader as a definition list, and the table is a real `<table>` with a real `<thead>`. At 390 px the table becomes a stacked view, but the header row stays in the accessibility tree (visually hidden, not `display: none`) and each cell carries a `data-label` that is rendered as its column name, so the table semantics survive the reflow. The value 223 and the value 104 are counts derived from the dataset at build time and must not be hand-edited.

## Motion

There is no motion beyond focus rings, link underlines and the hover state on the action link. No transitions on scroll, no fade-in on load, no skeleton shimmer. If a filter changes the visible set, the change is instantaneous and announced by the count in the toolbar rather than by animation. `prefers-reduced-motion` therefore requires no special handling, because there is no motion to reduce.

## Constraints and anti-patterns

- **Accessibility baseline:** WCAG 2.2 AA. All recorded contrast pairs meet or exceed AA; the primary ink pair exceeds AAA.
- **Performance budget:** no web fonts, no images on the critical path, no client-side framework on the browse page beyond what is already required for filtering. The table must be usable with CSS and a small client filter only.
- **Brand rules:** #102C23 is the only brand colour; other greens are tints of it and are documented as such. Amber is the only second hue and is reserved for urgency and unverified state.
- **Honesty rules:** no countdown timers, no "X applications left", no rating stars, no "verified" badge that is not backed by a real `added_by` curator record in the dataset.
- **Contextual exception:** in the dark theme, the brand hue appears as #7FD6A5 rather than #102C23, because the brand hue fails contrast as text on any dark ground. This is documented, not incidental.
- **Anti-patterns:** copying a reference's trade dress, adding a footer disclaimer instead of a designed disclaimer element, blanking unknown values, and using a hero photograph that this project has no licence to use.

## Calibration

Targets: T-01 browse 1280 light (the shared comparison viewport), T-02 browse 390 light, T-03 browse 1280 dark, T-04 detail 1280 light, T-05 install 1280 light. All five are required for the selected direction. All three directions were inspected on T-01; DIR-B and DIR-C additionally on T-02.

Selected-direction artifacts:

| Target | Artifact | Method |
|---|---|---|
| T-01 | `design/studies/dir-a.png` | Headless Chrome (CDP), 1280×1100, deviceScaleFactor 2 |
| T-02 | `design/studies/dir-a-mobile.png` | Headless Chrome (CDP), 390×1000, deviceScaleFactor 2 |
| T-03 | `design/studies/dir-a-dark.png` | Headless Chrome (CDP), 1280×1100, dark emulated media |
| T-04 | `design/studies/dir-a-detail.png` | Headless Chrome (CDP), 1280×1250 |
| T-05 | `design/studies/dir-a-install.png` | Headless Chrome (CDP), 1280×1250 |

All captures were visually inspected as rendered pixels, not read as source.

**Contrast results** — every pair below was computed with the design guard's `contrastRatio` against opaque sRGB values; no pair was rounded up.

| Pair | Kind | Level | Ratio | Threshold |
|---|---|---|---|---|
| #102C23 on #FCFAF4 | normal_text | AA | 14.30 | 4.5 |
| #102C23 on #F5F1E4 | normal_text | AA | 13.21 | 4.5 |
| #102C23 on #FFFFFF | normal_text | AAA | 14.93 | 7 |
| #5F6355 on #FCFAF4 | normal_text | AA | 5.91 | 4.5 |
| #5F6355 on #F5F1E4 | normal_text | AA | 5.46 | 4.5 |
| #3E4438 on #FCFAF4 | normal_text | AAA | 9.63 | 7 |
| #1B5642 on #FCFAF4 | normal_text | AAA | 8.19 | 7 |
| #1B5642 on #E7EFE9 | normal_text | AA | 7.30 | 4.5 |
| #8A5A00 on #F6EBD5 | normal_text | AA | 5.01 | 4.5 |
| #8A5A00 on #FCFAF4 | normal_text | AA | 5.69 | 4.5 |
| #F6F4EA on #102C23 | normal_text | AAA | 13.54 | 7 |
| #E8EDE9 on #0C1614 | normal_text | AAA | 15.54 | 7 |
| #A9B8B0 on #0C1614 | normal_text | AAA | 8.92 | 7 |
| #A9B8B0 on #16241F | normal_text | AAA | 7.79 | 7 |
| #7FD6A5 on #0C1614 | normal_text | AAA | 10.58 | 7 |
| #7FD6A5 on #16241F | normal_text | AAA | 9.24 | 7 |
| #E0B25A on #16241F | normal_text | AAA | 8.18 | 7 |
| #08110E on #7FD6A5 | normal_text | AAA | 10.58 | 7 |
| #91856B on #FCFAF4 | non_text | AA | 3.49 | 3 |
| #91856B on #F5F1E4 | non_text | AA | 3.22 | 3 |
| #91856B on #E7EFE9 | non_text | AA | 3.11 | 3 |
| #5E7B6F on #0C1614 | non_text | AA | 3.98 | 3 |
| #5E7B6F on #16241F | non_text | AA | 3.47 | 3 |

**Critique and retest.** The first-pass mobile capture (CR-01, major, resolved) showed the stacked table losing its column semantics because the `<thead>` was `display: none` and the cells carried no labels. Remediation: the header row was moved to a visually-hidden-but-present position, each `<td>` gained a `data-label`, and a `::before` rule renders that label in the micro-label style above the stacked cell. Retest artifact: `design/studies/dir-a-mobile.png`, where FUNDING, DEADLINE and ACTION now label their cells. CR-05 (major, resolved) records that the original hairline rule #D8D3C4 measured only 1.43:1 against the page ground, far below the 3:1 required of a non-text contrast element that carries structure; the rule was darkened to #91856B in light and lightened to #5E7B6F in dark, all five calibration targets were re-rendered, and the recaptured study shows the separators now legible while the page keeps its refined character. CR-02 (minor, **resolved in revision 2**) records that the register voice can read formal to a first-time visitor. The revision warmed the copy without touching the structure: the hero headline became "Find the funding you can actually apply for", the lede explains what each entry shows and why it can be trusted, and the verification band was rewritten as "What 'checked' means" — 47 entries verified by a person against the funder's own page, 176 from public listings and unchecked, so the reader is told what the number does and does not mean. The table itself was left untouched: the authority of the record is the product's differentiator. Retest artifact: `design/studies/dir-a.png`. CR-03 (minor, **resolved in revision 2**) recorded that the dark-theme search input painted white rather than the surface token; the cause was the UA's native search widget forcing its own canvas over the token, remediated with `appearance: none` on the search input so `--surface` governs. Retest artifact: `design/studies/dir-a-dark.png`, where the field now renders on the dark surface (#16241F). CR-04 (advisory, open) records the unbalanced detail-page column.

## Revision 3 — the register turned outward

Revision 3 answers the owner's re-scope: the website's job is to get Posivio into the visitor's AI assistant, not to be a directory. The register language survives; what it is *for* changed.

**The homepage is now an install page.**

| Order | Element | Why |
|---|---|---|
| 1 | Eyebrow: "A free connector for Claude, ChatGPT & Gemini" | Names the agents before anything else, so the visitor knows this is for their tool |
| 2 | Headline: "Ask your AI for funding. It already knows 223 opportunities." | A promise to the visitor, not a description of the product |
| 3 | Promise line | One sentence on what the connector does and that it is read-only |
| 4 | **The copy-link row** | The primary action: the endpoint URL in a bordered box, with an ink-filled "Copy link" button. The only reversed element on the page |
| 5 | "That's the whole install" | Answers the two objections before they form: no account, no key, no payment |
| 6 | Three numbered steps | Copy the link → add it to your assistant → ask in plain language |
| 7 | Agents strip | Claude, ChatGPT, Gemini, Claude Code, Cursor, and a link to per-agent steps |
| 8 | How it works | Three ruled columns: what the three tools actually do |
| 9 | The honest band | What it will not do, and the standing "confirm on the funder's page" caveat |
| 10 | The secondary door | Search, clearly labelled as the alternative for people who cannot install |

**The card grid is removed.**

The browse route's card grid was the clearest instance of what the owner called AI slop, and the tells were all measurable: `border-radius` on every card, a `box-shadow`, `border-radius: 999px` pill badges, `transform: translateY(-1px)` on hover, and a `1px dashed` divider on the meta row. That is the default SaaS card template, not a designed component.

The register replaces it. Rows are separated by hairline rules and an alternating wash. The type and scope qualifier is a plain uppercase line rather than a badge pair. Funding, deadline and the verification state read as columns across nine rows without opening anything. The apply link is a ruled underline, not a filled button — nine filled buttons would turn the page back into a row of calls to action. No element in the browse route has a border radius, a shadow, or a hover lift.

**The sources are gone from the public interface.**

The detail page's "Source" card is removed. The visitor is sent to the funder's own application page and nowhere else. The `source` field stays in the dataset and in the MCP tool output, so this is a presentation rule and not data loss (R-18, AC-18c).

**Structural change to routes.** The homepage route `/` is now the connect page. The register moved to `/browse/`. The per-agent install steps live at `/install/`. The URL structure constraint (R-10) is amended by owner instruction.

## Revision 2 — copy warmth and a softer register

Revision 2 answers the stage-06 critique (CR-02) without changing the direction's structure. The brief was: warm the copy, keep the structure.

**What changed**

- **Copy.** The hero headline moved from a description of the dataset to a promise the reader cares about: *Find the funding you can actually apply for.* The lede now says what every entry carries (deadline, amount, verification status) and why that matters — so you know what to trust before you spend an evening on an application. The verification band was rewritten from a bare "Verification" label into *"What 'checked' means"*, which states the 47/176 split in full and tells the reader to treat unchecked entries as a starting point rather than a fact. The footer states the same caveat in one line.
- **Ground.** The paper warmed from `#FBFAF6` / `#F3F1E8` to `#FCFAF4` / `#F5F1E4`, the secondary ink moved from `#3A4136` to `#3E4438`, and the muted label colour from `#5E6558` to `#5F6355`. The hero gained a soft mint wash (`--hero-wash`, a radial gradient at 20% of the brand-300) so the page has a warm centre of gravity instead of a flat field. All ratios were recomputed; every pair still passes at its recorded level.
- **Register feel.** Rows gained vertical breathing room (16 → 18 px), row titles grew from 19 px to 20 px, and the alternating wash is now a token (`--row-wash`) rather than an inline rgba. The table's rules, column structure, status dots and tags are unchanged — the register still reads as a document.
- **Dark theme.** The wash and row tokens were derived for the dark surface as well, so the two themes share one system.

**What deliberately did not change**

The table itself. The type hierarchy, the column set, the status vocabulary, the figure strip, and the fact that the table is the page surface are all as approved in revision 1. Revision 2 makes the register *inviting*; it does not make it less authoritative.

**Token discipline.** `design/studies/ledger-tokens.css` is now the single source of truth for all five calibration targets. The revision-2 token file was promoted into it and the temporary duplicates removed, so the studies cannot drift apart again.

## Acceptance and handoff

**Mandatory checks before stage 09**

1. Every listed contrast pair recomputed from the shipped token values and passing at its recorded level.
2. The 390 px reflow keeps the table header in the accessibility tree and labels the stacked cells.
3. Keyboard traversal of browse → detail → install with a visible focus ring at every stop.
4. `prefers-color-scheme: dark` renders the dark token set on browse, detail and install, with no unstyled fallback.
5. Counts in the figure group derived from the dataset at build time, never hard-coded.
6. No reference font, photograph, layout or code reproduced from the ten inspected references.

**Unresolved risks**

- R-03 (redesign regressions): the register is a structural change to every page. Mitigation: the URL structure (`/`, `/install/`, `/opportunity/<id>/`) is preserved exactly, so no link breaks.
- CR-02 (open, minor): tone warmth. Owned by stage 07 UX writing.
- No user testing has been done. The decision order in F-01 comes from research, not observation of real users.

**Stage 07 scope.** Interaction contracts for the filter bar (type, scope, sort, hide-passed-deadlines), the search field and its empty and no-result states; UX writing for every state including "not stated" and "no date in dataset"; the detail page's record panel behaviour; the install page's copy-to-clipboard feedback.

**Stage 08 scope.** The token set in `design/studies/ledger-tokens.css` becomes the design system: the full brand ramp with documented roles, spacing and type scales, component contracts for the table row, status dot, tag, tag pair, toolbar, disclaimer band and step block, and the light/dark theme pair.

**Approved direction reference.** DIR-A "The Ledger — civic register, turned outward", bundle revision 3, artifact `design/DESIGN.md` at the digest recorded in `design/bundle.json`. No production frontend until stages 06, 07 and 08 are approved.
