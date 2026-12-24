// Builds the specimen pages: the approved words and real listings, set only in the system's own parts.
// These are studies for review, not the website. browse.html also loads browse.css, a proposed look. Run: node specimen/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const save = (n, body) => writeFileSync(new URL(n, import.meta.url), body);
const X = json("../../../product/experience.json"), data = json("../../../../data/opportunities.json"), T = json("../tokens.json");
const all = data.opportunities, today = "2026-12-24", endpoint = "https://posivio.fly.dev/mcp";
const words = Object.fromEntries(X.copy.map((c) => [c.id, c.text]));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmt = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).replace("Sept", "Sep");
const uk = new Set(["England", "Wales", "UK", "United Kingdom"]);
const base = {
  total: all.length, curated: all.filter((o) => o.added_by !== "collector").length, collected: all.filter((o) => o.added_by === "collector").length,
  toolCount: 3, localToolCount: 6, updatedDate: fmt(data.updated_at.slice(0, 10)),
  countryCount: new Set(all.filter((o) => o.country).flatMap((o) => o.country.split(" and ")).map((c) => (uk.has(c) ? "United Kingdom" : c))).size, // one listing names two countries
};
const k = (n, v = {}) => {
  const id = "K-" + String(n).padStart(2, "0");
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
const cut = (t, n = 110) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(" ", n)).replace(/[,;:.–—-]$/, "") + "…");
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
<link rel="stylesheet" href="../components.css">${extra}
</head>
<body>
<a class="skip" href="#main">${k(21)}</a>
${body}
<footer class="footer"><div class="wrap"><p class="small">${k(30)}</p></div></footer>
</body>
</html>
`;
const mast = (tag, now) => `<header class="masthead"><div class="wrap"><a class="wordmark" href="home.html"><b>${k(22)}</b><span class="label label-quiet">${k(tag)}</span></a><nav aria-label="Main">${[["home.html#how", 25], ["install.html", 26], ["browse.html", 27]].map(([h, n]) => `<a href="${h}"${n === now ? ' aria-current="page"' : ""}>${k(n)}</a>`).join("")}<a href="https://github.com/contactwaleedbello/posivio" target="_blank" rel="noopener" aria-label="${k(29)}">${k(28)}</a></nav></div></header>`;
const copyRow = (label = 1, extra = "") => `<div class="copy-block"><p class="label label-quiet" id="link-label">${k(39)}</p><div class="copy-row"><code aria-labelledby="link-label">${endpoint}</code><button class="button button-filled" type="button">${k(label)}</button></div>${extra}</div>`;
const message = (n) => `<p class="message">${k(n)}</p>`;
const fallback = () => { const [a, b] = k(42).split(/(?<=there\.) /); return `<p class="small">${a} <a href="browse.html">${b}</a></p>`; };
const search = (id, theme = "", extra = "") => `<form class="field" role="search" action="browse.html"><label for="${id}">${k(7)}</label><div class="field-row"><input id="${id}" name="q" type="search" placeholder="${k(69)}"><button class="button">${k(70)}</button></div>${extra}${theme}</form>`;
const band = (a, b) => `<div class="band"><div class="wrap"><p class="small">${a}</p><p class="small">${b}</p></div></div>`;
const checked = () => band(k(165).replace(/^(.*?means\.)/, "<strong>$1</strong>"), k(65));

const home = page(k(31), `${mast(23)}
<main id="main" tabindex="-1">
<section class="hero"><div class="wrap wrap-column">
<p class="label label-quiet">${k(36)}</p><h1 class="display">${k(37).split(/(?<=\.) /).map((s) => `<span>${s}</span>`).join(" ")}</h1><p class="lede">${k(38)}</p>
${copyRow(1, `<p class="small">${lead(k(40))} <a href="#how">${k(5)}</a></p>${fallback()}`)}
<ol class="columns">${[[43, 44], [45, 46], [47, 48]].map(([a, b], i) => `<li><span class="numeral" aria-hidden="true">${i + 1}</span><h2 class="label">${k(a)}</h2><p class="text">${k(b)}</p></li>`).join("")}</ol>
</div></section>
<div class="strip"><div class="wrap"><span class="meta">${k(49)}</span><ul role="list">${range(50, 54).map((n) => `<li><a class="link-action" href="install.html#a${n}">${k(n)}</a></li>`).join("")}</ul><a class="link link-action end" href="install.html">${k(55)}</a><p class="small">${k(56)}</p></div></div>
<section class="section"><div class="wrap"><div class="stack"><h2 class="heading" id="how" tabindex="-1">${k(57)}</h2><p class="text">${k(58)}</p></div>
<div class="columns columns-strong">${[[59, 60], [61, 62], [63, 64]].map(([a, b]) => `<div><h3 class="label">${k(a)}</h3><p class="text">${k(b)}</p></div>`).join("")}</div></div></section>
${band(lead(k(4)), k(65))}
<section><div class="wrap section-pad"><div class="stack"><p class="label label-quiet">${k(66)}</p><h2 class="heading">${k(67)}</h2><p class="text">${k(68)}</p>
${search("door")}<div class="strip-inline"><span class="meta">${k(71)}</span>${range(72, 77).map((n) => `<a class="link link-action" href="browse.html">${k(n)}</a>`).join("")}</div></div></div></section>
</main>`);

const block = (name, code, n) => `<div class="code-block"><pre tabindex="0" role="region" aria-label="${name}"><code>${esc(code)}</code></pre><button class="button" type="button">${k(n)}</button></div>`;
const steps = (...n) => `<ol>${n.map((x) => `<li>${k(x)}</li>`).join("")}</ol>`;
const p = (n) => `<p class="text">${k(n)}</p>`;
const assistant = (id, h, ...body) => `<section class="assistant" id="a${id}"><h2 class="subheading">${k(h)}</h2>${body.join("")}</section>`;
const install = page(k(32), `${mast(23, 26)}
<main id="main" tabindex="-1"><section class="section"><div class="wrap wrap-column"><div class="stack">
<h1 class="title">${k(6)}</h1><p class="lede">${k(78)}</p>${p(79)}${copyRow()}${p(80)}<ul class="text">${range(81, 83).map((n) => `<li>${k(n)}</li>`).join("")}</ul><p class="small">${k(56)}</p></div></div></section>
<div class="wrap wrap-column">
${assistant(50, 84, p(89), steps(85, 86, 87, 88))}${assistant(51, 51, p(90), p(91))}${assistant(52, 52, p(92), p(93))}${assistant("ext", 94, p(97), steps(95, 96))}
${assistant(53, 53, p(98), block("Claude Code command", `claude mcp add --transport http posivio ${endpoint}`, 101), p(99))}${assistant(54, 54, p(100), block("Cursor settings", `{"mcpServers":{"posivio":{"url":"${endpoint}"}}}`, 102))}${assistant("other", 103, p(104))}${assistant("ask", 105, p(106))}</div>
<div class="band"><div class="wrap"><div class="stack"><h2 class="label">${k(107)}</h2><ul class="text">${range(108, 110).map((n) => `<li>${k(n)}</li>`).join("")}</ul></div><div class="stack"><h2 class="label">${k(111)}</h2>${p(112)}${fallback()}</div></div></div></main>`);

const row = (o) => {
  const [d, n] = when(o), hand = o.added_by !== "collector";
  return `<tr role="row"><td role="cell" data-label="${k(139)}"><p class="kind">${type(o)} · ${scope(o)}</p><a class="row-title" href="record.html">${esc(o.title)}</a><span class="meta">${esc(o.organization) || k(157)}</span><p class="row-text">${esc(cut(clean(o.description)))}</p><p class="status">${marker()}<span>${state(k(hand ? 159 : 160))}</span></p></td>
<td role="cell" data-label="${k(140)}"><span class="amount">${esc(o.funding_amount || "") || k(13)}</span><span class="meta">${k(o.funding_amount ? 146 : 147)}</span></td><td role="cell" data-label="${k(141)}"><span class="date">${d}</span><span class="meta">${n}</span></td><td role="cell" data-label="${k(142)}"><a class="link link-action" href="${esc(o.application_link)}" target="_blank" rel="noopener" aria-label="${k(toPublic(o) ? 145 : 144, { title: o.title })}">${k(143)}</a></td></tr>`;
};
const table = (list, line = row) => `<table class="register" role="table"><caption class="visually-hidden">${k(138)}</caption><thead role="rowgroup"><tr role="row">${range(139, 142).map((n) => `<th role="columnheader" scope="col">${k(n)}</th>`).join("")}</tr></thead><tbody role="rowgroup">${list.map((o) => line(o)).join("\n")}</tbody></table>`;
const open = all.filter((o) => !closed(o)), hidden = all.length - open.length, by = (id) => all.find((o) => o.id === id);
const hard = by("doctoral-focal-award-chemical-threat-reduction-grant");
const longest = open.reduce((a, b) => (b.title.length > a.title.length ? b : a));
const picks = [...new Set([by("rhodes-scholarship"), open.find((o) => !o.organization), ...open.filter((o) => o.scope === "country" && o.deadline && o.added_by === "collector").slice(0, 2), hard, longest, open.find((o) => toPublic(o) && !o.deadline)])];
// The browse page has its own quieter look, proposed in browse.css. The rows hold the same facts in fewer lines.
const quietRow = (o) => {
  const [d, n] = when(o), hand = o.added_by !== "collector";
  return `<tr role="row"><td role="cell" data-label="${k(139)}"><a class="row-title" href="record.html">${esc(o.title)}</a><p class="meta">${type(o)} · ${scope(o)} · ${esc(o.organization) || k(157)}</p><p class="row-text">${esc(cut(clean(o.description), 80))}</p><p class="status">${marker()}<span>${state(k(hand ? 159 : 160))}</span></p></td>
<td role="cell" data-label="${k(140)}"><span class="amount${o.funding_amount ? "" : " missing"}">${esc(o.funding_amount || "") || k(13)}</span><span class="meta">${k(o.funding_amount ? 146 : 147)}</span></td><td role="cell" data-label="${k(141)}"><span class="date${o.deadline ? "" : " missing"}">${d}</span><span class="meta">${n}</span></td><td role="cell" data-label="${k(142)}"><a class="link link-action" href="${esc(o.application_link)}" target="_blank" rel="noopener" aria-label="${k(toPublic(o) ? 145 : 144, { title: o.title })}">${k(143)}</a></td></tr>`;
};
const select = (l, os) => `<label class="filter">${k(l)} <span class="select"><select>${os.map((n) => `<option>${k(n)}</option>`).join("")}</select></span></label>`;
const browse = page(k(33), `${mast(24, 27)}
<main id="main" tabindex="-1"><div class="wrap section-pad"><div class="stack"><h1 class="title">${k(113)}</h1><p class="text">${k(114)} ${k(116, { updatedDate: base.updatedDate.replaceAll(" ", "\u00a0") })}</p></div></div>
<div class="toolbar"><div class="wrap">${search("q")}<div class="filters">${select(117, range(118, 123))}${select(124, range(125, 129))}${select(130, [131, 132])}</div><div class="view"><label class="filter"><input type="checkbox" checked> ${k(133)}</label><button class="button button-plain" type="button">${k(135)}</button></div><p class="count" role="status">${k(12, { first: 1, last: 30, matches: open.length })} · ${k(134, { hidden })}</p></div></div>
<div class="wrap">${table(picks, quietRow)}<p class="more"><button class="button" type="button">${k(137)}</button></p></div>
${checked()}</main>`, `\n<link rel="stylesheet" href="browse.css">`);

const check = (n, v) => { const t = k(n, v), i = t.indexOf(". ") + 1, ok = n === 19; return `<div class="check${ok ? " check-done" : ""}">${marker(ok ? " marker-checked" : "")}<p><strong>${t.slice(0, i)}</strong> ${t.slice(i + 1)}</p></div>`; };
const record = (o) => {
  const [d, n] = when(o), st = !o.deadline ? [180, 181] : closed(o) ? [173, 174] : o.status === "upcoming" ? [176, 177] : [178, 179];
  const list = (xs) => `<ul>${xs.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const part = (h, b) => `<section class="record-part"><h2 class="label">${k(h)}</h2>${b}</section>`;
  const fact = (l, c, v, m) => `<div><dt class="label">${k(l)}</dt><dd><span class="${c}">${v}</span>${m ? `<span class="meta">${m}</span>` : ""}</dd></div>`;
  return page(k(34, { title: o.title }), `${mast(24)}
<nav class="crumbs" aria-label="Breadcrumb"><div class="wrap"><ol><li><a class="link" href="browse.html">${k(166)}</a></li><li><a class="link" href="browse.html">${type(o)}</a></li><li><span aria-current="page">${esc(o.title)}</span></li></ol></div></nav>
<main id="main" tabindex="-1"><div class="wrap record"><div><div class="record-head"><h1 class="title">${esc(o.title)}</h1><p class="text">${esc(o.organization) || k(157)}</p><div class="tags"><span class="tag tag-scope">${scope(o)}</span><span class="tag">${type(o)}</span></div><p class="lede">${esc(clean(o.description))}</p></div>
${part(167, o.eligibility.length ? list(o.eligibility) : p(18))}${part(63, o.tips?.length ? o.tips.map((t) => `<p class="text tip">${esc(t)}</p>`).join("") : p(169))}${part(168, o.theme.length ? list(o.theme.map((t) => t[0].toUpperCase() + t.slice(1))) : p(170))}</div>
<aside aria-labelledby="facts"><div class="panel"><h2 class="label" id="facts">${k(171)}</h2><dl>${fact(140, "amount", esc(o.funding_amount || "") || k(13), k(o.funding_amount ? 146 : 147))}${fact(141, "date", d, n)}${fact(172, "", k(st[0]), k(st[1]))}${fact(129, "", esc(o.country || "") || k(13), o.country ? "" : k(182))}</dl>
<div class="stack"><a class="button button-filled" href="${esc(o.application_link)}" target="_blank" rel="noopener" aria-label="${k(toPublic(o) ? 145 : 144, { title: o.title })}">${k(toPublic(o) ? 183 : 17)}</a>${toPublic(o) ? `<p class="status">${marker(" marker-caution")}<span>${k(184)}</span></p>` : ""}${o.deadline && !closed(o) ? `<a class="link link-action" href="#" aria-label="${k(186)}">${k(185)}</a>` : ""}${check(o.added_by === "collector" ? 188 : 187)}</div></div></aside></div>
${checked()}</main>`);
};

// The parts sheet: every token and every state on one page. Its headings are notes, not site copy.
const sheetCss = `
<style>
  .sheet { padding-block: var(--space-8); border-bottom: 1px solid var(--rule); }
  .sheet > .label { margin-bottom: var(--space-5); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: var(--space-5); }
  .grid > div { min-width: 0; }
  .grid-wide { grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); align-items: start; }
  .swatch { height: 56px; margin-bottom: var(--space-2); border: 1px solid var(--rule); }
  .show-focus { outline: var(--line-bar) solid var(--accent); outline-offset: var(--line-focus-offset); }
  .show-hover { background: var(--ink-hover); }
  .show-hover-outline { background: var(--bg-2); }
  .bar { height: 12px; background: var(--accent); }
  .grid .meta { margin-bottom: var(--space-2); }
  .sheet:last-child { border: 0; }
</style>`;
const roles = Object.entries(T.role), ramp = ["anchor", "900", "800", "700", "600", "500", "400", "300", "200", "100", "050", "mint"].map((n) => [n, T.foundation.brand[n]]);
const demo = (t, b) => `<div><p class="meta">${t}</p>${b}</div>`;
const btn = (t, c = "") => `<button class="button ${c}" type="button">${t}</button>`;
const sheet = (h, b) => `<section class="sheet"><h2 class="label">${h}</h2>${b}</section>`;
const parts = page("Posivio parts sheet", `${mast(24)}
<main id="main" tabindex="-1" class="wrap"><h1 class="title sheet">Parts sheet</h1>
${sheet("Brand ramp", `<div class="grid">${ramp.map(([n, v]) => `<div><div class="swatch" style="background:${v.$value}"></div><b>${n}</b><span class="meta">${v.$value}</span><span class="meta">${esc(v.use.split(/[.:;] ?/)[0])}</span></div>`).join("")}</div>`)}
${sheet("Colour roles in this theme", `<div class="grid">${roles.map(([n, v]) => `<div><div class="swatch" style="background:var(--${n})"></div><b>${n}</b><span class="meta">${esc(v.use)}</span></div>`).join("")}</div>`)}
${sheet("Type", Object.entries(T.type).filter(([n]) => !n.startsWith("$")).map(([n, t]) => `<p style="font:var(--type-${n});${t.tracking !== "0" ? `letter-spacing:var(--track-${n});` : ""}${n === "label" ? "text-transform:uppercase;" : ""}margin-bottom:var(--space-3)">${n} ${t.size}${t.small !== t.size ? ` / ${t.small}` : ""}</p>`).join(""))}
${sheet("Space", `<div class="grid">${Object.entries(T.space).filter(([n]) => !n.startsWith("$")).map(([n, v]) => `<div><span class="meta">space-${n}, ${v} px</span><div class="bar" style="width:${v}px"></div></div>`).join("")}</div>`)}
${sheet("Buttons and links", `<div class="grid">${demo("Filled", btn(k(1), "button-filled"))}${demo("Filled, hover", btn(k(1), "button-filled show-hover"))}${demo("Filled, focus", btn(k(1), "button-filled show-focus"))}${demo("Outline", btn(k(137)))}${demo("Outline, hover", btn(k(137), "show-hover-outline"))}${demo("Outline, focus", btn(k(137), "show-focus"))}${demo("Plain", btn(k(135), "button-plain"))}${demo("Link", `<a class="link link-action" href="#">${k(143)}</a>`)}</div>`)}
${sheet("Copy row", `<div class="grid grid-wide">${demo("Success, for 2 seconds", copyRow(2).replaceAll("link-label", "l1"))}${demo("Failed", copyRow(41, message(3)).replaceAll("link-label", "l2"))}</div>`)}
${sheet("Search field with nothing typed", search("empty", "", message(8)))}
${sheet("Status", `<div class="grid grid-wide"><p class="status">${marker(" marker-checked")}<span>${state(k(158, { checkedDate: "3 Jan 2027" }))}</span></p><p class="status">${marker()}<span>${state(k(160))}</span></p><p class="status">${marker(" marker-caution")}<span>${k(184)}</span></p><p class="status">${marker()}<span>${k(16)}</span></p></div>`)}
${sheet("Check block", `<div class="grid grid-wide">${check(188)}${check(19, { checkedDate: "3 Jan 2027" })}</div>`)}
${sheet("Tags", `<div class="tags"><span class="tag tag-scope">${k(126)}</span><span class="tag">${k(120)}</span></div>`)}
${sheet("A closed listing", table([all.find(closed)]))}
${sheet("Nothing matches", `<div class="empty"><p class="subheading">${k(11, { term: "volcano" })}</p>${p(161)}${btn(k(135))}<p class="small">${k(162, { hidden: 2 })}</p>${btn(k(163))}</div>`)}
</main>`, sheetCss);

save("home.html", home); save("install.html", install); save("browse.html", browse); save("parts.html", parts);
save("record.html", record(by("rhodes-scholarship"))); save("record-gaps.html", record(open.find((o) => toPublic(o) && !o.deadline)));
save("record-long.html", record(hard));
console.log("7 pages built;", open.length, "open,", hidden, "passed");
