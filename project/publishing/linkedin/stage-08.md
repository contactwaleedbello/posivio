# Stage 08 — Design system / revision 2

**Status: revision 1 was approved by the owner on 2026-12-24**, with the three choices below. **Revision 2 is proposed and not yet approved.** No website code has changed.

## Revision 2 — proposed
The owner first asked for a quieter look on the whole site. After seeing that draft, the owner asked for more: modern pages, Browse led by its search, then three new opportunities, two fellowships and the open grants, cards, and a normal-looking colour treatment that may use gradients. This version replaces the draft. The owner then liked it and asked for one change: no filters on Browse, and only the search and the new opportunities until someone searches. The owner also asked for the line about unchecked listings to be fixed or removed. An automatic check against the official government pages now replaces it.

- **What each page shows, what changed, and which earlier approved files it overrides:** `design/system/DESIGN-SYSTEM.md`.
- **New numbers:** 16 colour roles, 12 text styles in 9 sizes, 29 parts and 55 colour pairs.
- **What did not change:** the listings, the facts, the approved sentences, the brand colour and the owner's three choices below.
- **What needs a decision:** 17 new headings, labels and status lines in `design/system/proposed-copy.json`, the approved colours that moved, and two approved requirements that no longer hold because the filters are gone (AC-01b and AC-01c).
- **References:** screens on Mobbin lent the structure. The Awwwards site could not be opened from the build environment, so nothing here is based on its pictures.
- **Checks:** 108 views, 800 tab stops and 67 actions, with no problems found. The checks caught all 16 mistakes planted to test them. Chromium only; no screen reader and no person has tested it.

Everything below describes revision 1.

## Objective and scope
Turn the approved design into exact values and rules, so that stage 09 can build the site without inventing any. The scope is the one `design/DESIGN.md` sets for this stage: the full brand ramp with documented roles, spacing and type scales, component contracts, and the light and dark theme pair. It also covers the parts that stage 07 described and no picture showed, such as a failed copy and a search with no results.

## Decisions made by the owner
The owner approved the stage on 2026-12-24 with the option marked **chosen** in each case.

1. **Which font for reading text?** `DESIGN.md` specifies a clean sans-serif. Every approved picture shows Times New Roman, because one line in the token file refers to itself. The fault arrived with revision 2 of the design, so the owner approved the pictures without knowing.
   - **Chosen:** the sans-serif, as written. It is easier to read at small sizes and sets the headings apart.
   - Alternative: keep the serif from the pictures. This is a one-line change, but `DESIGN.md` would then be wrong.
2. **May two status markers change shape?** The approved rule is a green dot, an amber dot and a broken circle.
   - **Chosen:** a green dot for checked, a plain ring for not yet checked, and an amber diamond for caution. The broken circle looks like a loading spinner, and it would show on all 223 listings today. The two dots look alike in greyscale.
   - Alternative: the approved shapes. The words beside them still state the meaning.
3. **Is it acceptable that few listings fit on one screen?** `DESIGN.md` asks for nine rows at 1280 × 1100 px. The approved picture showed 4. With the heading, search and filters added in stage 07, 2 fit in full.
   - **Chosen:** keep every line in the row. The nine-row target in `DESIGN.md` is therefore not met.
   - Alternative: shorten the line that repeats in every row to "Not yet checked", because the page already explains it above and below the list. This needs a change to stage 07's approved words.

## Deliverables and artifact manifest
- `design/system/DESIGN-SYSTEM.md`: the guide, with every value and what changed from the approved screens.
- `design/system/tokens.json` and `tokens.css`: 16 colour roles in two themes, 14 text styles, 10 spaces.
- `design/system/components.json` and `components.css`: 24 parts, each with its rules and a working style.
- `design/system/contrast-pairs.json`: 55 colour pairs, each measured in both themes.
- `design/system/build.mjs` and `verify.cjs`: the checks, kept in the repository so they are not lost.
- `design/system/specimen/`: seven pages built from the system, and pictures of them.
- `publishing/linkedin/stage-08.md`: this file.

`design/DESIGN.md`, `product/product.json`, `product/ux.json` and `product/experience.json` are unchanged.

The approval covers the exact contents of every file listed here except `specimen/`. Those pages show real listings, so they change when the dataset does.

## Evidence and limitations
- **Approved colours have not moved.** The build compares every approved role with `design/studies/ledger-tokens.css` in both themes and fails if one differs.
- **Contrast:** all 55 pairs pass in both themes. Stage 06 recorded 26 pairs in total. It did not include text on the hero wash, text on tinted rows, or hover colours.
- **Browser test:** 84 views, made of seven pages at five widths in two themes, plus two widths with the reader's text size doubled. It ran axe-core's WCAG 2.2 A and AA rules and its best-practice rules, and looked for sideways scrolling, text under 12 px, targets under 24 px and the wrong font. It also pressed Tab through 456 stops and looked for the focus ring at each. It found no problems in the final version.
- **Windows high contrast:** the buttons and markers were viewed in this mode, and the three markers stay distinct.
- **Pictures:** Palatino and Inter stand in for the fonts on a reader's own device, so letter shapes will differ slightly.

Only Chromium was tested. No screen reader was used. No person outside the project has seen the result. Automated checks find some accessibility faults, not all of them, so this is not a claim of conformance.

## Decision journal
- **Build the approved pages from the parts before calling the parts finished.** A list of tokens can look complete and still not make a page.
- **Keep the approved role names.** `DESIGN.md` uses them, so stage 09 can read both without a translation table.
- **Merge sizes that differ by a pixel or two.** 19 text sizes became 11.
- **Write text sizes so they follow the reader's own setting.** The studies fixed them in pixels.
- **Let the theme live in one place.** The studies held two copies of the dark theme, which could drift apart.
- **No red.** The palette has none, and adding one is not this stage's decision. An error uses words and an ink bar.
- **No Figma file.** The project has never used one, and the specimen pages do that job.

## Challenges, attempts, outcomes and unresolved risks
The font fault had been in every picture since revision 2 of the design. Contrast checks cannot see it, and the headings looked right. It showed up only when a browser was asked which font it was using.

The first specimen pages passed every automated check and still looked wrong. The headline broke into four lines, the filters wrapped around the search box, step headings lost their weight and a double line sat above the footer. They were corrected after viewing.

The browser test was tried on planted faults. The first attempt showed only two of five, because the report stopped after 60 lines and one fault filled them. The report now groups repeats, and all five show.

**Unresolved.**
- `publishing/medium/` holds one article, for stages 01 to 04. None has been written for stages 05 to 08. No rule in the repository says whether one is due.
- CR-04, the uneven column heights on the record page.
- The hero starts further in than the sections below it. This is as approved.
- 3 listings give their amount as "Up to $0". They come from Grants.gov. The site would print that as it is.
- ChatGPT, Gemini, Cursor and the Claude Desktop extension are still untested, as stage 07 records.

## Gate report
The stage's original validation scripts and gate names are not in the repository. These results come from `build.mjs`, `verify.cjs` and a self-review. They are not the original gate. `context/state.json` records them under four stand-in names: `token-integrity`, `contrast`, `component-contracts` and `specimen-browser-test`. If the original scripts are found, run them and correct the names.

- **Tokens** — pass. Every role resolves, no token refers to itself, none is unused, and no approved colour has moved.
- **Contrast** — pass, 55 of 55 pairs in both themes.
- **Contracts** — pass. Every part has a purpose, states, accessibility rules and small-screen behaviour. Every style belongs to a part. All 45 website states from stage 07 have a part or a stated reason for not needing one.
- **Specimen pages** — pass, 84 views and 456 tab stops.
- **The checks themselves** — `build.mjs` caught all 9 mistakes planted to test it, and `verify.cjs` caught all 5.

## LinkedIn draft

**For eight days, every picture of my website showed the wrong font. I approved them all.**

The written design said clean, modern text. The pictures showed Times New Roman. One line in a settings file pointed to itself, so the browser gave up and used its default.

Nobody noticed. The headings were right, the colours were right, and the colour checks all passed. They were never going to catch it, because they do not look at fonts.

It came out at the least exciting stage of the project: turning a design into a rulebook. Which green, for what. How big, how far apart. What a button does when it fails.

Writing a rule down makes you check whether it is true. More turned up the same way. A button label became unreadable in dark mode when you pointed at it. A "not checked" symbol looked exactly like a loading spinner. Two status dots were the same grey to anyone who cannot see the colours.

So I built the pages again using only the rulebook, and tested each one in a real browser at five sizes, in light and dark. Then I broke things on purpose, to see if the tests would notice. The first time, the report was too short to show everything I had broken.

A picture you have approved is not proof that it matches what you agreed.

*When did you last check that yours does?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-08-01 | fact | Computed font of the five approved studies in Chromium: Times New Roman | ai | The fallback is the browser's own; another browser may choose another serif |
| CL-08-02 | fact | `--sans: var(--sans)` entered `ledger-tokens.css` in commit `189c9fb`, 2026-12-16 | ai | "Eight days" is true only on 2026-12-24; correct it before any posting |
| CL-08-03 | fact | `#08110E` on `#123227` is 1.37:1 | ai | The study's hover style; stage 07 had already specified another colour |
| CL-08-04 | fact | `#1B5642` against `#8A5A00` is 1.44:1 | ai | A brightness ratio; the label beside each dot always stated the meaning |
| CL-08-05 | fact | `verify.cjs` and `build.mjs` results | ai | Chromium only; automated checks; self-review |
| CL-08-06 | decision | `design/system/` | ai | Approved by the owner on 2026-12-24; not yet built |

Review status: pending. No public posting has been authorized.

### Visual plan
Suggested: the same page twice, in the wrong font and the right one. Both are original work. Alt text should name the two fonts and say which one the design asked for.
