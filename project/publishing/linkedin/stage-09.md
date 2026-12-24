# Stage 09 — Build the site / revision 1

**Status: approved by the owner on 2026-12-24**, with the three choices below. The site is built and tested. It is not on the internet yet.

## Objective and scope
Build the real pages from the approved design, words and rules, without inventing any. The scope is every website behaviour in `product/experience.json` (I-01 to I-08): the homepage, the install page, the register, one page for each listing, and the not-found page. What the connector says inside an assistant (I-09) is not part of this build; see Unresolved.

## Decisions made by the owner
Three pieces of wording were not covered by the list approved in stage 07, or did not fit what the data now holds. The owner approved the stage on 2026-12-24 with the option marked **chosen** in each case.

1. **What do we call a listing when we do not know who can apply?** The data gained this value after stage 07. 23 listings have it.
   - **Chosen:** "Scope not clear", in the list and as a filter.
   - Alternative: "Scope unknown", the label on the old website.
2. **What goes under an amount that is a whole programme's budget?** 2 listings show figures such as "~$1,172,700,000 (estimated)". The earlier line, "Amount as published in the listing", could be read as what one applicant would get.
   - **Chosen:** "Estimated total for the whole programme, not for one applicant".
   - Alternative: keep the earlier line.
3. **What do we say when every match has passed its deadline?** A search for "Chevening Scholarship" said "Nothing in the register matches", then "Matching listings with passed deadlines: 1". The first line was wrong.
   - **Chosen:** "Every listing that matches “{term}” has passed its deadline." It shows only when that is true of the whole register, not only of the type or scope chosen.
   - Alternative: keep the earlier words.

The three sentences are in `product/added-words.json`, beside the list approved in stage 07. That list, `product/experience.json`, is unchanged.

## Deliverables and artifact manifest
- `product/added-words.json`: the three sentences chosen above.
- `website/pages/`: the five kinds of page, and the frame around them.
- `website/components/parts.js`: the parts of the design system, with the class names of its sample pages.
- `website/client/`: four small scripts for copying, searching from the homepage, the register and the dates.
- `website/lib/`: reads the listings and the approved words, and decides what may be shown.
- `website/site.css`: three layout rules the system does not have. None sets a colour or a font.
- `website/test/verify.mjs`: the tests. `website/scripts/`: a preview server and the last step of the build.
- `README.md` and `HANDOFF.md`: the parts that describe the website.
- `design/system/specimen/browse.html` and `browse.png`: refreshed, because a sample listing no longer says "Up to $0".
- `publishing/linkedin/stage-09.md`: this file.

The old website's pages, styles and parts are removed.

The approval covers the exact contents of this file and `product/added-words.json`. The website's code is not fixed in the same way, because stage 10 tests it and may correct it. The version approved is the one in commit `6c9c4c3303ef8c432f4d1ade7b90480ecc7f033c`.

## Evidence and limitations
- **Pages:** 228 files. One for each of the 223 listings, the homepage, install, browse, and the not-found page twice.
- **Weight:** the browse page is 59 KB compressed, in one request. The old one was about 230 KB in ten. The limit is 200 KB.
- **Behaviour:** 20 tests, among them copying that works and fails, every filter, search, clearing, no results, the Back button, day counts around a deadline, and scripts switched off.
- **Damaged data:** the build stops with a stated reason in six cases, such as an unreadable file or a link that is not a web address. A copy with nine unusual listings built and showed each as specified.
- **Looks:** 132 views, made of eleven pages at five widths in two themes, plus two widths with double-size text. They were checked with axe-core's WCAG 2.2 A and AA rules, and for sideways scrolling, small text, small targets, movement and light areas in the dark theme. 732 tab stops all showed the focus ring.
- **Counts:** none is typed. The number of tools is counted from the server's code.
- **Collection sites:** no page names one. The 80 links the owner accepted in stage 07 are the only exception.

Only Chromium was tested. No screen reader was used, and no person outside the project has seen the site. Automated checks find some accessibility faults, not all of them. Weight was measured on the built files, not over a real connection.

## Decision journal
- **Keep Next.js for building, and send none of it to the browser.** The project already uses it, but its own code alone was about 177 KB. `DESIGN.md` allows only a small filter script. This uses a Next.js setting whose name marks it as unstable, so the build stops if that code ever comes back.
- **Put styles and scripts inside each page.** Nothing else has to load before a visitor can read. Each page repeats them, which costs a few KB.
- **Put all 223 listings in the page and let the script choose which to show.** With scripts off, everything is still there.
- **Match the start of words.** "art" no longer finds "participation". A search for "United Kingdom" also finds listings marked England, Wales or UK.
- **Stop the build when a listing is unsafe to publish.** Anyone can propose a listing, so a link that runs code must never reach a page.
- **Show the time left only from the visitor's own clock.** A site built last week cannot show last week's count.

## Challenges, attempts, outcomes and unresolved risks
The first browse page said "Showing 1–30 of 211" above an empty space. The script had moved the table into a hidden part of the page. The count was right, so a test of the count alone would have passed.

The approved rule says the copy button must not move. "✓ Copied to clipboard" made it 16 px wider. The label now uses the button's inner space.

The tests were then tried on 13 mistakes planted on purpose. They caught all 13. A 14th, planted after the third sentence was added, was caught too.

**Unresolved.**
- **The connector's replies (I-09) still differ from the approved words.** Changing them means changing the live server, which should not be redeployed until its data file is compared with the repository's.
- **One more search message can be wrong.** Search for "climate" and choose the type Event, and the page says "Nothing in the register matches “climate”". Climate listings exist, but none is an event. "Nothing matches these filters" is already approved and would be true. The rule from stage 07 asks for the first sentence, so changing it is the owner's decision.
- **No listing has a recorded check**, so none is shown as checked (AC-14a). The page for one is built and tested with made-up data.
- AC-10a in `product.json` still puts the register at `/`. The build follows `ux.json`, which puts it at `/browse/`.
- The install steps for ChatGPT, Gemini, Cursor and the Claude Desktop extension are still untested.
- A few collected listings have badly split eligibility text. In 4, a sentence breaks after "U.S.". This comes from the collector, not the site.
- No browser-tab icon has been approved, so the site has none.
- CR-04, the uneven column heights on the record page.

## Gate report
The stage's original validation scripts and gate names are not in the repository. These results come from `website/test/verify.mjs` and a self-review. They are not the original gate. The stand-in names are `site-files`, `site-build`, `site-behaviour` and `site-browser-test`.

- **Files** — pass, 6 tests. Page count, headings, titles, links, approved words, collection names.
- **Build** — pass, 7 tests on changed copies of the data.
- **Behaviour** — pass, 20 tests.
- **Browser views** — pass, 132 views and 732 tab stops.
- **The tests themselves** — caught 14 of 14 planted mistakes.

## LinkedIn draft

**My new page said it was showing 30 listings. It was showing none.**

The count was right. The filters were in place. Below them, where the table should have been, there was nothing.

A test that read the count would have passed. I only knew because I looked.

This was the stage where the website stopped being a plan. The words were approved, the design was approved, and all that was left was to put them together. That is where a small script moved the whole table into a part of the page nobody can see.

So the tests changed. They now check that the table is there, not only that the number above it is right. Then I broke the site 13 times on purpose, to see if they would notice. They did, all 13.

Some of what I am happiest with is what is missing. The old page made a phone download about 230 KB before you could search. The new one needs 59. There is no tracking and no account, and with scripts switched off all 223 listings are still there to read.

One mistake was in the words, not the code. Search for a scholarship whose deadline had passed, and the page said nothing matched. It did match. It was just too late. I had approved that sentence, and the problem only showed once it was on a real page. It now says the deadline has passed.

A number on a screen tells you what the code believes. Look at what is under it.

*What did you approve that only looked wrong once it was built?*

---
### Private claim map (not for publication)
| Claim ID | Type | Source | Contributor | Qualification |
|---|---|---|---|---|
| CL-09-01 | fact | First picture of `/browse/`, 2026-12-24: "Showing 1–30 of 211" and no table | ai | Seen in a picture during the build; never published |
| CL-09-02 | fact | `website/test/verify.mjs` run on 13 altered copies | ai | The mistakes were chosen by the same author as the tests; a 14th came later |
| CL-09-03 | fact | Compressed size of the built files: 52 KB page, 177 KB scripts, 2 KB styles before; 59 KB after | ai | Measured on files, not over a real connection |
| CL-09-04 | fact | A search for "Chevening Scholarship" before and after the third sentence was added | ai | Found in a picture during the build; the site was never public with the old words |
| CL-09-05 | fact | All 223 listings with scripts off | ai | Tested in Chromium |

Review status: pending. No public posting has been authorized.

### Visual plan
Suggested: the count above the empty space, beside the finished register. Both are original work. Alt text should say that the number is the same in both.
