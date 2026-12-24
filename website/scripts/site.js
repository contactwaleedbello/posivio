// What the pages do when they are used. The layout puts this inside every page and fills in `words`.
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, name) => values[name]);

// Deadlines, from the visitor's own date, so an old build cannot show a stale count or an expired grant as open.
const now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const past = (day) => !!day && day < today;
for (const e of $$("[data-day]")) {
  const days = Math.round((Date.parse(e.dataset.day) - Date.parse(today)) / 864e5);
  e.textContent = days < 0 ? words.passed : days === 0 ? words.closesToday : days === 1 ? words.oneDayLeft : fill(words.daysLeft, { days });
}
for (const e of $$("[data-state]")) if (past(e.dataset.state)) { const [value, note] = $$("dd span", e); value.textContent = words.closed; note.textContent = words.closedNote; }
for (const e of $$("a[data-until]")) e.hidden = past(e.dataset.until);
for (const list of $$("[data-show]")) { let shown = 0; for (const e of list.children) e.hidden = past(e.dataset.until) || ++shown > +list.dataset.show; }

// Copy buttons say Copied only once the browser has confirmed it.
for (const button of $$("[data-copy]")) {
  const box = button.closest(".copy-block, .code-block"), code = $("code", box), label = button.textContent;
  button.addEventListener("click", async () => {
    $(".message", box).hidden = true; $("[role=status]", box).textContent = "";
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = $("[role=status]", box).textContent = words.copied;
      setTimeout(() => { button.textContent = label; }, 2000);
    } catch {
      button.textContent = words.copyFailed; $(".message", box).hidden = false;
      const range = document.createRange(); range.selectNodeContents(code);
      getSelection().removeAllRanges(); getSelection().addRange(range);
    }
  });
  box.addEventListener("copy", () => { if (button.textContent === words.copyFailed) { button.textContent = label; $(".message", box).hidden = true; } });
}

// Install: a link from the homepage opens that assistant's steps.
const openSteps = () => { const e = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (e?.tagName === "DETAILS") { e.open = true; $("summary", e).focus(); } };
addEventListener("hashchange", openSteps); openSteps();

// Homepage search: an empty one is answered in place.
const door = $("#door");
door?.form.addEventListener("submit", (e) => { const empty = !door.value.trim(); $("#door-hint").hidden = !empty; if (empty) { e.preventDefault(); door.focus(); } });
door?.addEventListener("input", () => { $("#door-hint").hidden = true; });

// Browse: a search and what is new. A search, or the link to every listing, swaps what is new for results.
const main = $("[data-browse]");
if (main) {
  const q = $("#q"), body = $(".results tbody"), rows = $$("tr", body), count = $("#count"), STEP = 30;
  const plain = (text) => ` ${text.toLowerCase().normalize("NFD").replace(/[\p{M}'’]/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const text = new Map(rows.map((r) => [r, plain(r.dataset.text)])), title = new Map(rows.map((r) => [r, plain(`${r.dataset.type} ${$(".row-title", r).textContent}`)]));
  for (const r of rows) if (past(r.dataset.until)) r.dataset.closed = "1";
  const open = rows.filter((r) => !r.dataset.closed);
  for (const e of $$("[data-all]")) e.textContent = fill(words.all, { matches: open.length });
  const line = $("[data-matched-on]");
  if (line) { const matched = open.filter((r) => r.dataset.matched === line.dataset.matchedOn).length; line.hidden = !matched; line.textContent = fill(words.matched, { matched, checkDate: line.dataset.date }); }

  let shown = STEP, passed = false; // passed: listings with passed deadlines are among the results
  const draw = (results) => {
    main.dataset.view = results ? "results" : "start"; $("#hint").hidden = true;
    if (!results) return;
    // Each word typed must begin a word in the listing, so "ngo" does not find "ongoing". "Grants" also finds "grant".
    const term = q.value.trim(), terms = plain(term).split(" ").filter(Boolean);
    const found = (t) => terms.every((w) => t.includes(` ${w}`) || (w.length > 3 && w.endsWith("s") && t.includes(` ${w.slice(0, -1)} `)));
    const match = rows.filter((r) => found(text.get(r)) && (terms.length || !term)), list = match.filter((r) => passed || !r.dataset.closed), hidden = match.length - list.length;
    // Closed listings last. Then a match in the type or title before one in the small print. Then the Recommended order.
    const weight = new Map(list.map((r) => [r, (r.dataset.closed ? 1e6 : 0) + (found(title.get(r)) ? 0 : 1e4) + +r.dataset.rank]));
    list.sort((a, b) => weight.get(a) - weight.get(b));
    for (const r of rows) r.hidden = true;
    list.forEach((r, i) => { r.hidden = i >= shown; }); body.prepend(...list);
    const values = { first: 1, last: Math.min(shown, list.length), matches: list.length, term, hidden };
    count.textContent = list.length ? fill(term ? words.countFor : words.count, values) : "";
    $("#hidden").hidden = !hidden || !list.length; $("#hidden span").textContent = fill(words.hidden, values);
    $(".results table").hidden = !list.length; $("#more").hidden = shown >= list.length;
    $("#empty").hidden = !!list.length; $("#empty-text").textContent = fill(term && hidden ? words.allPassed : words.nothing, values);
    $("#empty-hidden").hidden = !hidden; $("#empty-hidden p").textContent = fill(words.nothingHidden, values);
  };
  // The address holds the search, so it can be shared and Back works.
  const read = () => { const p = new URLSearchParams(location.search); q.value = p.get("q") ?? ""; passed = p.get("passed") === "show"; shown = STEP; draw(p.has("all") || !!q.value.trim()); };
  const go = () => {
    const term = q.value.trim(), all = !term && passed, p = new URLSearchParams();
    if (term) p.set("q", term); if (all) p.set("all", "1"); if (passed) p.set("passed", "show");
    shown = STEP; history.pushState(null, "", p.size ? `?${p}` : location.pathname); draw(!!term || all);
  };
  q.form.addEventListener("submit", (e) => { e.preventDefault(); passed = false; go(); if (!q.value.trim()) { $("#hint").hidden = false; q.focus(); } });
  for (const b of $$("[data-show-passed]")) b.addEventListener("click", () => { passed = true; go(); count.focus(); });
  $("#more button").addEventListener("click", () => { const next = shown; shown += STEP; draw(true); $$("tr", body)[next]?.querySelector("a").focus(); });
  for (const a of $$('main a[href^="/browse/?"]')) a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); history.pushState(null, "", a.href); read(); scrollTo(0, 0); $("h1").focus(); });
  addEventListener("popstate", read);
  read();
}
