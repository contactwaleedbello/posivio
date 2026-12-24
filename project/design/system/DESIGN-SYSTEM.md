# Posivio design system

**Status: revision 2, proposed on 2026-12-24 and waiting for the owner's approval.** Revision 1 was approved the same day (commit `6b5be73`). Revision 2 is the quieter look the owner asked to use on the whole site. What changed, and which earlier files it overrides, is listed under "What changed in revision 2".

Stage 08. It turns the approved design (`../DESIGN.md`, revision 3) into exact values and rules, so stage 09 can build the site without inventing any. It is not the website, and no website code has changed.

## What is here

| File | What it holds |
|---|---|
| `tokens.json` | Every colour, text size, space and line. The source for everything else. |
| `tokens.css` | The same values for a browser. Generated; never edit it by hand. |
| `components.json` | The rules for each of the 24 parts: purpose, states, keyboard and screen-reader behaviour, small screens, and what it must never do. |
| `components.css` | A working style for each part. |
| `contrast-pairs.json` | Every pair of colours the parts use, with the minimum each must reach. |
| `build.mjs` | Generates `tokens.css` and the tables below, and stops if a rule is broken. |
| `verify.cjs` | Opens the specimen pages in a real browser and tests them. |
| `specimen/` | The four approved pages, two harder records and a parts sheet, built only from these parts with the approved words and real listings. |

## How to use it in stage 09

1. Load `tokens.css`, then `components.css`. Keep the class names.
2. Take markup from the specimen pages. They carry the roles and labels that the contracts ask for.
3. Take words from `../../product/experience.json`. Never type a sentence or a count.
4. If a page needs something that is not here, add it here first, then use it. The approval covers the exact contents of these files, so ask the owner to approve the change.
5. After any change, run `node build.mjs`, `node specimen/build.mjs` and `node verify.cjs`.

## Principles

- **One filled button to a page.** It is the one thing the visitor came to do.
- **Amber means a fact is unverified.** It is never an error, a sale or a rush.
- **A gap is content.** It says what is missing and what to do. No cell is blank.
- **Space separates things first, then thin lines.** There are no heavy lines, tinted rows, cards, shadows, rounded corners or animation.
- **One bold thing at a time.** In a listing it is the title. A missing fact is quieter than a known one, but it is always there.
- **Colour is never the only sign.** Links are underlined, states are words, and markers differ in shape.

## Colour

Each role points to a named foundation colour in `tokens.json`. Every approved role keeps its approved value, and the build fails if one moves. Eight of the brand steps have no role. They stay in the ramp, marked "No role", so nobody uses one by accident.

<!-- roles:start -->
| Role | Light | Dark | Use |
|---|---|---|---|
| `bg` | #FCFAF4 | #0C1614 | Page ground. |
| `bg-2` | #F5F1E4 | #101F1A | Code blocks, the checked block and the hovered outline button. |
| `surface` | #FFFFFF | #16241F | Fields, menus and boxed content. |
| `hero-tint` | #DAE5D5 | #223C30 | Start colour of the homepage hero wash. Never used on its own. |
| `ink` | #102C23 | #E8EDE9 | Primary text, and the ground of the filled button. |
| `ink-hover` | #0B1F19 | #C3CFC8 | Ground of the filled button on hover. |
| `on-brand` | #F6F4EA | #08110E | Text on the filled button. |
| `ink-2` | #3E4438 | #C3CFC8 | Paragraphs and descriptions. |
| `muted` | #5F6355 | #A9B8B0 | Labels, captions and quiet facts. |
| `accent` | #1B5642 | #7FD6A5 | Links, the scope tag, step numbers, the checked marker and the focus ring. |
| `accent-soft` | #E7EFE9 | #16241F | Ground of the scope tag. |
| `warn` | #8A5A00 | #E0B25A | Unverified or uncertain facts only. Never an error or a sale-style prompt. |
| `warn-soft` | #F6EBD5 | #241D12 | Ground of the not-yet-checked block. |
| `rule` | #91856B | #5E7B6F | Outlines of fields, menus and buttons, and the line under the table heads. |
| `rule-soft` | #D1CBBD | #2D3E38 | Decoration only: lines between listings and sections, where space already separates them. Below 3:1, so never on a control and never as the only sign of anything. |
<!-- roles:end -->

The approved hero wash was see-through. Its strongest point is now a solid colour of the same appearance, `hero-tint`, so text on it can be measured, and text passes there. It fades into the page ground. `rule` does not pass on it (2.79:1 in light, 2.58:1 in dark), so no line that carries meaning may sit in that corner.

**`rule-soft` is for decoration only.** It measures 1.54:1 in light and 1.62:1 in dark, far below the 3:1 that a meaningful line needs. It is allowed between listings and sections because space, a bold title and the column layout already separate them. The build fails if it is used on a button, field, menu, tag, check block or marker.

## Text

The approved screens used 19 sizes. There are now 9, in 12 styles. Sizes follow the reader's own browser setting.

<!-- type:start -->
| Style | Wide | Small screens | Font | Use |
|---|---|---|---|---|
| `display` | 52 px | 36 px | serif, 400 | The homepage headline only. |
| `title` | 40 px | 30 px | serif, 400 | The h1 of every other page. |
| `heading` | 30 px | 26 px | serif, 400 | Section headings and step numerals. The wordmark uses it at 600. |
| `subheading` | 18 px | 18 px | sans, 600 | Listing titles, assistant names on the install page, and the no-results message. |
| `lede` | 18 px | 18 px | sans, 400 | The opening paragraph of a page or record, and the amount and deadline in the record panel. |
| `body` | 15 px | 16 px | sans, 400 | Paragraphs, lists and fields. 16 px on small screens, so phones do not zoom in when a field is tapped. |
| `action` | 15 px | 15 px | sans, 600 | Buttons. Action links use it at 400. |
| `small` | 13 px | 15 px | sans, 400 | Any full sentence set small: hints, status lines, notes and the footer. |
| `meta` | 13 px | 13 px | sans, 400 | Short facts and names: type, scope and organisation, day count, result count, field labels, tags and column heads. The smallest text on wide screens. |
| `label` | 15 px | 16 px | sans, 600 | Small headings: step names, the parts of a record, the two lists on the install page. |
| `mono` | 15 px | 15 px | mono, 400 | The connector link. |
| `mono-small` | 13 px | 13 px | mono, 400 | Commands and settings to copy. |
<!-- type:end -->

**Fonts.** Nothing is downloaded, so letter shapes depend on the device. Headings use Iowan Old Style on Apple devices, Palatino on Windows, and Georgia or the device's own serif elsewhere. Reading text uses Inter if the reader has it, then the device's own sans-serif.

## Space, size and line

- **Space** moves in steps of 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 56.
- **Page** is at most 1180 px wide, with side margins of 32 px, or 16 px at 720 px and below.
- **Targets** are at least 24 px high. Buttons, search fields and menus are 44 px.
- **Lines** are 1 px. The only thicker ones are the ring of a status marker and a hovered underline (2 px), and the focus ring and the bar of a message (3 px).
- **One line down the page.** Two-part layouts split at 58%, so the filters, the amounts, the record panel and the closing note all start at the same place.
- **Breakpoints** are 900 px and 720 px.

## Parts

<!-- components:start -->
| Part | Name | What it is for | What it must never do |
|---|---|---|---|
| C-01 | Page frame | Holds every page to one width and one set of margins, and gives keyboard visitors a way past the masthead. | Never scroll sideways at any width from 320 px. |
| C-02 | Text styles | The only text styles on the site. A new page picks from these. | Never set text below 13 px. Never set words in capitals. Never hyphenate a headline. |
| C-03 | Link | Moves the visitor to another place, on or off the site. | Never leave a link in the browser's own blue. Never use a link to change something on the page; use a button. |
| C-04 | Button | Does something on this page, or is the one main action of a page. | Never show two filled buttons on one page. Never disable a button. |
| C-05 | Masthead | Names the site and leads to its four places. | Never hide the links behind a menu button. |
| C-06 | Hero | The first screen of the homepage: one promise and one action. | Never put a line that carries meaning on the tinted corner: rule on hero-tint is below 3:1. |
| C-07 | Copy row | Shows the connector link and copies it. | Never shorten the link. Never report success before the browser confirms it. |
| C-08 | Message | Tells the visitor what went wrong and what to do next. | Never use amber here. Amber means an unverified fact. |
| C-09 | Columns and steps | Three short points side by side. | Never put a divider between the columns: 40 px of space does the job. |
| C-10 | Assistants strip | Names the assistants and leads to the steps for each. | Never add an assistant's logo. No rights are recorded. |
| C-11 | Section | A full-width part of a page with one heading. | Never use a card. |
| C-12 | Band | States a limit or a caution as part of the page, not as small print. | Never let the band be dismissed. |
| C-13 | Search field | Searches the register, from the homepage or the browse page. | Never rely on the placeholder as the label. |
| C-14 | Toolbar | Narrows and sorts the register, and says how many listings are left. | Never apply a filter without showing it here. |
| C-15 | Register | The list of listings, as a table. | Never drop a row because a field is missing. Never cut the amount or the date. |
| C-16 | Kind line and tags | Says what type of listing it is and where it applies. | Never use tags in the register: DESIGN.md revision 3 replaced them there. |
| C-17 | Status line | Says whether a person has checked the listing. | Never show the solid circle without a check date. |
| C-18 | Empty block | Replaces the table when nothing matches. | Never show an empty table. |
| C-19 | Breadcrumb | Shows where a record sits and leads back. | Never drop the underline: the study did, which left colour as the only sign. |
| C-20 | Record | One listing in full. | Never show a second filled button here. |
| C-21 | Check block | Explains in the record what has and has not been checked. | Never show the checked form without a date. |
| C-22 | Assistant steps | The install steps for one assistant. | Never number the assistants themselves; a visitor needs only one. |
| C-23 | Code block | Shows a command or settings to copy. | Never wrap a command: a wrapped command is easy to copy wrongly. |
| C-24 | Footer | Repeats the one caution that applies everywhere. | Never add tracking or cookie notices; the site has neither. |
<!-- components:end -->

## What changed in revision 2

The owner asked for a look that is modern, minimal and easy on the eye, first on the browse page and then on the whole site. No approved colour value, word or fact changed; two colour roles are no longer needed. Descriptions in the register are cut shorter.

Some of this overrides files the owner approved earlier. Those files are not edited. **Where they say otherwise, this guide applies.**

| Revision 1 | Revision 2 | Earlier file it overrides |
|---|---|---|
| 2 px heavy lines under the masthead and table heads, and above the record panel and footer | Thin lines | `DESIGN.md` calls these the register's signature |
| Every second row tinted, and tinted bands across the page | No tint. The hero keeps its green wash, which now fades into the page | `DESIGN.md` |
| Lines between listings at 3.48:1 | A soft line at 1.54:1, with 48 px of space around it | `DESIGN.md` CR-05, which had darkened that line on purpose |
| Listing titles and amounts in serif, dates in monospace | Sans | `DESIGN.md` |
| Labels and tags in capitals | Normal case, 13 px or larger | `DESIGN.md` |
| Headings at weight 600 | Weight 400. Only the wordmark stays at 600 | None |
| Type and scope above the title, organisation on its own line | One line under the title | `experience.json` ST-05-01 gives the earlier order |
| Descriptions in the register cut at two lines | Cut at about 80 characters | `DESIGN.md` |
| The row ground changes on hover | Only the title underlines | `experience.json` ST-05-03 |
| Outline buttons and fields drawn in ink | Drawn in `rule`, 3.48:1 or better | `experience.json` ST-04-01 |
| Search button below the field on a phone | Beside it | None |
| Record page split 1.35 to 0.65 | Split at 58%, in line with everything else | `DESIGN.md` |
| A side bar on tips and commands, and dividers between columns | Plain lists, plain boxes and space | None |

**Kept on purpose:** the amber "Not yet checked" block on every record, the check line in every listing, the ring and diamond markers, one filled button to a page, and the scope and type tags on a record, which `experience.json` asks for.

## What changed from the approved screens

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
| The smallest text is 13 px, not 11 | Easier to read |
| 22 and 26 px spaces became 24 | They do not fit the 4 px unit that `DESIGN.md` sets |
| Row padding is 24 px, not 18 | Space does the work that lines and tints did before |
| The dark accent is `#7FD6A5`, not brand-300 | `DESIGN.md` says both; this is the one it measured and pictured |
| Error messages use an ink bar | Amber is reserved, and there is no red in the palette |

## Known gaps

- **Fewer listings fit on a screen than the design asks for.** `DESIGN.md` wants nine rows at 1280 × 1100 px. The approved picture showed 4. With the heading, search and filters that stage 07 added, 2 fitted in full in revision 1 and 3 fit now.
- **The homepage hero starts further in than the sections below it.** This is as approved, and is left alone.
- **The filled button changes very little on hover in the light theme.** This follows stage 07. The pointer changes too, and nothing depends on it.
- **The soft line between listings reverses an earlier finding.** Stage 06 darkened that line because a faint one was hard to see. Space now does its job, but nobody with low vision has tried it. To go back, point `rule-soft` at the colours of `rule`; nothing else has to change.
- **CR-04**, the uneven column heights on the record page, is still open.
- **Windows high contrast was not viewed in revision 2.** The browser applies its own colours in that mode, but the test pictures do not show them. Only a few computed colours were read.
- **No person has tested this.** No screen reader was used, and only Chromium was tested. Automated checks find some accessibility faults, not all of them.

## Measured contrast

Each ratio is cut, never rounded up. Text needs 4.5 and shapes need 3 (WCAG 2.2 AA).

<!-- contrast:start -->
| Kind | Pair | Minimum | Light | Dark |
|---|---|---|---|---|
| text | `ink` on `bg` | 4.5 | 14.30 | 15.53 |
| text | `ink` on `bg-2` | 4.5 | 13.21 | 14.37 |
| text | `ink` on `surface` | 4.5 | 14.92 | 13.56 |
| text | `ink` on `hero-tint` | 4.5 | 11.48 | 10.08 |
| text | `ink` on `warn-soft` | 4.5 | 12.62 | 14.07 |
| text | `ink-2` on `bg` | 4.5 | 9.63 | 11.46 |
| text | `ink-2` on `bg-2` | 4.5 | 8.89 | 10.60 |
| text | `ink-2` on `surface` | 4.5 | 10.05 | 10.01 |
| text | `ink-2` on `hero-tint` | 4.5 | 7.73 | 7.44 |
| text | `ink-2` on `warn-soft` | 4.5 | 8.50 | 10.38 |
| text | `muted` on `bg` | 4.5 | 5.91 | 8.91 |
| text | `muted` on `bg-2` | 4.5 | 5.46 | 8.24 |
| text | `muted` on `surface` | 4.5 | 6.17 | 7.78 |
| text | `muted` on `hero-tint` | 4.5 | 4.74 | 5.78 |
| text | `muted` on `warn-soft` | 4.5 | 5.22 | 8.07 |
| text | `accent` on `bg` | 4.5 | 8.19 | 10.57 |
| text | `accent` on `bg-2` | 4.5 | 7.56 | 9.78 |
| text | `accent` on `surface` | 4.5 | 8.54 | 9.23 |
| text | `accent` on `hero-tint` | 4.5 | 6.57 | 6.86 |
| text | `accent` on `accent-soft` | 4.5 | 7.29 | 9.23 |
| text | `accent` on `warn-soft` | 4.5 | 7.23 | 9.57 |
| text | `warn` on `bg` | 4.5 | 5.67 | 9.36 |
| text | `warn` on `bg-2` | 4.5 | 5.24 | 8.66 |
| text | `warn` on `warn-soft` | 4.5 | 5.01 | 8.48 |
| text | `on-brand` on `ink` | 4.5 | 13.54 | 16.15 |
| text | `on-brand` on `ink-hover` | 4.5 | 15.55 | 11.92 |
| shape | `rule` on `bg` | 3 | 3.48 | 3.97 |
| shape | `rule` on `bg-2` | 3 | 3.22 | 3.68 |
| shape | `rule` on `surface` | 3 | 3.63 | 3.47 |
| shape | `ink` on `bg` | 3 | 14.30 | 15.53 |
| shape | `ink` on `bg-2` | 3 | 13.21 | 14.37 |
| shape | `ink` on `surface` | 3 | 14.92 | 13.56 |
| shape | `ink` on `hero-tint` | 3 | 11.48 | 10.08 |
| shape | `accent` on `bg` | 3 | 8.19 | 10.57 |
| shape | `accent` on `bg-2` | 3 | 7.56 | 9.78 |
| shape | `accent` on `surface` | 3 | 8.54 | 9.23 |
| shape | `accent` on `hero-tint` | 3 | 6.57 | 6.86 |
| shape | `accent` on `accent-soft` | 3 | 7.29 | 9.23 |
| shape | `warn` on `bg` | 3 | 5.67 | 9.36 |
| shape | `warn` on `bg-2` | 3 | 5.24 | 8.66 |
| shape | `warn` on `warn-soft` | 3 | 5.01 | 8.48 |
| shape | `muted` on `bg` | 3 | 5.91 | 8.91 |
| shape | `muted` on `bg-2` | 3 | 5.46 | 8.24 |
| shape | `muted` on `warn-soft` | 3 | 5.22 | 8.07 |
<!-- contrast:end -->
