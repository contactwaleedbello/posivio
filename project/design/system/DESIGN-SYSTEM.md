# Posivio design system

**Status: revision 2, proposed on 2026-12-24 and waiting for the owner's approval.** Revision 1 was approved the same day (commit `6b5be73`). An earlier draft of revision 2 (commit `98e6fef`) was shown to the owner, who asked for a larger change instead. This version replaces that draft.

The owner then liked it and asked for one change: Browse has no filters and shows only the search and the new opportunities until someone searches.

The owner asked for modern pages, a better order of what is seen first, cards, and a normal-looking colour treatment that may use gradients. The listings, facts and approved sentences stay the same. "What changed in revision 2" lists what moved and which earlier files it overrides.

Stage 08. It turns the approved design (`../DESIGN.md`, revision 3) into exact values and rules, so stage 09 can build the site without inventing any. It is not the website, and no website code has changed.

## What is here

| File | What it holds |
|---|---|
| `tokens.json` | Every colour, text size, space, corner and line. The source for everything else. |
| `tokens.css` | The same values for a browser. Generated; never edit it by hand. |
| `components.json` | The rules for each of the 29 parts: purpose, states, keyboard and screen-reader behaviour, small screens, and what it must never do. |
| `components.css` | A working style for each part. |
| `proposed-copy.json` | 17 headings, labels and status lines that this revision needs. **They are not approved yet.** |
| `contrast-pairs.json` | Every pair of colours the parts use, with the minimum each must reach. |
| `build.mjs` | Generates `tokens.css` and the tables below, and stops if a rule is broken. |
| `verify.cjs` | Opens the specimen pages in a real browser, tests them, then uses them as a visitor would. |
| `specimen/` | The four pages, two harder records and a parts sheet, built only from these parts with real listings. `pages.js` makes them work. |

## How to use it in stage 09

1. Load `tokens.css`, then `components.css`. Keep the class names.
2. Take markup from the specimen pages. They carry the roles and labels that the contracts ask for.
3. Take words from `../../product/experience.json`, and from `proposed-copy.json` once the owner approves it. Never type a sentence or a count.
4. `specimen/pages.js` shows what each control must do. It is a study, not production code.
5. If a page needs something that is not here, add it here first, then use it. The approval covers the exact contents of these files, so ask the owner to approve the change.
6. After any change, run `node build.mjs`, `node specimen/build.mjs` and `node verify.cjs`.

`node specimen/build.mjs <folder>` writes a clickable copy with a page for every listing.

## What each page shows, and when

**Browse** has two views. The address decides which, so a search can be shared and the Back button works.

| When | What shows |
|---|---|
| On arrival | The search bar, then three new opportunities with a link to every open listing. Nothing else. |
| After a search, or the link to every listing | The heading shrinks and the new opportunities give way to the results: the count, how many passed deadlines are left out with a button to show them, and the list, 30 at a time. |
| Search pressed with nothing typed | One line of help. From results, it returns to the new opportunities. |
| Nothing matches | A block that names the search and offers the six themes and every listing. If passed deadlines hide a match, it says how many and offers to show them. |
| Without scripts | A line that says search needs JavaScript, and every listing. |

**Which listings are new.** Only listings that match an official government page and state an amount. The one that opened last comes first, by the official opening date, and no funder appears twice.

**What the line under the search says.** It counts the open listings whose deadline and amount matched the official government page, with the date. `npm run check` in `collector/` does the comparison, corrects our facts where they differ, and records the date as `official_check`. The line never counts a listing that was not compared. Each other listing says "Not yet checked" on its own row, card and record.

**How search works.** There are no filters, so the search box does all the work.

- It looks in the title, organisation, description, type, scope, country, region, category, themes and eligibility.
- Each word typed must begin a word in the listing. "ngo" finds "NGOs" but not "ongoing".
- A plural also finds the single word: "grants" finds "grant".
- Listings whose type or title matches come first, then the site's Recommended order. Passed deadlines come last.

**Record.** The deadline, the amount, the status and the one button sit in a panel that stays in view. On a phone the panel comes straight after the description. Three more listings of the same type close the page.

**Homepage.** The promise and the link to copy, beside an example that uses real listings. Then the steps, the assistants, what you get, the limits, and the search.

**Install.** The link on the left. On the right, one row for each assistant; opening one closes the others. A link from the homepage opens the right one.

## Principles

- **The first thing on a page is the thing the visitor came to do.** On Browse that is the search.
- **Show a few, then offer all.** The new opportunities never hide how many more there are.
- **One filled button to a page.**
- **White ground and one soft gradient at the top.** Colour marks a place on the page. It never decorates a listing.
- **Amber means a fact is unverified.** It is never an error, a sale or a rush.
- **A gap is content.** It says what is missing and what to do. No cell is blank.
- **Cards to glance, a table to compare.** A full list is always a table.
- **No shadows, pill badges, hover lift or animation.** The owner rejected those in stage 06.
- **Colour is never the only sign.** Links are underlined or are the title of a card, states are words, and markers differ in shape.

## Colour

Each role points to a named foundation colour in `tokens.json`. The brand colour, `#102C23`, has not moved. Nine approved light values and ten dark ones have, because the owner asked for a normal-looking colour treatment: the cream paper became white, and the khaki lines and olive text became greys with a trace of green. `tokens.json` lists them under `moved`. The build fails if any other approved colour moves.

<!-- roles:start -->
| Role | Light | Dark | Use |
|---|---|---|---|
| `bg` | #FFFFFF | #0F1412 | Page ground. |
| `bg-2` | #F5F7F6 | #161D1A | Quiet panels, assistant tiles, tags on cards, code blocks, and hovered rows and buttons. |
| `surface` | #FFFFFF | #1A2320 | Fields and cards. |
| `wash-1` | #D3F0E3 | #143A2D | Left end of the soft gradient at the top of every page and behind the homepage search. Never used for anything else. |
| `wash-2` | #DBE9FA | #162C40 | Right end of the same gradient. Never used for anything else. |
| `ink` | #102C23 | #EDF2EF | Primary text, and the ground of the filled button. |
| `ink-hover` | #0B1F19 | #C6D0CB | Ground of the filled button on hover. |
| `on-brand` | #FFFFFF | #0A0F0D | Text on the filled button. |
| `ink-2` | #3A4641 | #C6D0CB | Paragraphs and descriptions. |
| `muted` | #56635D | #A6B3AD | Labels, captions and quiet facts. |
| `accent` | #17664A | #7FD6A5 | Links, step numbers, the checked marker and the focus ring. |
| `accent-soft` | #EEF7F3 | #173529 | Ground of the example question on the homepage and the install page. |
| `warn` | #8A5A00 | #E0B25A | Unverified or uncertain facts only. Never an error or a sale-style prompt. |
| `warn-soft` | #FFF5DF | #2A2110 | Ground of the not-yet-checked block. |
| `rule` | #7C8983 | #6F7F78 | Outlines of fields, buttons and theme links. |
| `rule-soft` | #E1E7E4 | #2B3732 | Decoration only: card edges and lines between listings, where space already separates them. Below 3:1, so never on a control and never as the only sign of anything. |
<!-- roles:end -->

**Gradients.** There are two. The page top fades from soft green and soft blue into the page ground within 680 px. The homepage search uses the same two colours. Text on each is measured against both ends.

**`rule-soft` is for decoration only.** It is far below the 3:1 that a meaningful line needs. It may edge a card or part two listings, because space and a bold title already separate them. The build fails if it is used on a button, field, search bar, theme link, tag, check block or marker.

## Text

One sans-serif does everything. There are 9 sizes in 12 styles, and they follow the reader's own browser setting.

<!-- type:start -->
| Style | Wide | Small screens | Font | Use |
|---|---|---|---|---|
| `display` | 50 px | 36 px | sans, 600 | The homepage headline only. |
| `title` | 44 px | 32 px | sans, 600 | The h1 of every other page. |
| `heading` | 26 px | 23 px | sans, 600 | Section headings, step numerals and the date in the record panel. The wordmark uses it at 700. |
| `subheading` | 17 px | 17 px | sans, 600 | Listing titles, assistant names and the no-results message. |
| `lede` | 18 px | 17 px | sans, 400 | The opening paragraph of a page or record, and the text in the search bar. |
| `body` | 16 px | 16 px | sans, 400 | Paragraphs, lists and fields. |
| `action` | 15 px | 15 px | sans, 600 | Buttons. Action links use it at 500. |
| `small` | 14 px | 15 px | sans, 400 | Any full sentence set small: hints, status lines, notes and the footer. |
| `meta` | 14 px | 14 px | sans, 400 | Short facts and names: type, scope and organisation, day count, result count, field labels, tags and column heads. The smallest text. |
| `label` | 16 px | 16 px | sans, 600 | Small headings: step names and the parts of a record. |
| `mono` | 15 px | 15 px | mono, 400 | The connector link. |
| `mono-small` | 14 px | 14 px | mono, 400 | Commands and settings to copy. |
<!-- type:end -->

**Fonts.** Nothing is downloaded, so letter shapes depend on the device. Text uses Inter if the reader has it, then the device's own sans-serif.

## Space, size, corner and line

- **Space** moves in steps of 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 56, 72.
- **Page** is at most 1180 px wide, with side margins of 32 px, or 16 px at 720 px and below. The search bar is at most 800 px.
- **Corners** are 8 px on tags and theme links, 12 px on buttons and fields, and 16 px on cards, panels and the search bar.
- **Targets** are at least 24 px high. Buttons and fields are 44 px or more.
- **Lines** are 1 px. The only thicker ones are the ring of a status marker, a hovered underline and the current page in the masthead (2 px), and the focus ring and the bar of a message (3 px).
- **Breakpoints** are 900 px and 720 px.

## Parts

<!-- components:start -->
| Part | Name | What it is for | What it must never do |
|---|---|---|---|
| C-01 | Page frame | Holds every page to one width and one set of margins, and gives keyboard visitors a way past the masthead. | Never scroll sideways at any width from 320 px. |
| C-02 | Text styles | The only text styles on the site. A new page picks from these. | Never set text below 14 px. Never set words in capitals. Never hyphenate a headline. |
| C-03 | Link | Moves the visitor to another place, on or off the site. | Never leave a link in the browser's own blue. Never use a link to change something on the page; use a button. |
| C-04 | Button | Does something on this page, or is the one main action of a page. | Never show two filled buttons on one page. Never disable a button. |
| C-05 | Masthead | Names the site and leads to its four places. | Never hide the links behind a menu button. |
| C-06 | Hero | The first screen of a page: one heading and the one thing the visitor came to do. | Never put a second action beside the first. Never put a picture here that is not real content. |
| C-07 | Copy row | Shows the connector link and copies it. | Never shorten the link. Never report success before the browser confirms it. |
| C-08 | Message | Tells the visitor what went wrong and what to do next. | Never use amber here. Amber means an unverified fact. |
| C-09 | Columns and steps | Three short points side by side. | Never put a divider between the columns: 40 px of space does the job. |
| C-10 | Assistant tiles | Names the assistants and leads to the steps for each. | Never add an assistant's logo. No rights are recorded. |
| C-11 | Section | One group of content with a heading and, where there is more, a link that opens all of it. | Never show part of a list without a link to the rest of it. |
| C-12 | Note panel | States a limit or a caution as part of the page, not as small print. | Never let the note be dismissed. |
| C-13 | Search field | Searches the register from the homepage. | Never rely on the placeholder as the label. |
| C-14 | Search bar | The first thing on Browse, and the only control on it. One box finds a theme, a funder, a country, or a type such as “fellowships”. | Never add menus or filters here: the owner removed them. Never put anything above it but the heading. |
| C-15 | Theme links | A way to start for someone who has nothing to type: on the homepage, and when a search finds nothing. | Never show them on Browse before a search: the owner wants only the search and what is new there. |
| C-16 | Cards | A few listings to compare without opening them. | Never add a shadow, a badge or a lift on hover: the owner rejected those in stage 06. Never use cards for a full list; the table compares better. Never leave out a deadline or an amount because it is missing. |
| C-17 | Results view | What Browse becomes once the visitor has searched. | Never leave listings out without saying how many. Never show the new opportunities beside results. |
| C-18 | Register | The list of listings, as a table. | Never drop a row because a field is missing. Never cut the amount or the date. |
| C-19 | Tags | Says what type of listing it is and where it applies. | Never use tags in the table: DESIGN.md revision 3 replaced them there with one quiet line. |
| C-20 | Status line | Says whether the listing has been checked, how, and when. | Never show the solid circle without a check date. |
| C-21 | Empty block | Replaces the table when nothing matches. | Never show an empty table. |
| C-22 | Breadcrumb | Shows where a record sits and leads back. | Never drop the underline: the study did, which left colour as the only sign. |
| C-23 | Record | One listing in full. | Never show a second filled button here. |
| C-24 | Check block | Explains in the record what has and has not been checked. | Never show the checked form without a date. |
| C-25 | Assistant steps | The visitor picks an assistant and sees only its steps. | Never number the assistants themselves; a visitor needs only one. Never hide a limit outside the steps it applies to. |
| C-26 | Code block | Shows a command or settings to copy. | Never wrap a command: a wrapped command is easy to copy wrongly. |
| C-27 | Example | Shows what asking looks like, with real listings. | Never write an answer that the connector would not give. Never show an assistant’s logo or copy its screen. |
| C-28 | Door | The way in for someone without an assistant. | Never use a filled button here: the page already has one. |
| C-29 | Footer | Repeats the one caution that applies everywhere. | Never add tracking or cookie notices; the site has neither. |
<!-- components:end -->

## What changed in revision 2

Some of this overrides files the owner approved earlier. Those files are not edited. **Where they say otherwise, this guide applies.**

| Revision 1 | Revision 2 | Earlier file it overrides |
|---|---|---|
| Browse opens on a toolbar and a table of 30 | It opens on the search, then three new opportunities. The table comes after a search | `experience.json` ST-05-01 |
| Type, scope and order menus, a Hide passed deadlines checkbox and Clear filters | None, as the owner asked. The search finds types and places. A button shows passed deadlines, and a link opens every listing | `product.json` AC-01b and AC-01c; `experience.json` ST-05-01, ST-05-05, ST-05-08 and its copy for filters |
| A line under the heading says that no listing has a recorded check | It says how many open listings match the official government page, and when. The owner asked for the problem to be fixed or the line to go | `experience.json` K-114, K-116 and K-165 |
| A solid green circle means that a person checked the listing | It also marks an automatic match. The words beside it say which | `experience.json` K-158, K-19 |
| A search finds letters anywhere in a word | It matches the start of a word, and type and title matches come first | None |
| No cards on Browse | Three cards on arrival and three on a record. The full list stays a table | `DESIGN.md`, "The card grid is removed" |
| Square corners | Rounded | `DESIGN.md` |
| Cream paper, khaki lines, olive text | White, neutral greys, a clearer green | `DESIGN.md` colour roles |
| No gradient behind text | A soft one at the top of every page and one behind the homepage search | `DESIGN.md`, "Restraint over spectacle" |
| Serif headings, monospace dates, labels in capitals | One sans-serif, in normal case | `DESIGN.md` |
| 2 px heavy lines, tinted rows and bands | Space, soft lines and rounded panels | `DESIGN.md` calls the heavy lines the register's signature |
| Lines between listings at 3.48:1 | A soft line, 1.25:1 in light and 1.29:1 in dark | `DESIGN.md` CR-05, which had darkened that line on purpose |
| Type and scope above a listing's title, organisation on its own line | One quiet line under the title | `experience.json` ST-05-01 |
| Search is an outlined button beside its field | It sits inside the search bar and is the page's filled button | `DESIGN.md`, `experience.json` ST-05-01 |
| Outline buttons and fields drawn in ink | Drawn in grey, 3.64:1 or better | `experience.json` ST-04-01 |
| The install page shows every assistant's steps in turn | One assistant open at a time. The three tools moved below, beside "What you get after you connect" | `experience.json` ST-03-01, ST-07-01 |
| Record tags after the title; description below the panel's line | Tags above the title, description with it | `experience.json` ST-06-01 |
| The record panel scrolls away | It stays in view on wide screens, and comes earlier on a phone | None |

**Kept on purpose:** every approved sentence that still has something to describe, the full check line in every listing of the full list, the amber "Not yet checked" block on every record without a check, the ring and diamond markers, and one filled button to a page.

**New words.** `proposed-copy.json` holds them. Five report the automatic check, and never say that a person did it. Most are headings such as "New opportunities". One shortens an approved sentence: a card says only "Not yet checked", because the full advice stands on every record.

## What changed from the approved screens in revision 1

**Faults corrected**

| The approved screens | The system |
|---|---|
| Reading text shows in Times New Roman, because one line in the token file refers to itself | Shows in the sans-serif that `DESIGN.md` specifies |
| Hovering over Copy link in the dark theme drops its label to 1.37:1 | 11.92:1 |
| One homepage link has no colour, and falls to 1.81:1 in the dark theme | Every link uses the accent colour |
| Breadcrumb links are marked by colour alone | Underlined |
| Links as short as 15 px | 24 px or more |
| Phone margins of 32 px | 16 px, as `DESIGN.md` says |
| The install page scrolls sideways on a phone | It does not |
| Text touches the dividers between columns | No dividers, and 40 px of space |
| Browser-drawn menus and checkboxes stay light in the dark theme | They follow the theme |

**Choices made**

| Choice | Why |
|---|---|
| The unchecked marker is a plain ring, not a broken circle | Drawn small, the broken circle looks like a loading spinner |
| The caution marker is a diamond, not a circle | Amber and green circles look alike in greyscale (1.44:1) |
| The smallest text is 14 px, not 11 | Easier to read |
| Error messages use an ink bar | Amber is reserved, and there is no red in the palette |

## Known gaps

- **The automatic check reaches two sites.** It covers UK Find a Grant and Grants.gov, which publish their facts as data. The 47 listings added by hand and the 80 from blogs still say "Not yet checked". Those need a person, or an official page that a program can read.
- **New opportunities are UK and US government grants for now.** Only those can be checked. Fellowships and African listings appear after a search.
- **The check compares the deadline and the amount.** It does not read who can apply, and every matched listing says so.
- **Nothing runs the check on a schedule.** Somebody has to run it. The date on each listing shows how old the last check is.
- **Without filters, some lists cannot be reached.** A visitor cannot put the closest deadlines first, and cannot ask for listings of one type only: "grants" also finds a few listings that mention grants.
- **The search box does not say that types work.** Its approved hint names a theme, a funder or a country. "Fellowships" and "grants" work too.
- **Two approved requirements no longer hold.** `product.json` still asks for type, scope and sort controls (AC-01b) and for Clear filters (AC-01c). They need changing when this is approved.
- **On arrival, three listings are visible.** `DESIGN.md` asks for nine rows at 1280 × 1100 px. After a search, 3 fit.
- **The soft line between listings reverses an earlier finding.** Stage 06 darkened that line because a faint one was hard to see. Space now does its job, but nobody with low vision has tried it. To go back, point `rule-soft` at the colours of `rule`; nothing else has to change.
- **One description is cut mid-word by its source.** It is shown as recorded.
- **Windows high contrast was not viewed in revision 2.** There are rules for it, but the test pictures do not show that mode.
- **No person has tested this.** No screen reader was used, and only Chromium was tested. Automated checks find some accessibility faults, not all of them.

## Measured contrast

Each ratio is cut, never rounded up. Text needs 4.5 and shapes need 3 (WCAG 2.2 AA).

<!-- contrast:start -->
| Kind | Pair | Minimum | Light | Dark |
|---|---|---|---|---|
| text | `ink` on `bg` | 4.5 | 14.92 | 16.42 |
| text | `ink` on `bg-2` | 4.5 | 13.87 | 15.14 |
| text | `ink` on `surface` | 4.5 | 14.92 | 14.21 |
| text | `ink` on `wash-1` | 4.5 | 12.32 | 11.08 |
| text | `ink` on `wash-2` | 4.5 | 12.12 | 12.63 |
| text | `ink` on `accent-soft` | 4.5 | 13.67 | 11.75 |
| text | `ink` on `warn-soft` | 4.5 | 13.77 | 14.01 |
| text | `ink-2` on `bg` | 4.5 | 9.84 | 11.76 |
| text | `ink-2` on `bg-2` | 4.5 | 9.15 | 10.84 |
| text | `ink-2` on `surface` | 4.5 | 9.84 | 10.17 |
| text | `ink-2` on `wash-1` | 4.5 | 8.13 | 7.94 |
| text | `ink-2` on `wash-2` | 4.5 | 7.99 | 9.04 |
| text | `ink-2` on `warn-soft` | 4.5 | 9.08 | 10.03 |
| text | `muted` on `bg` | 4.5 | 6.29 | 8.56 |
| text | `muted` on `bg-2` | 4.5 | 5.84 | 7.89 |
| text | `muted` on `surface` | 4.5 | 6.29 | 7.41 |
| text | `muted` on `wash-1` | 4.5 | 5.19 | 5.78 |
| text | `muted` on `wash-2` | 4.5 | 5.10 | 6.58 |
| text | `muted` on `warn-soft` | 4.5 | 5.80 | 7.30 |
| text | `accent` on `bg` | 4.5 | 6.91 | 10.68 |
| text | `accent` on `bg-2` | 4.5 | 6.42 | 9.85 |
| text | `accent` on `surface` | 4.5 | 6.91 | 9.24 |
| text | `accent` on `wash-1` | 4.5 | 5.71 | 7.21 |
| text | `accent` on `wash-2` | 4.5 | 5.61 | 8.21 |
| text | `accent` on `accent-soft` | 4.5 | 6.33 | 7.64 |
| text | `accent` on `warn-soft` | 4.5 | 6.38 | 9.11 |
| text | `warn` on `bg` | 4.5 | 5.92 | 9.46 |
| text | `warn` on `bg-2` | 4.5 | 5.50 | 8.72 |
| text | `warn` on `surface` | 4.5 | 5.92 | 8.18 |
| text | `warn` on `warn-soft` | 4.5 | 5.46 | 8.07 |
| text | `on-brand` on `ink` | 4.5 | 14.92 | 17.06 |
| text | `on-brand` on `ink-hover` | 4.5 | 17.15 | 12.22 |
| shape | `rule` on `bg` | 3 | 3.64 | 4.41 |
| shape | `rule` on `bg-2` | 3 | 3.38 | 4.06 |
| shape | `rule` on `surface` | 3 | 3.64 | 3.81 |
| shape | `ink` on `bg` | 3 | 14.92 | 16.42 |
| shape | `ink` on `bg-2` | 3 | 13.87 | 15.14 |
| shape | `ink` on `surface` | 3 | 14.92 | 14.21 |
| shape | `ink` on `wash-1` | 3 | 12.32 | 11.08 |
| shape | `ink` on `wash-2` | 3 | 12.12 | 12.63 |
| shape | `accent` on `bg` | 3 | 6.91 | 10.68 |
| shape | `accent` on `bg-2` | 3 | 6.42 | 9.85 |
| shape | `accent` on `surface` | 3 | 6.91 | 9.24 |
| shape | `accent` on `wash-1` | 3 | 5.71 | 7.21 |
| shape | `accent` on `wash-2` | 3 | 5.61 | 8.21 |
| shape | `accent` on `accent-soft` | 3 | 6.33 | 7.64 |
| shape | `accent` on `warn-soft` | 3 | 6.38 | 9.11 |
| shape | `warn` on `bg` | 3 | 5.92 | 9.46 |
| shape | `warn` on `bg-2` | 3 | 5.50 | 8.72 |
| shape | `warn` on `surface` | 3 | 5.92 | 8.18 |
| shape | `warn` on `warn-soft` | 3 | 5.46 | 8.07 |
| shape | `muted` on `bg` | 3 | 6.29 | 8.56 |
| shape | `muted` on `bg-2` | 3 | 5.84 | 7.89 |
| shape | `muted` on `surface` | 3 | 6.29 | 7.41 |
| shape | `muted` on `warn-soft` | 3 | 5.80 | 7.30 |
<!-- contrast:end -->
