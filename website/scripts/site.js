// What the pages do when they are used. The layout puts this inside every page and fills in `words`.
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, name) => values[name]);

// Deadlines, from the visitor's own date, so an old build cannot show a stale count or a closed grant as open.
const now = new Date(), today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const past = (day) => !!day && day < today;
for (const e of $$("[data-day]")) {
  const n = Math.round((Date.parse(e.dataset.day) - Date.parse(today)) / 864e5);
  e.textContent = n < 0 ? words.closed : n === 0 ? words.closesToday : n === 1 ? words.oneDay : fill(words.days, { n });
}
for (const e of $$("[data-count]")) e.textContent = e.dataset.count - e.dataset.deadlines.split(",").filter(past).length;
for (const e of $$("a[data-until]")) e.hidden = past(e.dataset.until);
for (const list of $$("[data-show]")) { let shown = 0; for (const e of list.children) e.hidden = past(e.dataset.until) || ++shown > +list.dataset.show; }

// A copy button says Copied only once the browser has confirmed it. If it cannot copy, it selects the link instead.
const copyFrom = async (box) => {
  const button = $("[data-copy]", box), code = $("code", box), status = $("[role=status]", box), label = button.dataset.label ??= button.textContent;
  status.textContent = "";
  try { await navigator.clipboard.writeText(code.textContent); button.textContent = words.copied; status.textContent = words.copied; status.className = "hush"; setTimeout(() => { button.textContent = label; status.textContent = ""; }, 2000); }
  catch { status.className = ""; status.textContent = words.copyFailed; const range = document.createRange(); range.selectNodeContents(code); getSelection().removeAllRanges(); getSelection().addRange(range); }
};
for (const button of $$("[data-copy]")) button.addEventListener("click", () => copyFrom(button.closest(".copy")));

// A logo opens its window. The address remembers which, so /#chatgpt can be shared.
const show = (id) => { const w = document.getElementById(id); if (w?.tagName !== "DIALOG" || w.open) return; w.showModal(); $(".filled", w).focus(); };
for (const a of $$("[data-window]")) {
  a.setAttribute("role", "button"); a.setAttribute("aria-haspopup", "dialog"); a.removeAttribute("target");
  a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(a.dataset.window); });
  a.addEventListener("keydown", (e) => { if (e.key === " ") { e.preventDefault(); a.click(); } });
}
for (const w of $$("dialog")) {
  $("[data-close]", w).addEventListener("click", () => w.close());
  w.addEventListener("click", (e) => { if (e.target === w) { const r = w.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) w.close(); } });
  w.addEventListener("close", () => { if (location.hash === `#${w.id}`) history.replaceState(null, "", location.pathname); });
}
for (const a of $$("[data-carry]")) a.addEventListener("click", () => copyFrom($(".copy", a.closest("dialog")))); // the link goes with the visitor
const named = () => location.hash.length > 1 && show(location.hash.slice(1));
addEventListener("hashchange", named); named();

// Browse: every open listing, narrowed by a search.
const results = $("#results");
if (results) {
  const q = $("#q"), rows = $$("li", results), count = $("#count"), more = $("#more"), toggle = $("#closed"), STEP = 30;
  const plain = (text) => ` ${text.toLowerCase().normalize("NFD").replace(/[\p{M}'’]/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const text = new Map(rows.map((r) => [r, plain(r.dataset.text)])), title = new Map(rows.map((r) => [r, plain(`${r.dataset.type} ${$("a", r).textContent}`)])), order = new Map(rows.map((r, i) => [r, i]));
  for (const r of rows) if (past(r.dataset.until)) r.dataset.closed = "1";
  let shown = STEP, withClosed = false;
  const draw = () => {
    // Each word typed must begin a word in the listing, so "ngo" does not find "ongoing". "Grants" also finds "grant".
    const term = q.value.trim(), terms = plain(term).split(" ").filter(Boolean);
    const found = (t) => terms.every((w) => t.includes(` ${w}`) || (w.length > 3 && w.endsWith("s") && t.includes(` ${w.slice(0, -1)} `)));
    const match = rows.filter((r) => found(text.get(r)) && (terms.length || !term)), open = match.filter((r) => !r.dataset.closed), closed = match.length - open.length;
    const list = withClosed || !open.length ? match : open; // when everything that matches has closed, show it and say so
    // Closed listings last. Then a match in the title before one in the small print.
    const weight = new Map(list.map((r) => [r, (r.dataset.closed ? 1e6 : 0) + (found(title.get(r)) ? 0 : 1e4) + order.get(r)]));
    list.sort((a, b) => weight.get(a) - weight.get(b));
    for (const r of rows) r.hidden = true;
    list.forEach((r, i) => { r.hidden = i >= shown; }); results.prepend(...list);
    count.textContent = fill(open.length === 1 ? words.countOne : open.length ? words.countOpen : match.length ? words.countNone : words.countNothing, { n: open.length, term });
    toggle.hidden = !closed || list.length > open.length; toggle.textContent = fill(words.showClosed, { n: closed });
    more.hidden = shown >= list.length;
  };
  // The address holds the search, so it can be shared and Back works.
  const read = () => { q.value = new URLSearchParams(location.search).get("q") ?? ""; shown = STEP; withClosed = false; draw(); };
  q.form.addEventListener("submit", (e) => { e.preventDefault(); const term = q.value.trim(); history.pushState(null, "", term ? `?${new URLSearchParams({ q: term })}` : location.pathname); shown = STEP; withClosed = false; draw(); });
  toggle.addEventListener("click", () => { withClosed = true; draw(); count.focus(); });
  more.addEventListener("click", () => { const next = shown; shown += STEP; draw(); $$("li", results)[next]?.querySelector("a").focus(); });
  addEventListener("popstate", read);
  read();
}
