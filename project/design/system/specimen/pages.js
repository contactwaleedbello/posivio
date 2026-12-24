// What the sample pages do when they are used. Every page is complete without it.
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];

// The address of the page. preview.js replaces this in the clickable copy, whose frame has no address of its own.
const site = window.site ?? { search: () => location.search, hash: () => location.hash, push: (to) => history.pushState(null, "", to || location.pathname) };

function start() {
// Copy buttons: say Copied only once the browser has confirmed it.
for (const b of $$("[data-copy]")) b.addEventListener("click", async () => {
  const box = b.closest(".copy-block, .code-block"), code = $("code", box), label = (b.dataset.label ??= b.textContent), say = (t) => { b.textContent = t; };
  $(".message", box).hidden = true; $("[role=status]", box).textContent = "";
  try { await navigator.clipboard.writeText(code.textContent); say(b.dataset.done); $("[role=status]", box).textContent = b.dataset.done; setTimeout(say, 2000, label); }
  catch { say(b.dataset.failed); $(".message", box).hidden = false; const r = document.createRange(); r.selectNodeContents(code); getSelection().removeAllRanges(); getSelection().addRange(r); }
});

// Install: a link from the homepage opens that assistant's steps.
const openStep = () => { const d = site.hash() && $(site.hash()); if (d?.tagName === "DETAILS") { d.open = true; $("summary", d).focus(); } };
onhashchange = openStep; openStep();

// Homepage search: an empty one is answered in place.
const door = $("#door");
door?.form.addEventListener("submit", (e) => { const empty = !door.value.trim(); $("#door-hint").hidden = !empty; if (empty) { e.preventDefault(); door.focus(); } });

// Browse: sections first; a search, a filter or an “All” link swaps them for results.
const main = $("main[data-browse]");
if (main) {
  const q = $("#q"), type = $("#type"), scope = $("#scope"), sort = $("#sort"), hide = $("#hide");
  const body = $(".results tbody"), rows = $$("tr", body), count = $("#count"), words = main.dataset, step = 30;
  const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  let shown = step;
  const read = () => {
    const p = new URLSearchParams(site.search());
    q.value = p.get("q") ?? ""; type.value = p.get("type") ?? ""; scope.value = p.get("scope") ?? ""; sort.value = p.get("sort") ?? ""; hide.checked = p.get("passed") !== "show"; shown = step;
    draw(p.has("all") || ["q", "type", "scope", "sort", "passed"].some((k) => p.get(k)));
  };
  const draw = (results) => {
    main.dataset.view = results ? "results" : "start"; $("#hint").hidden = true;
    if (!results) return;
    const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean), term = q.value.trim();
    const match = rows.filter((r) => (!type.value || r.dataset.type === type.value) && (!scope.value || r.dataset.scope === scope.value) && terms.every((t) => r.dataset.text.includes(t)));
    const list = match.filter((r) => !hide.checked || !r.dataset.closed), hidden = match.length - list.length;
    // Closed listings stay last in either order.
    list.sort((a, b) => (a.dataset.closed ?? "").localeCompare(b.dataset.closed ?? "") || (sort.value ? a.dataset.deadline.localeCompare(b.dataset.deadline) : 0) || a.dataset.rank - b.dataset.rank);
    rows.forEach((r) => { r.hidden = true; }); list.forEach((r, i) => { r.hidden = i >= shown; }); body.prepend(...list); // matches first, so row n in the page is match n
    const v = { first: 1, last: Math.min(shown, list.length), matches: list.length, term, hidden };
    count.textContent = !list.length ? "" : fill(term ? words.countTerm : type.value || scope.value ? words.countFiltered : words.count, v);
    $("#hidden-note").textContent = hidden ? fill(words.hidden, v) : "";
    $(".results table").hidden = !list.length; $("#more").hidden = shown >= list.length;
    $("#empty").hidden = !!list.length; $("#empty-text").textContent = term ? fill(words.none, v) : words.noneFiltered;
    $("#empty-hidden").hidden = !hidden; $("#empty-hidden p").textContent = fill(words.noneHidden, v);
  };
  const go = (extra = {}) => {
    const p = new URLSearchParams(Object.entries({ q: q.value.trim(), type: type.value, scope: scope.value, sort: sort.value, passed: hide.checked ? "" : "show", ...extra }).filter(([, v]) => v));
    shown = step;
    site.push(p.size ? `?${p}` : "");
    draw(p.size > 0);
  };
  q.form.addEventListener("submit", (e) => { e.preventDefault(); go(); if (main.dataset.view === "start") { $("#hint").hidden = false; q.focus(); } });
  for (const c of [type, scope, sort, hide]) c.addEventListener("change", () => go({ all: "1" }));
  for (const b of $$("[data-clear]")) b.addEventListener("click", () => { q.value = type.value = scope.value = sort.value = ""; hide.checked = false; go({ all: "1" }); q.focus(); });
  $("[data-show-passed]").addEventListener("click", () => { hide.checked = false; go(); count.focus(); });
  $("#more button").addEventListener("click", () => { const next = shown; shown += step; draw(true); $$("tr", body)[next]?.querySelector("a").focus(); });
  for (const a of $$('main a[href^="browse.html?"]')) a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); site.push(a.getAttribute("href").replace("browse.html", "")); read(); scrollTo(0, 0); $("h1").focus(); });
  if (!window.site) onpopstate = read;
  read();
}
}
start();
