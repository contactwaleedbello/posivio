// Builds the specimen pages: the approved words and real listings, set only in the system's own parts.
// These are studies for review, not the website.
//   node specimen/build.mjs             writes the sample pages here
//   node specimen/build.mjs <folder>    writes a clickable copy there, with every listing, as one page that needs no server
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const folder = process.argv[2], here = (n) => new URL(n, import.meta.url);
const copies = [], save = (n, body) => folder ? copies.push({ file: n, title: body.match(/<title>(.*?)<\/title>/)[1], body: body.slice(body.indexOf("<body>") + 6, body.indexOf("</body>")) }) : writeFileSync(here(n), body);
const X = json("../../../product/experience.json"), data = json("../../../../data/opportunities.json"), T = json("../tokens.json"), N = json("../proposed-copy.json");
const all = data.opportunities, today = "2026-12-24", endpoint = "https://posivio.fly.dev/mcp";
const words = Object.fromEntries([...X.copy, ...N.copy].map((c) => [c.id, c.text])); // K numbers are approved, P numbers are proposed
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmt = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).replace("Sept", "Sep");
const uk = new Set(["England", "Wales", "UK", "United Kingdom"]);
const base = {
  total: all.length, curated: all.filter((o) => o.added_by !== "collector").length, collected: all.filter((o) => o.added_by === "collector").length,
  toolCount: 3, localToolCount: 6, updatedDate: fmt(data.updated_at.slice(0, 10)),
  countryCount: new Set(all.filter((o) => o.country).flatMap((o) => o.country.split(" and ")).map((c) => (uk.has(c) ? "United Kingdom" : c))).size, // one listing names two countries
};
const k = (n, v = {}) => {
  const id = typeof n === "string" ? n : "K-" + String(n).padStart(2, "0");
  if (!words[id]) throw new Error("no copy " + id);
  return esc(words[id].replace(/\{(\w+)\}/g, (_, x) => { const r = { ...base, ...v }[x]; if (r === undefined) throw new Error(`${id} needs ${x}`); return r; }));
};
const lead = (t) => t.replace(/^(.*?[.])(?=\s)/, "<strong>$1</strong>");
const state = (t) => t.replace(/^(.*?) — /, "<strong>$1</strong> — ");
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const closed = (o) => o.deadline && o.deadline < today;
const days = (o) => Math.round((Date.parse(o.deadline) - Date.parse(today)) / 864e5);
const toPublic = (o) => o.added_by === "collector" && /\/feed(\.xml|\/)?$/.test(o.source);
const clean = (t) => t.replace(/\s*(The post\b.*|[^.]{0,200}?(first appeared on|appeared first on).*)$/s, "").trim();
const cut = (t, n = 80) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(" ", n)).replace(/[,;:.–—-]$/, "") + "…");
const type = (o) => k({ grant: 119, fellowship: 120, seminar: 121, event: 122, other: 123 }[o.type]);
// Stage 07 has no approved words for the scope "unknown", which was added to the data later. This is the current website's label.
const scope = (o) => o.scope === "unknown" ? esc(o.region || "Scope unknown") : (o.scope === "country" && o.country ? esc(o.country) : k({ global: 126, africa: 127, thematic: 128, country: 129 }[o.scope]));
const when = (o) => !o.deadline ? [k(152), k(153)] : [fmt(o.deadline), closed(o) ? k(151) : days(o) === 0 ? k(150) : days(o) === 1 ? k(149) : k(148, { days: days(o) })];

const marker = (c = "") => `<span class="marker${c}" aria-hidden="true"></span>`;
const page = (title, body, extra = "") => `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="stylesheet" href="../tokens.css">
<link rel="stylesheet" href="../components.css">
<script src="pages.js" defer></script>${extra}
</head>
<body>
<a class="skip" href="#main">${k(21)}</a>
${body}
<footer class="footer"><div class="wrap"><p class="small">${k(30)}</p></div></footer>
</body>
</html>
`;
const mast = (tag, now) => `<header class="masthead"><div class="wrap"><a class="wordmark" href="home.html"><b>${k(22)}</b><span class="label label-quiet">${k(tag)}</span></a><nav aria-label="Main">${[["home.html#how", 25], ["install.html", 26], ["browse.html", 27]].map(([h, n]) => `<a href="${h}"${n === now ? ' aria-current="page"' : ""}>${k(n)}</a>`).join("")}<a href="https://github.com/contactwaleedbello/posivio" target="_blank" rel="noopener" aria-label="${k(29)}">${k(28)}</a></nav></div></header>`;
const copyButton = (n, c, now = n) => `<button class="button ${c}" type="button" data-copy data-done="${k(2)}" data-failed="${k(41)}">${k(now)}</button>`;
const copyNotes = () => `<p class="visually-hidden" role="status"></p><p class="message" role="alert" hidden>${k(3)}</p>`;
const copyRow = (label = 1, extra = "") => `<div class="copy-block"><p class="label label-quiet" id="link-label">${k(39)}</p><div class="copy-row"><code aria-labelledby="link-label">${endpoint}</code>${copyButton(1, "button-filled", label)}</div>${copyNotes()}${extra}</div>`;
const message = (n) => `<p class="message">${k(n)}</p>`;
const fallback = () => { const [a, b] = k(42).split(/(?<=there\.) /); return `<p class="small">${a} <a href="browse.html">${b}</a></p>`; };
const themes = () => `<div class="chips"><span class="meta">${k(71)}</span>${range(72, 77).map((n) => `<a class="chip" href="browse.html?q=${k(n).toLowerCase()}">${k(n)}</a>`).join("")}</div>`;
const note = (a, b) => `<div class="wrap"><div class="note"><p class="small">${a}</p><p class="small">${b}</p></div></div>`;
const checked = () => note(k(165).replace(/^(.*?means\.)/, "<strong>$1</strong>"), k(65));

// Which listings each section shows. The order is the website's own “Recommended”: global, Africa, thematic, country, unknown, then the closest deadline.
const place = { global: 0, africa: 1, thematic: 2, country: 3, unknown: 4 }, end = (o) => o.deadline ?? "9999-12-31";
const recommended = (a, b) => place[a.scope] - place[b.scope] || end(a).localeCompare(end(b)) || a.title.localeCompare(b.title);
const open = all.filter((o) => !closed(o)).sort(recommended), hidden = all.length - open.length, by = (id) => all.find((o) => o.id === id);
const some = (t, n) => open.filter((o) => o.type === t && o.deadline).slice(0, n), total = (t) => open.filter((o) => o.type === t).length;
const fellowships = some("fellowship", 2);
const grants = open.filter((o) => o.type === "grant" && o.deadline).sort((a, b) => end(a).localeCompare(end(b))).slice(0, 5);
// The newest listings, one of each type at most so that a single source cannot fill the row. Listings added on the same day: the fewest missing facts first, then Recommended.
const missing = (o) => !o.deadline * 3 + !o.funding_amount + !o.organization;
const newest = open.filter((o) => o.type !== "fellowship" && !grants.includes(o)).sort((a, b) => b.added_at.localeCompare(a.added_at) || missing(a) - missing(b)).filter((o, i, l) => l.findIndex((x) => x.type === o.type) === i).slice(0, 3);
const hay = (o) => [o.title, o.organization, o.description, o.country, o.region, o.category, ...o.theme, ...o.eligibility].filter(Boolean).join(" ").toLowerCase();

const hard = by("doctoral-focal-award-chemical-threat-reduction-grant"), gaps = all.find((o) => toPublic(o) && !o.deadline), sample = by("rhodes-scholarship");
const href = (o) => folder ? `listing-${all.indexOf(o) + 1}.html` : o === hard ? "record-long.html" : o === gaps ? "record-gaps.html" : "record.html";
const org = (o) => esc(o.organization) || k(157);
const facts = (o) => { const [d, n] = when(o); return `<dl class="facts"><div><dt class="meta">${k(141)}</dt><dd${o.deadline ? "" : ' class="missing"'}>${d}</dd><dd class="meta">${n}</dd></div><div><dt class="meta">${k(140)}</dt><dd${o.funding_amount ? "" : ' class="missing"'}>${esc(o.funding_amount || "") || k(13)}</dd></div></dl>`; };
const unchecked = () => `<p class="status">${marker()}<span>${k("P-08")}</span></p>`;
const card = (o, added) => `<article class="card"><p class="card-top"><span class="tag">${type(o)}</span><span class="meta">${added ? k("P-07", { addedDate: fmt(o.added_at) }) : scope(o)}</span></p><h3 class="subheading"><a class="card-link" href="${href(o)}">${esc(o.title)}</a></h3><p class="meta">${org(o)}${added ? ` · ${scope(o)}` : ""}</p>${facts(o)}${unchecked()}</article>`;
const feature = (o) => `<article class="card card-feature"><p class="meta">${org(o)} · ${scope(o)}</p><h3 class="heading"><a class="card-link" href="${href(o)}">${esc(o.title)}</a></h3><p class="text">${esc(cut(clean(o.description), 150))}</p>${facts(o)}${unchecked()}</article>`;
const section = (h, more, link, body, aside = "") => `<section class="section"><div class="section-head"><div><h2 class="heading">${k(h)}</h2>${aside ? `<p class="meta">${aside}</p>` : ""}</div>${more ? `<a class="link link-action" href="${link}">${more}</a>` : ""}</div>${body}</section>`;

const example = open.filter((o) => o.type === "fellowship" && hay(o).includes("leadership")).slice(0, 3); // the connector's own first three for “leadership”, type fellowship
const home = page(k(31), `${mast(23)}
<main id="main" tabindex="-1"><div class="wrap">
<div class="hero hero-split"><div class="stack">
<p class="label label-quiet">${k(36)}</p><h1 class="display">${k(37).split(/(?<=\.) /).map((s) => `<span>${s}</span>`).join(" ")}</h1><p class="lede">${k(38)}</p>
${copyRow(1, `<p class="small">${lead(k(40))} <a href="#how">${k(5)}</a></p>${fallback()}`)}</div>
<div class="example"><p class="ask">${k(106)}</p><ul class="answer" role="list">${example.map((o) => { const [d, n] = when(o); return `<li><div><p class="subheading"><a class="link" href="${href(o)}">${esc(o.title)}</a></p><p class="meta">${org(o)}</p></div><div class="date"><p class="label${o.deadline ? "" : " missing"}">${d}</p><p class="meta">${n}</p></div></li>`; }).join("")}</ul><p class="meta">${k("P-09")}</p></div></div>
<section class="section"><h2 class="visually-hidden">${k(26)}</h2><ol class="columns">${[[43, 44], [45, 46], [47, 48]].map(([a, b], i) => `<li><span class="numeral" aria-hidden="true">${i + 1}</span><h3 class="label">${k(a)}</h3><p class="text">${k(b)}</p></li>`).join("")}</ol></section>
<section class="section"><div class="section-head"><h2 class="heading">${k(49)}</h2><a class="link link-action" href="install.html">${k(55)}</a></div>
<ul class="tiles" role="list">${range(50, 54).map((n) => `<li><a href="install.html#a${n}">${k(n)}</a></li>`).join("")}</ul><p class="small">${k(56)}</p></section>
<section class="section"><div class="stack"><h2 class="heading" id="how" tabindex="-1">${k(57)}</h2><p class="text">${k(58)}</p></div>
<div class="columns">${[[59, 60], [61, 62], [63, 64]].map(([a, b]) => `<div><h3 class="label">${k(a)}</h3><p class="text">${k(b)}</p></div>`).join("")}</div></section></div>
${note(lead(k(4)), k(65))}
<div class="wrap"><section class="door"><p class="label label-quiet">${k(66)}</p><h2 class="heading">${k(67)}</h2><p class="text">${k(68)}</p>
<form class="field" role="search" action="browse.html"><label for="door">${k(7)}</label><div class="field-row"><input id="door" name="q" type="search" placeholder="${k(69)}" aria-describedby="door-hint"><button class="button">${k(70)}</button></div><p class="message" id="door-hint" role="status" hidden>${k(8)}</p></form>
${themes()}</section></div>
</main>`);

const block = (name, code, n) => `<div class="code-block"><pre tabindex="0" role="region" aria-label="${name}"><code>${esc(code)}</code></pre>${copyButton(n, "")}${copyNotes()}</div>`;
const steps = (...n) => `<ol>${n.map((x) => `<li>${k(x)}</li>`).join("")}</ol>`;
const p = (n) => `<p class="text">${k(n)}</p>`;
const assistant = (id, h, ...body) => `<details class="assistant" id="a${id}" name="assistant"${id === 50 ? " open" : ""}><summary class="subheading">${k(h)}</summary><div class="stack">${body.join("")}</div></details>`;
const bullets = (h, b) => `<div class="stack"><h2 class="label">${k(h)}</h2>${b}</div>`;
const install = page(k(32), `${mast(23, 26)}
<main id="main" tabindex="-1"><div class="wrap">
<div class="hero hero-split hero-install"><div class="stack"><h1 class="title">${k(6)}</h1><p class="lede">${k(78)}</p>${copyRow()}${p(79)}${p(80)}<h2 class="subheading">${k(105)}</h2><p class="ask">${k(106)}</p></div>
<div class="stack"><h2 class="heading">${k("P-10")}</h2><p class="small">${k(56)}</p>
<div class="assistants">${assistant(50, 84, p(89), steps(85, 86, 87, 88))}${assistant(51, 51, p(90), p(91))}${assistant(52, 52, p(92), p(93))}${assistant("ext", 94, p(97), steps(95, 96))}${assistant(53, 53, p(98), block("Claude Code command", `claude mcp add --transport http posivio ${endpoint}`, 101), p(99))}${assistant(54, 54, p(100), block("Cursor settings", `{"mcpServers":{"posivio":{"url":"${endpoint}"}}}`, 102))}${assistant("other", 103, p(104))}</div></div></div>
<section class="section"><div class="stack"><h2 class="heading">${k(57)}</h2><p class="text">${k(58)}</p></div>
<div class="columns">${range(81, 83).map((n) => { const [a, b] = k(n).split(/: (.*)/); return `<div><h3 class="label">${a}</h3><p class="text">${b[0].toUpperCase() + b.slice(1)}</p></div>`; }).join("")}</div></section>
<div class="note">${bullets(107, `<ul class="text">${range(108, 110).map((n) => `<li>${k(n)}</li>`).join("")}</ul>`)}${bullets(111, p(112) + fallback())}</div></div></main>`);

const row = (o, i, long) => {
  const [d, n] = when(o), hand = o.added_by !== "collector";
  const data = long ? ` data-rank="${i}" data-type="${o.type}" data-scope="${o.scope}" data-deadline="${end(o)}"${closed(o) ? ' data-closed="1"' : ""} data-text="${esc(hay(o))}"` : "";
  return `<tr role="row"${data}><td role="cell" data-label="${k(139)}"><a class="row-title" href="${href(o)}">${esc(o.title)}</a><p class="kind">${long ? `${type(o)} · ${scope(o)} · ` : ""}${org(o)}</p>${long ? `<p class="row-text">${esc(cut(clean(o.description), 120))}</p><p class="status">${marker()}<span>${state(k(hand ? 159 : 160))}</span></p>` : ""}</td>
<td role="cell" data-label="${k(140)}"><span class="amount${o.funding_amount ? "" : " missing"}">${esc(o.funding_amount || "") || k(13)}</span>${long ? `<span class="meta">${k(o.funding_amount ? 146 : 147)}</span>` : ""}</td><td role="cell" data-label="${k(141)}"><span class="date${o.deadline ? "" : " missing"}">${d}</span><span class="meta">${n}</span></td><td role="cell" data-label="${k(142)}"><a class="link link-action" href="${esc(o.application_link)}" target="_blank" rel="noopener" aria-label="${k(toPublic(o) ? 145 : 144, { title: o.title })}">${k(143)}</a></td></tr>`;
};
const table = (list, long = true) => `<table class="register" role="table"><caption class="visually-hidden">${k(long ? 138 : "P-03")}</caption><thead role="rowgroup"><tr role="row">${range(139, 142).map((n) => `<th role="columnheader" scope="col">${k(n)}</th>`).join("")}</tr></thead><tbody role="rowgroup">${list.map((o, i) => row(o, i, long)).join("\n")}</tbody></table>`;
const options = (id, os) => `<span class="select"><select id="${id}" name="${id}">${os.map(([v, n]) => `<option value="${v}">${k(n)}</option>`).join("")}</select></span>`;
const raw = (n) => esc(words["K-" + n]); // the script fills the braces
const browse = page(k(33), `${mast(24, 27)}
<main id="main" tabindex="-1" data-browse data-count="${raw(12)}" data-count-term="${raw(14)}" data-count-filtered="${raw(136)}" data-hidden="${raw(134)}" data-none="${raw(11)}" data-none-filtered="${raw(15)}" data-none-hidden="${raw(162)}"><script>document.currentScript.parentElement.dataset.view = location.search ? "results" : "start";</script><div class="wrap">
<div class="hero hero-search"><h1 class="title" tabindex="-1">${k(113)}</h1>
<form class="searchbar" role="search" action="browse.html"><label>${k(7)}<input id="q" name="q" type="search" placeholder="${k(69)}" aria-describedby="hint"></label><label>${k(117)}${options("type", [["", 118], ["grant", 119], ["fellowship", 120], ["seminar", 121], ["event", 122], ["other", 123]])}</label><label>${k(124)}${options("scope", [["", 125], ["global", 126], ["africa", 127], ["thematic", 128], ["country", 129]])}</label><button class="button button-filled">${k(70)}</button></form>
<p class="message" id="hint" role="status" hidden>${k(8)}</p>
<div class="start">${themes()}</div>
<p class="small">${k(114)} ${k(116, { updatedDate: base.updatedDate.replaceAll(" ", "\u00a0") })}</p></div>
<div class="start">
${section("P-01", k("P-06", { matches: open.length }), "browse.html?all=1", `<div class="cards">${newest.map((o) => card(o, true)).join("")}</div>`)}
${section("P-02", k("P-04", { matches: total("fellowship") }), "browse.html?type=fellowship", `<div class="cards cards-pair">${fellowships.map(feature).join("")}</div>`)}
${section("P-03", k("P-05", { matches: total("grant") }), "browse.html?type=grant&amp;sort=deadline", table(grants, false), k(132))}
</div>
<section class="results"><h2 class="visually-hidden">${k(138)}</h2><noscript><p class="message">${k(164)}</p></noscript>
<div class="results-bar"><div><p class="count" id="count" role="status" tabindex="-1"></p><p class="meta" id="hidden-note"></p></div><div class="view"><label class="filter">${k(130)} ${options("sort", [["", 131], ["deadline", 132]])}</label><label class="filter"><input id="hide" type="checkbox" checked> ${k(133)}</label><button class="button button-plain" type="button" data-clear>${k(135)}</button></div></div>
${table([...open, ...all.filter(closed)])}
<div class="empty" id="empty" hidden><p class="subheading" id="empty-text"></p>${p(161)}<button class="button" type="button" data-clear>${k(135)}</button><div class="stack" id="empty-hidden" hidden><p class="small"></p><button class="button" type="button" data-show-passed>${k(163)}</button></div></div>
<p class="more" id="more"><button class="button" type="button">${k(137)}</button></p></section>
</div>
${checked()}</main>`);

const check = (n, v) => { const t = k(n, v), i = t.indexOf(". ") + 1, ok = n === 19; return `<div class="check${ok ? " check-done" : ""}">${marker(ok ? " marker-checked" : "")}<p><strong>${t.slice(0, i)}</strong> ${t.slice(i + 1)}</p></div>`; };
const record = (o) => {
  const [d, n] = when(o), st = !o.deadline ? [180, 181] : closed(o) ? [173, 174] : o.status === "upcoming" ? [176, 177] : [178, 179];
  const list = (xs) => `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const part = (h, b) => `<section class="record-part"><h2 class="label">${k(h)}</h2>${b}</section>`;
  const fact = (l, c, v, m) => `<div><dt class="label label-quiet">${k(l)}</dt><dd><span class="${c}">${v}</span>${m ? `<span class="meta">${m}</span>` : ""}</dd></div>`;
  const more = open.filter((x) => x.type === o.type && x !== o && x.deadline).slice(0, 3), plural = { grant: "P-11", fellowship: "P-12", seminar: "P-13", event: "P-14", other: "P-15" }[o.type];
  return page(k(34, { title: o.title }), `${mast(24)}
<nav class="crumbs" aria-label="Breadcrumb"><div class="wrap"><ol><li><a class="link" href="browse.html">${k(166)}</a></li><li><a class="link" href="browse.html?type=${o.type}">${type(o)}</a></li><li><span aria-current="page">${esc(o.title)}</span></li></ol></div></nav>
<main id="main" tabindex="-1"><div class="wrap"><div class="record"><div class="record-head"><div class="tags"><span class="tag tag-scope">${scope(o)}</span><span class="tag">${type(o)}</span></div><h1 class="title">${esc(o.title)}</h1><p class="label">${org(o)}</p><p class="lede">${esc(clean(o.description))}</p></div>
<aside aria-labelledby="facts"><div class="panel"><h2 class="visually-hidden" id="facts">${k(171)}</h2><dl>${fact(141, o.deadline ? "date" : "date missing", d, n)}${fact(140, o.funding_amount ? "label" : "label missing", esc(o.funding_amount || "") || k(13), k(o.funding_amount ? 146 : 147))}${fact(172, "label", k(st[0]), k(st[1]))}${fact(129, o.country ? "label" : "label missing", esc(o.country || "") || k(13), o.country ? "" : k(182))}</dl>
<a class="button button-filled" href="${esc(o.application_link)}" target="_blank" rel="noopener" aria-label="${k(toPublic(o) ? 145 : 144, { title: o.title })}">${k(toPublic(o) ? 183 : 17)}</a>${toPublic(o) ? `<p class="status">${marker(" marker-caution")}<span>${k(184)}</span></p>` : ""}${o.deadline && !closed(o) ? `<a class="link link-action" href="https://calendar.google.com/calendar/render?action=TEMPLATE&amp;text=${encodeURIComponent(o.title)}&amp;dates=${o.deadline.replaceAll("-", "")}/${new Date(Date.parse(o.deadline) + 864e5).toISOString().slice(0, 10).replaceAll("-", "")}" target="_blank" rel="noopener" aria-label="${k(186)}">${k(185)}</a>` : ""}${check(o.added_by === "collector" ? 188 : 187)}</div></aside>
<div>${part(167, o.eligibility.length ? list(o.eligibility) : p(18))}${part(63, o.tips?.length ? list(o.tips) : p(169))}${part(168, o.theme.length ? list(o.theme.map((t) => t[0].toUpperCase() + t.slice(1))) : p(170))}</div></div>
${more.length ? section(plural, "", "", `<div class="cards">${more.map((x) => card(x)).join("")}</div>`) : ""}</div>
${checked()}</main>`);
};

// The parts sheet: every token and every state on one page. Its headings are notes, not site copy.
const sheetCss = `
<style>
  body { background-image: none; }
  .sheet { padding-block: var(--space-8); border-bottom: 1px solid var(--rule-soft); }
  .sheet > .label { margin-bottom: var(--space-5); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: var(--space-5); }
  .grid > div { min-width: 0; }
  .grid-wide { grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); align-items: start; }
  .grid span.meta { display: block; }
  .swatch { height: 56px; margin-bottom: var(--space-2); border: 1px solid var(--rule); border-radius: var(--radius-small); }
  .show-focus { outline: var(--line-bar) solid var(--accent); outline-offset: var(--line-focus-offset); }
  .show-hover { background: var(--ink-hover); }
  .show-hover-outline { background: var(--bg-2); }
  .bar { height: 12px; background: var(--accent); }
  .grid .meta { margin-bottom: var(--space-2); }
  .sheet:last-child { border: 0; }
</style>`;
const roles = Object.entries(T.role), ramp = ["anchor", "900", "800", "700", "650", "600", "500", "400", "300", "200", "100", "050", "mint"].map((n) => [n, T.foundation.brand[n]]);
const demo = (t, b) => `<div><p class="meta">${t}</p>${b}</div>`;
const btn = (t, c = "") => `<button class="button ${c}" type="button">${t}</button>`;
const sheet = (h, b) => `<section class="sheet"><h2 class="label">${h}</h2>${b}</section>`;
const parts = page("Posivio parts sheet", `${mast(24)}
<main id="main" tabindex="-1" class="wrap"><h1 class="title sheet">Parts sheet</h1>
${sheet("Brand ramp", `<div class="grid">${ramp.map(([n, v]) => `<div><div class="swatch" style="background:${v.$value}"></div><b>${n}</b><span class="meta">${v.$value}</span><span class="meta">${esc(v.use.split(/[.:;] ?/)[0])}</span></div>`).join("")}</div>`)}
${sheet("Colour roles in this theme", `<div class="grid">${roles.map(([n, v]) => `<div><div class="swatch" style="background:var(--${n})"></div><b>${n}</b><span class="meta">${esc(v.use)}</span></div>`).join("")}</div>`)}
${sheet("Type", Object.entries(T.type).filter(([n]) => !n.startsWith("$")).map(([n, t]) => `<p style="font:var(--type-${n});${t.tracking !== "0" ? `letter-spacing:var(--track-${n});` : ""}margin-bottom:var(--space-3)">${n} ${t.size}${t.small !== t.size ? ` / ${t.small}` : ""}</p>`).join(""))}
${sheet("Space", `<div class="grid">${Object.entries(T.space).filter(([n]) => !n.startsWith("$")).map(([n, v]) => `<div><span class="meta">space-${n}, ${v} px</span><div class="bar" style="width:${v}px"></div></div>`).join("")}</div>`)}
${sheet("Buttons and links", `<div class="grid">${demo("Filled", btn(k(1), "button-filled"))}${demo("Filled, hover", btn(k(1), "button-filled show-hover"))}${demo("Filled, focus", btn(k(1), "button-filled show-focus"))}${demo("Outline", btn(k(137)))}${demo("Outline, hover", btn(k(137), "show-hover-outline"))}${demo("Outline, focus", btn(k(137), "show-focus"))}${demo("Plain", btn(k(135), "button-plain"))}${demo("Link", `<a class="link link-action" href="#">${k(143)}</a>`)}</div>`)}
${sheet("Copy row", `<div class="grid grid-wide">${demo("Success, for 2 seconds", copyRow(2).replaceAll("link-label", "l1"))}${demo("Failed", copyRow(41, message(3)).replaceAll("link-label", "l2"))}</div>`)}
${sheet("Search field with nothing typed", `<form class="field" role="search"><label for="empty">${k(7)}</label><div class="field-row"><input id="empty" type="search" placeholder="${k(69)}"><button class="button">${k(70)}</button></div>${message(8)}</form>`)}
${sheet("Cards", `<div class="cards">${newest.map((o) => card(o, true)).join("")}</div>`)}
${sheet("Fellowship cards", `<div class="cards cards-pair">${fellowships.map(feature).join("")}</div>`)}
${sheet("Theme links", themes())}
${sheet("Status", `<div class="grid grid-wide"><p class="status">${marker(" marker-checked")}<span>${state(k(158, { checkedDate: "3 Jan 2027" }))}</span></p><p class="status">${marker()}<span>${state(k(160))}</span></p><p class="status">${marker(" marker-caution")}<span>${k(184)}</span></p><p class="status">${marker()}<span>${k(16)}</span></p></div>`)}
${sheet("Check block", `<div class="grid grid-wide">${check(188)}${check(19, { checkedDate: "3 Jan 2027" })}</div>`)}
${sheet("Tags", `<div class="tags"><span class="tag tag-scope">${k(126)}</span><span class="tag">${k(120)}</span></div>`)}
${sheet("A closed listing", table([all.find(closed)]))}
${sheet("Nothing matches", `<div class="empty"><p class="subheading">${k(11, { term: "volcano" })}</p>${p(161)}${btn(k(135))}<p class="small">${k(162, { hidden: 2 })}</p>${btn(k(163))}</div>`)}
</main>`, sheetCss);

save("home.html", home); save("install.html", install); save("browse.html", browse); save("parts.html", parts);
if (folder) {
  all.forEach((o) => save(href(o), record(o)));
  const put = (n, body) => writeFileSync(join(folder, n), body), css = readFileSync(here("../tokens.css"), "utf8"), dark = css.match(/prefers-color-scheme: dark\) \{\s*:root \{([^}]*)\}/)[1];
  const light = css.match(/:root \{([^}]*)\}/)[1].split("\n").filter((l) => dark.includes(l.trim().split(":")[0] + ":") && l.trim()).join("\n"); // colours only: sizes still follow the screen
  put("tokens.css", `${css}\n/* The viewer can choose a theme, whatever the device asks for. */\n:root[data-theme="light"] { color-scheme: light;\n${light}\n}\n:root[data-theme="dark"] { color-scheme: dark; ${dark}}\n`);
  put("pages.json", `[\n${copies.map((c) => JSON.stringify(c)).join(",\n")}\n]\n`);
  for (const f of ["../components.css", "pages.js", "preview.js"]) copyFileSync(here(f), join(folder, f.replace("../", "")));
  put("index.html", `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Posivio sample pages</title>
<meta name="claude:search" content="Clickable design sample of the Posivio funding register: homepage, install page, browse page and a page for every listing. Search or filter grants and fellowships, open a listing, copy the connector link. White pages with a soft green and blue gradient, rounded cards and a results table. A redesign study, not the live website.">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="components.css"></head>
<body>${copies.find((c) => c.file === "home.html").body}<script src="preview.js"></script><script src="pages.js"></script></body></html>
`);
}
else { save("record.html", record(sample)); save("record-gaps.html", record(gaps)); save("record-long.html", record(hard)); }
console.log(folder ? all.length + 4 : 7, "pages built;", open.length, "open,", hidden, "passed; new:", newest.map((o) => o.title.slice(0, 40)).join(" / "));
