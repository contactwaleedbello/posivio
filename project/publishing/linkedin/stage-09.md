# Stage 09 — Website build

**Status: approved by the owner on 2026-12-24.** Built and tested. Not deployed.

## Objective
Build the real website from the approved design and words, without inventing either.

## Deliverables
- `website/app/`: the homepage, the install page, Browse, a page for every listing and a not-found page.
- `website/lib/` and `website/components/`: the facts, the words and the parts those pages share.
- `website/scripts/site.js`: the search, the copy buttons and the day counts.
- `website/scripts/finish.mjs`: removes the framework's scripts after the build.
- `website/check.cjs`: the browser test.
- `website/test/build.test.mjs`: builds the site from broken and unusual listings.
- `product/added-words.json`: three sentences the owner approved for this stage.

The files approved in stages 01 to 08 are unchanged.

The approval covers the exact contents of this file and `product/added-words.json`. The website's code is not fixed in the same way, because stage 10 tests it and may correct it. The version approved is the one in commit `35f3af0c886afa4752bc67d729b3d53c2b6ce6a6`.

## What was decided while building
- **The pages load nothing but themselves.** The old Browse page came to about 239 KB, over the 200 KB limit in R-09, and 179 KB of it was framework code. The framework still builds the pages, but its scripts are removed. Browse is now one file of 66 KB.
- **The visitor's own date decides what is open.** Day counts, the Closed status, the counts on Browse and the three new cards are all worked out when the page opens. A spare card takes the place of one whose deadline has passed.
- **A page cannot be built with a missing word or count.** The build stops and names it.
- **A person's check is ready to show.** If a listing gains a complete `review`, the site shows the approved words for it. None has one today.

## Added after the build
Two versions of the website were built on 2026-12-24, on two branches. The owner first approved the other one, before knowing that both existed, then chose this one. That approval is not recorded here, because it was for the other version. The owner then approved this one, with the additions below. These parts of the other version were added to this one:

- **Three sentences, approved by the owner on 2026-12-24.** "Scope not clear" replaces "Scope unknown". "Estimated total for the whole programme, not for one applicant" stands under the 3 amounts that are a whole programme's budget. "Every listing that matches “{term}” has passed its deadline." replaces "Nothing in the register matches", which was wrong for those searches.
- **Stricter checks on the listings file.** The build stops, and says why, if the file cannot be read or is empty, or if a listing has no title, an unsafe link, an id used twice, or a type or scope the site does not know.
- **The same rule as the connector** for what counts as checked by a person.
- **Cleaner text.** One title showed "&ndash;" and one description ended with "[Read More]". Neither shows now.

The sample pages in `design/system/specimen/` still say "Scope unknown".

## Gate report
The original validation scripts are not in the repository, so these are results of `website/check.cjs`, `website/test/build.test.mjs` and a self-review. `context/state.json` records them under the stand-in names `site-build`, `site-browser-test` and `listing-check`.

- **Views** — pass: 120, covering ten kinds of page at five widths, light and dark, and with text at double size.
- **Use** — pass: 85 actions and 368 tab stops, including a blocked copy, a wrong address, scripts turned off, and the same build opened up to 25 days later.
- **Broken and unusual listings** — pass: 11 tests in `website/test/build.test.mjs`. 9 mistakes were planted across both test files. The first run missed one, so its test was made stricter; all 9 are now caught.
- **Deadlines** — the check in `collector/` was run again, without saving: 89 listings match their official page and none needed a correction.
- **Match with the approved pages** — before the sentences above were added, the words were the same on all 16 views compared. 15 were identical to the pixel; on the other, one link sat one pixel higher.
- **The test itself** — it caught 10 of 11 planted mistakes. It missed faint text over the gradient, which axe cannot measure. The same fault on a plain ground is caught, and `project/design/system/build.mjs` measures every approved colour against both ends of the gradient.

**Requirements with an exception**

| Requirement | What the site does | Why |
|---|---|---|
| AC-01b, AC-01c | No filters and no Clear filters | Owner's decision, approved with stage 08 |
| AC-05b | Browse no longer gives the number added by hand. It gives the number that match an official page, and each other listing says it is not checked | Follows from the owner's request to replace that line |
| AC-08c | The line between listings is below 3:1 | Approved with stage 08; space separates the listings |
| AC-10a | The register is at `/browse/`, not `/` | `DESIGN.md` revision 3 and `ux.json` |
| AC-14a | No listing says that a person checked it | None has been |
| AC-18a | 80 listings link to a public listing, labelled as one | Owner's decision 2 in stage 07 |

## Known gaps
- **The install steps for ChatGPT, Gemini, Cursor and the Claude Desktop extension are untested.** Stage 07 requires a test before launch.
- **The live connector is older than this site** and has not received the corrected deadlines.
- **Old links to the homepage as a register** now open the new homepage. Links to listings and to the install page still work.
- **Chromium only.** No screen reader, no other browser and no real visitor has tested it.

## LinkedIn draft

**My new website was about to send every visitor 179 KB of code that did nothing for them.**

It was the framework: the part that helps me build pages. The visitor would have paid for it too, before reading one deadline.

We had set a limit early on: the search page must stay under 200 KB. Nobody had measured it. When we did, the old page came to 239.

So the framework still builds the pages, then gets out of the way. The search page is now one file of 66 KB, with all 223 listings in it. It works with scripts turned off.

The second lesson was about time. A page built today says "14 days left". Open it in a week and it is wrong, unless it counts again. So we tested the site as if it were 25 days later, and checked that a closed grant says it is closed.

A limit you never measure is only a wish.

*What limit have you set and not checked?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-09-01 | fact | Built output of the previous site: 54 KB page and 184 KB of assets, 179 KB of it on every page | ai | Compressed with gzip; a host may compress differently |
| CL-09-02 | fact | `website/check.cjs`: one request, 66 KB | ai | Measured on 2026-12-24 with 223 listings |
| CL-09-03 | fact | `HANDOFF.md`: the website is not deployed | ai | The draft says "was about to" for this reason; keep it |

Review status: pending. No public posting has been authorized.
