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

// Browse: a search box and what is new. A search, or the link to every listing, swaps that for results.
const main = $("main[data-browse]");
if (main) {
  const q = $("#q"), body = $(".results tbody"), rows = $$("tr", body), count = $("#count"), words = main.dataset, step = 30;
  const fill = (t, v) => t.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  const plain = (t) => ` ${t.toLowerCase().normalize("NFD").replace(/[\p{M}'’]/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const text = new Map(rows.map((r) => [r, plain(r.dataset.text)]));
  let shown = step, passed = false; // passed: listings with passed deadlines are in the results
  const read = () => {
    const p = new URLSearchParams(site.search());
    q.value = p.get("q") ?? ""; passed = p.get("passed") === "show"; shown = step; draw(p.has("all") || !!q.value.trim());
  };
  const draw = (results) => {
    main.dataset.view = results ? "results" : "start"; $("#hint").hidden = true;
    if (!results) return;
    // Each word typed must begin a word in the listing, its type and place included, so “ngo” does not find “ongoing”. “Grants” also finds “grant”.
    const term = q.value.trim(), terms = plain(term).split(" ").filter(Boolean);
    const found = (text) => terms.every((t) => text.includes(` ${t}`) || (t.length > 3 && t.endsWith("s") && text.includes(` ${t.slice(0, -1)} `)));
    const match = rows.filter((r) => found(text.get(r)) && (terms.length || !term)), list = match.filter((r) => passed || !r.dataset.closed), hidden = match.length - list.length;
    // Closed listings last. Then a match in the type or the title before one in the small print. Then the site's Recommended order.
    const weight = new Map(list.map((r) => [r, (r.dataset.closed ? 1e6 : 0) + (found(plain(`${r.dataset.type} ${$(".row-title", r).textContent}`)) ? 0 : 1e4) + +r.dataset.rank]));
    list.sort((a, b) => weight.get(a) - weight.get(b));
    rows.forEach((r) => { r.hidden = true; }); list.forEach((r, i) => { r.hidden = i >= shown; }); body.prepend(...list); // matches first, so row n in the page is match n
    const v = { first: 1, last: Math.min(shown, list.length), matches: list.length, term, hidden };
    count.textContent = list.length ? fill(term ? words.countTerm : words.count, v) : "";
    $("#hidden").hidden = !hidden || !list.length; $("#hidden span").textContent = fill(words.hidden, v);
    $(".results table").hidden = !list.length; $("#more").hidden = shown >= list.length;
    $("#empty").hidden = !!list.length; $("#empty-text").textContent = fill(words.none, v);
    $("#empty-hidden").hidden = !hidden; $("#empty-hidden p").textContent = fill(words.noneHidden, v);
  };
  const go = () => {
    const term = q.value.trim(), all = !term && main.dataset.view === "results" && passed;
    const p = new URLSearchParams(Object.entries({ q: term, all: all ? "1" : "", passed: passed ? "show" : "" }).filter(([, v]) => v));
    shown = step; site.push(p.size ? `?${p}` : ""); draw(!!term || all);
  };
  q.form.addEventListener("submit", (e) => { e.preventDefault(); passed = false; go(); if (!q.value.trim()) { $("#hint").hidden = false; q.focus(); } });
  for (const b of $$("[data-show-passed]")) b.addEventListener("click", () => { passed = true; go(); count.focus(); });
  $("#more button").addEventListener("click", () => { const next = shown; shown += step; draw(true); $$("tr", body)[next]?.querySelector("a").focus(); });
  for (const a of $$('main a[href^="browse.html?"]')) a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); site.push(a.getAttribute("href").replace("browse.html", "")); read(); scrollTo(0, 0); $("h1").focus(); });
  if (!window.site) onpopstate = read;
  read();
}
}
start();
