# Stage 10 — Final check

**Status: approved by the owner on 2026-12-25.** Checked on 2026-12-24 and 2026-12-25. Not deployed.

## Objective
Test the finished website and the connector against every written requirement, in a real browser and on the real server, before anyone is sent to them.

## What was tested
- **The launch version.** Branch `claude/clever-knuth-gb9wgx` combined with pull request 10, which puts the website on the same server as the connector. It was built and run here, not online.
- **The live connector**, `https://posivio.fly.dev/mcp`, as it was on 2026-12-24. Reading only: every listing once, some wrong requests, and one burst of 20 searches.

The approval covers the exact contents of this file. The code is not fixed in the same way: the version approved is the one in commit `7027cbe60d867bf0b31ef24869cfa0c7e0b113e8`. The approval does not merge, deploy or publish anything.

The project's records describe no stage after this one, so none was started. What is left is in `docs/launch-checklist.md`.

## Decision the owner made
**On phones, the "Copy link" button now comes before the introduction.** AC-17a and AC-17b say a visitor must see it without scrolling. It ended 661 pixels down, and an iPhone SE shows 553, a common Android phone 560 to 640. The owner chose on 2026-12-25 to move it up.

- The button now ends at 487 on phones 360 pixels wide or more.
- The words, the colours, the Install page and screens wider than 720 pixels did not change. The approved design files did not change either: the rule is in `website/app/layout.js`.
- Phones 320 pixels wide still need a small scroll. The button ends at 573 there, and those screens show 480 to 568. A phone held sideways can miss it by a few pixels.

## Faults found and corrected
| Where | What was wrong | Now |
|---|---|---|
| Connector search | It counted only what it showed. "Climate" with a limit of 2 said "Found 2"; 15 matched | "Showing 2 of 15 matching listings." |
| Connector search | "Chevening" said nothing matched | It says that every match has passed its deadline |
| Connector search | A word could match the middle of another, so "art" found 92 listings | A word matches the start of a word, as on the website |
| Connector search | A date it could not read was accepted without a word | It is refused, with an example |
| Connector replies | A closed listing did not say so | It says "Closed — this deadline has passed" |
| Connector replies | An unchecked listing said only "Unverified" | It gives the same sentence as the website |
| Connector tips | A wrong id got another listing's tips, or general ones | It names the id and says how to find the right one |
| Listings | "U.S." was read as the end of a sentence, so 5 listings had their eligibility cut in two | Repaired from Grants.gov, and the collector no longer does it |
| Server package `zod` | A known security problem (high): large requests could use up its memory | Updated to 4.6.7. No known problems remain in any of the three parts |

The connector's sentences are the ones approved in stage 07 (I-09) and stages 08 and 09. The live connector still has these faults until the next deploy.

## Result against the requirements
`product.json` has 62 criteria. 49 pass. These 13 do not pass in full:

| Criterion | Result | Why |
|---|---|---|
| AC-17a, AC-17b | Pass on a laptop and on phones 360 pixels wide or more. Phones 320 wide need a small scroll | The decision above |
| AC-01b, AC-01c | No filters | Owner's decision, approved with stage 08 |
| AC-05a, AC-05b | Browse gives the number that match an official page, not the number added by hand | Approved with stage 08 |
| AC-08c | The line between listings is below 3:1 | Approved with stage 08 |
| AC-10a | The register is at `/browse/`, not `/` | `DESIGN.md` and `ux.json` |
| AC-14a, AC-14b | No listing says that a person checked it, so there is none to compare | No person has checked one |
| AC-18a | 80 listings link to a public listing, labelled as one | Owner's decision in stage 07 |
| AC-04c, AC-18b | The same 80 listings have no link to the funder's own page | Same cause. The stage 09 record did not name these two |

How the 49 were tested:

| Criteria | Tested by |
|---|---|
| AC-01a, 01d, 04a, 04e, 06a, 06c, 06e, 15a, 15b, 17d | `check.cjs`: a visitor who searches, opens, copies and goes back, at two sizes and on later days |
| AC-02a to 02d, 03a, 04b, 13a to 13d, 18c | A script that read all 223 listings on the site and through the connector |
| AC-02e, 03b, 03c, 03e, 04d, 05d, 11a to 11c | `build.test.mjs`: builds from broken and unusual listings. No real listing has a rolling date today |
| AC-05c, 07b, 07c, 08a, 08b, 09a, 09b, 10c, 12a | `check.cjs`: every page, five widths, both themes, with axe |
| AC-03d, 06b, 06d, 07a, 07d, 08d, 08e, 10b, 12b, 17c | A script in the browser, and pictures looked at by eye |

## Evidence
- **Website:** `website/check.cjs` on the running server: 120 views, 368 tab stops and 103 actions, no problems. It now also tests the first screen of the homepage at six sizes. Two mistakes were planted in that layout, and it caught both. `website/test/build.test.mjs`: 11 tests pass.
- **Every listing, three ways:** for all 223, the list, the listing's own page and the connector give the same amount, deadline and check sentence.
- **Dark theme:** no light surface on eight kinds of page, apart from the one filled button. Also looked at by eye.
- **Connector:** `server/http-test.mjs`: 22 tests pass, 24 with pull request 10. Six mistakes were planted, and the tests caught all six.
- **Live connector:** healthy. It refuses a missing or wrong sign-in, offers three tools that only read, and answered 20 searches at once in about half a second.
- **Live listings:** the same 223 as here. The differences are corrections made here: 15 deadlines, 4 amounts, 3 closed listings and 89 checks against official pages. Fields that the connector does not show, such as tags, could not be compared.

## Two points left open in stage 03
- **C-03, size or authority as the first signal.** The headline leads with the number of listings, and Browse says how many match an official page. Nothing claims an authority the site does not have.
- **C-04, warm or analytical.** Revision 2 of the design is warm in its headers and plain in its list.

The owner closed both by approving this stage on 2026-12-25. `research/synthesis.md` still calls them unresolved, because it is part of what was approved in stage 03.

## Known gaps
- **The install steps for ChatGPT, Gemini, Cursor and the Claude Desktop extension are untested on a real account.** The steps to do it are in `docs/launch-checklist.md`.
- **The published extension (v0.1.1) has the old listings.** A new one was built here and starts, but it is not published.
- **Chromium only.** No screen reader, no other browser and no real visitor has tested the site.
- **A long search in the connector is broad.** It counts every listing that matches at least one word, best matches first, so the total can be large.
- **AC-13a covers the check and missing values only.** The connector does not repeat the website's caption under a whole-programme amount; the amount itself says "in total (estimated)".

## Gate report
The original validation scripts are not in the repository. These are results of the tests above and a self-review.

The four gate names in `state.json` are stand-ins: `requirements-check`, `site-browser-test`, `connector-test` and `live-data-comparison`. `requirements-check` is marked as passed because the owner accepted the 13 exceptions above. It does not mean that all 62 criteria pass.

`state.json` stays at stage 10 with the status `in_progress`. The records do not say what a finished project should show there, so nothing was made up.

## LinkedIn draft

**My AI connector said it had found 2 climate listings. It had 15.**

I had asked it to show two. It showed two, and then said that two was all it had found. No test failed. An assistant could easily have passed that on: "I found two."

I only saw it when I stopped testing the code and read the replies as a stranger would.

There were more. Ask about a scholarship that closed last month, and it said nothing matched. Ask for tips with the wrong name, and it gave tips for a different fellowship.

On a website, you can see when something looks odd. Inside an assistant, you only get the answer. So the words have to be right, because nobody will see the page behind them.

*When did you last read what your product says, instead of checking that it runs?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-10-01 | fact | Live connector on 2026-12-24: "climate" with a limit of 2 replied "Found 2"; 15 open listings match | ai | The limit was set in the test; the default is 10 |
| CL-10-02 | fact | Live connector: "chevening" said nothing matched, and tips for "fellowship" gave those of the Rotary Peace Fellowship | ai | Chevening closed on 4 November 2026, so "last month" is right only until the end of December |
| CL-10-03 | judgement | The replies were read during the final check | ai | The draft says "I"; the owner should agree that it is a fair account |

Review status: pending. No public posting has been authorized.
