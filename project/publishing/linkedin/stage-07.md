# Stage 07 — Interaction and copy / revision 2

**Status: approved by the owner on 2026-12-24**, with the four choices below. Nothing has been built yet.

## Objective and scope
Decide what every part of the site does and what every word on it says, so that stage 09 can build without inventing either. This covers all four pages, every state a visitor can meet, and the replies the connector sends to an assistant. It does not change the approved visual direction, and it contains no production code.

## Decisions made by the owner
The owner approved the stage on 2026-12-24 with the option marked **chosen** in each case.

1. **Can the site say a person checked a listing?** The approved screens say 47 entries were verified against the funder's own page. The dataset has no field that records a check, the README calls the bundled seed data illustrative, and every listing looked at on the live connector reads "Unverified", hand-added ones included.
   - **Chosen:** every listing reads "not yet checked" until a check date is recorded for it. Hand-added listings say so. The "Details checked on…" wording is written and ready.
   - Alternative: if the 47 were checked, supply the dates and they can be recorded.
2. **What should the link say on 80 listings that do not link to the funder?** Their link goes to one of six public listing sites. The approved rule is that no collection source appears in a link (AC-18a), and the approved button says "Open official listing".
   - **Chosen:** keep the link, label it "Open public listing", and tell the visitor it is not the funder's page. This is an exception to AC-18a, which the owner accepted. `product/product.json` still holds the original rule, because its approval is tied to its exact contents.
   - Alternative: remove the link until the funder's own link is found. This keeps the rule but leaves the visitor with nowhere to go.
3. **Can the homepage name ChatGPT and Gemini?** Posivio has not been tested in either. Both limit who can add a custom connector, and their help pages could not be opened during this stage.
   - **Chosen:** keep the approved line, "A free connector for Claude, ChatGPT & Gemini", and add a line saying that some assistants limit connectors by plan, country or age.
   - Still to do before launch: test each one, and drop any name that does not work.
4. **Can the register page gain three elements?** They are a heading with a scope line, a search field, and a Show more listings button. The approved picture has none of them.
   - **Chosen:** all three. The requirements ask for the first two (AC-05a, AC-01a), and 223 listings need the third.

## Deliverables and artifact manifest
- `product/experience.json`, revision 2: 9 interactions, 51 states, 90 transitions and 191 copy strings. 183 strings are marked reviewed. 8 stay marked draft: their wording is approved, but they rest on installs that have not been tested.
- `publishing/linkedin/stage-07.md`: this file.

Bound to `design/DESIGN.md` revision 3, whose digest was recomputed and matches.

## Evidence and limitations
Claims in the copy were compared with the dataset and the code on 2026-12-24.

| Claim in the approved screens | What the check found | What the draft says |
|---|---|---|
| "with the funder's own page attached" | 80 of 223 listings link to a listing site | "Every listing comes with a link so you can check it yourself" |
| "104 countries and regions" | 104 is the number of listings limited to one country; they and four others name 9 countries | A count of named countries, worked out at build time |
| "Live deadlines" | Nothing refreshes the dataset automatically; it is dated 2026-12-16 | "Deadlines as recorded on" the dataset's date |
| "six read-only tools" (install page) | The hosted connector has 3 tools; the desktop extension has 6, and some of those can save | The right number for each |
| "does not see … your chats" | The search words an assistant sends do come from the chat | "It receives only the search your assistant sends" |
| Example: education grants in Kenya | 2 listings, neither with a deadline | An example that returned 14 |
| Example: climate fellowships for African women under 35 | 1 listing, with no deadline | The same new example |
| "The funder has not published an amount" | The dataset can show only that the listing has none | "No amount published in this listing" |

The Claude steps match Claude's own help pages, and the Claude Code command matches its documentation; both were read on 2026-12-24. The ChatGPT, Gemini and Cursor steps rest on search summaries and stay marked draft.

The new copy was placed on the approved studies and viewed at 1280 px and 390 px. These were pictures for checking fit, not working pages.

No user has read this copy. No screen reader has been used.

## Decision journal
- **Keep the approved structure and change only what was untrue or missing.** Where an approved sentence held up, it was kept word for word.
- **A closed listing is decided by its date, not by its stored status.** On 2026-12-24, 12 listings had passed their deadline and 8 of those were still marked active.
- **Day counts are worked out in the visitor's browser.** The site is built once and served for days, so a count fixed at build time would be wrong by the next morning.
- **Clear filters shows the whole register, closed listings included.** AC-01c asks for the full 223. Closed listings sort last, so they never come first.
- **An undated listing is "Not confirmed", not "Open".** 73 listings have no date.
- **The fallback line is always visible.** AC-17d asks the page to say when installing is not possible, but a page cannot detect what a visitor's assistant supports. The line is there for everyone and stays quiet.
- **"Source" in the menu became "Source code".** On a listing page, "Source" reads as where the listing came from, which R-18 keeps off the site.
- **K-09 and K-10 are retired and their numbers are not reused.** One was a loading message that could never appear. The other duplicated K-14.

## Challenges, attempts, outcomes and unresolved risks
Revision 1 looked nearly complete, but it was not. It had 20 strings and said stage 09 must key the rest. Many real strings sat inside notes, such as "Copy failed" and the whole wording for an unchecked listing. Nothing covered keyboard use, small screens, dark theme or passed deadlines. Several states also had no way back.

Placing the copy on the screens found two problems that reading had missed. The install page numbered the assistants 1 to 8, as if a visitor needed all of them. The approved homepage picture shows a second filled button, although the approved design allows one.

The first set of preview pictures was wrong because the shared stylesheet had not loaded. Those pictures and their measurements were discarded and made again.

**CR-02 (tone).** The design file leaves this with stage 07. The register now opens with a plain sentence about what the data is, and every gap says what to do next. No user has judged the tone.

**C-03 and C-04 (from stage 03).** The site leads with scale, in the headline, and shows no seal of authority until checks exist. Warmth against analysis stays open for stage 10.

**Unresolved.**
- Posivio has not been tested in ChatGPT, Gemini, Cursor or the Claude Desktop extension. 8 strings depend on those tests.
- CR-04, the uneven column heights on the record page, is a layout matter and stays open.
- The approved install study scrolls sideways at 390 px.
- 34 listings from one feed of US state and federal grants are labelled Global, because the collector uses that when it finds no country. A correct label on wrong data still misleads.
- The live connector and the repository's code differ, so the replies described in I-09 match neither yet.
- AC-10a in `product/product.json` still gives the register's address as `/`.

## Gate report
The stage's original validation scripts and gate names are not in the repository. The results below come from a replacement check written for this stage, plus a self-review. They are not the original gate. `context/state.json` records them under three stand-in names: `interaction-states`, `copy-inventory` and `coverage`. If the original scripts are found, run them and correct the names.

- **Every string is keyed and used** — pass. All 191 strings are used, every reference points to a real string, and every variable is defined.
- **Every state can be reached and left** — pass, for all 51 states.
- **Coverage** — pass. All 17 requirements in scope, all 7 flows and all 4 routes are covered. R-16 is excluded by the approved requirements.
- **No typed counts, no collection source named** — pass.
- **The check itself** — it caught all 8 mistakes planted to test it. Run on revision 1, it reported 32 problems.
- **Acceptance criteria not met** — AC-14a, because no listing can yet state that it was checked, and AC-18a, for 80 links. The owner approved the stage with both known.

## LinkedIn draft

**My website was about to say that 47 listings had been checked by a person. I could not find the record that proved it.**

Posivio helps people find grants and fellowships from inside their AI assistant. I had reached the stage where every word on the site gets written down: buttons, empty results, error messages, the lot.

It sounds like the easy part. The design was approved and the sentences were already on the screens.

So each sentence was compared with the data behind it, and several did not survive.

"Checked by a person" had no date and no record. "104 countries" was really 104 listings, covering 9 countries. "Live deadlines" were eight days old. And the example question on the install page, which a new visitor might well try first, matched a single listing.

None of these was meant to mislead. They just sounded right.

The new version is less impressive and more useful. Every listing now says "not yet checked" until somebody checks it. A missing deadline says it is missing, and says what to do next. The example question is one that works.

If your product asks people to trust it, read your own homepage with the database open.

*Which line on your site would you struggle to prove?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-07-01 | fact | `data/opportunities.json`: no field records a check | ai | Shows that no record exists, not that no check was ever made; the owner may know of checks |
| CL-07-02 | fact | `data/opportunities.json`: 104 listings with scope country; 9 distinct countries named | ai | England, Wales and UK counted as United Kingdom |
| CL-07-03 | fact | `data/opportunities.json`: `updated_at` 2026-12-16, read on 2026-12-24 | ai | "Eight days old" is true only on that date; correct it before any posting |
| CL-07-04 | fact | The repository's own search code run on both example questions | ai | The question was turned into search terms by hand; an assistant may choose others |
| CL-07-05 | decision | `product/experience.json` revision 2 | ai | Approved by the owner on 2026-12-24; not yet built |

Review status: pending. No public posting has been authorized.

### Visual plan
Suggested: one register row before and after, with "Details checked" beside "Not yet checked". Both are original work. Alt text should state the two labels in full. Do not show a listing site's name or logo.
