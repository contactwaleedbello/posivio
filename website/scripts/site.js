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

// Counting: one word goes to our own server, never who it is or what they typed. The browser keeps the day of the last visit,
// so someone who comes back is counted as that. Nobody is counted who has said no here or in their browser, and no robot is.
const KEY = "posivio-visits", refused = navigator.globalPrivacyControl || navigator.doNotTrack === "1";
const note = () => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return null; } }; // null: this browser keeps nothing
const keep = (value) => { try { localStorage.setItem(KEY, JSON.stringify(value)); } catch { /* it keeps nothing */ } };
const report = (word) => { if (!refused && !navigator.webdriver && !note()?.off) navigator.sendBeacon?.("/count", word); };
// Once for each browser on each day, so ten clicks by one person are not ten people.
const once = (word) => { const n = note(); if (n?.done?.includes(word)) return; if (n && !n.off && !refused) keep({ ...n, done: [...(n.done ?? []), word] }); report(word); };
const visit = () => {
  const n = note();
  if (!n || n.off || refused || n.last === today) return;
  keep({ last: today, back: n.back || !!n.last, done: [] });
  report("visit");
  if (!n.last) report("new"); else if (!n.back) report("returned");
};
visit();
for (const a of $$("[data-official]")) a.addEventListener("click", () => report("official"));
const choice = $("#counting");
if (choice) {
  const button = $("button", choice), show = () => { const off = note()?.off; $("p", choice).textContent = refused ? words.notCountedAsked : off ? words.notCounted : words.counted; button.textContent = off ? words.startCounting : words.stopCounting; button.hidden = refused; };
  button.addEventListener("click", () => { if (note()?.off) { keep({ last: today, back: true }); } else keep({ off: true }); show(); });
  show();
}

// Each day on a chart says its number: under a pointer, after a tap, or with the arrow keys.
for (const plot of $$(".plot")) {
  const days = $$("i", plot), tip = $(".tip", plot.parentElement); let at = -1;
  const point = (i) => {
    days[at]?.classList.remove("on"); at = i; tip.replaceChildren();
    const day = days[i]; if (!day) return;
    day.classList.add("on");
    const n = document.createElement("strong"); n.textContent = day.dataset.n; tip.append(n, ` ${day.dataset.on}`);
    const half = tip.offsetWidth / 2; tip.style.left = `${Math.max(0, Math.min(plot.offsetWidth - 2 * half, day.offsetLeft + day.offsetWidth / 2 - half))}px`;
  };
  const under = (e) => { const r = plot.getBoundingClientRect(); point(Math.max(0, Math.min(days.length - 1, Math.floor((e.clientX - r.left) / r.width * days.length)))); };
  plot.addEventListener("pointermove", under); plot.addEventListener("pointerdown", under);
  plot.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") point(-1); });
  plot.addEventListener("focus", () => { if (at < 0) point(days.length - 1); }); plot.addEventListener("blur", () => point(-1));
  plot.addEventListener("keydown", (e) => { const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: days.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); point(Math.max(0, Math.min(days.length - 1, to))); });
}

// A copy button says Copied only once the browser has confirmed it. If it cannot copy, it selects the link instead.
const copyFrom = async (box) => {
  const button = $("[data-copy]", box), code = $("code", box), status = $("[role=status]", box), label = button.dataset.label ??= button.textContent;
  status.textContent = "";
  try { await navigator.clipboard.writeText(code.textContent); button.textContent = words.copied; status.textContent = words.copied; status.className = "hush"; setTimeout(() => { button.textContent = label; status.textContent = ""; }, 2000); return true; }
  catch { status.className = ""; status.textContent = words.copyFailed; const range = document.createRange(); range.selectNodeContents(code); getSelection().removeAllRanges(); getSelection().addRange(range); }
};
for (const button of $$("[data-copy]")) button.addEventListener("click", async () => { if (await copyFrom(button.closest(".copy"))) once(button.closest("#claude-code") ? "open:claude-code" : "copy"); });

// How it works. The character waits for the link, and eats it when it comes into view, when someone copies the link, or when it is poked.
const calm = matchMedia("(prefers-reduced-motion: reduce)"), pet = $(".pet");
const again = (e, name) => { e.classList.remove(name); if (calm.matches) return; void e.offsetWidth; e.classList.add(name); };
const feed = () => { if (!pet) return; pet.classList.remove("wait"); again(pet, "eat"); };
if (pet) {
  if (!calm.matches) { pet.classList.add("wait"); const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); feed(); } }, { threshold: 0.8 }); seen.observe(pet); }
  pet.addEventListener("click", feed);
  for (const button of $$("main > section [data-copy]")) button.addEventListener("click", feed);
  const faces = $$(".pet svg, .reply > svg"); let frame;
  addEventListener("pointermove", (e) => { if (calm.matches || frame) return; frame = requestAnimationFrame(() => { frame = 0; for (const f of faces) { const r = f.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * 0.55, far = Math.hypot(x, y) || 1, reach = Math.min(4, far / 20); f.style.setProperty("--x", `${x / far * reach}px`); f.style.setProperty("--y", `${y / far * reach}px`); } }); });
  // A question shows its own answer.
  const chips = $$(".chip"), talks = $$(".talk");
  chips.forEach((chip, i) => chip.addEventListener("click", () => { chips.forEach((c, n) => c.setAttribute("aria-pressed", n === i)); talks.forEach((t, n) => t.classList.toggle("on", n === i)); again(talks[i], "fresh"); }));
}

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
for (const a of $$("dialog a.filled")) a.addEventListener("click", () => once(`open:${a.closest("dialog").id}`));
for (const a of $$("[data-carry]")) a.addEventListener("click", () => copyFrom($(".copy", a.closest("dialog")))); // the link goes with the visitor
const named = () => location.hash.length > 1 && show(location.hash.slice(1));
addEventListener("hashchange", named); named();

// Search: results appear while someone types. Before that, the page shows only a few new listings.
const results = $("#results");
if (results) {
  const main = $("[data-view]"), q = $("#q"), clear = $("#clear"), rows = $$("li", results), count = $("#count"), more = $("#more"), STEP = 10;
  const plain = (text) => ` ${text.toLowerCase().normalize("NFD").replace(/[\p{M}'’]/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const text = new Map(rows.map((r) => [r, plain(r.dataset.text)])), title = new Map(rows.map((r) => [r, plain(`${r.dataset.type} ${$("a", r).textContent}`)])), order = new Map(rows.map((r, i) => [r, i]));
  const small = new Set("a an and any are at by can do find for from i in is me my of on or that the to want what who with".split(" "));
  for (const r of rows) if (past(r.dataset.until)) r.dataset.closed = "1";
  let shown = STEP, timer, matched = 0, counted, settled;
  // A search counts once it has settled, not at each letter.
  const settle = () => { clearTimeout(settled); const term = plain(q.value); if (term.length < 4 || term === counted) return; counted = term; report("search"); if (!matched) report("search-none"); };
  // Each word must begin a word in the listing, so "ngo" does not find "ongoing". "Grants" also finds "grant", and "Nigerian" finds "Nigeria".
  const has = (t, w) => t.includes(` ${w}`) || (w.length > 3 && w.endsWith("s") && t.includes(` ${w.slice(0, -1)} `)) || (w.length > 5 && w.endsWith("an") && t.includes(` ${w.slice(0, -1)}`));
  const draw = () => {
    const term = q.value.trim(), typed = plain(term).split(" ").filter(Boolean), kept = typed.filter((w) => !small.has(w)), terms = kept.length ? kept : typed;
    const start = term.length < 2; // one letter matches too much to be useful
    main.dataset.view = start ? "start" : "results"; clear.hidden = !q.value;
    if (start) { count.textContent = ""; more.hidden = true; return; }
    const hits = new Map(rows.map((r) => [r, terms.filter((w) => has(text.get(r), w)).length])), live = rows.filter((r) => !r.dataset.closed), best = Math.max(0, ...live.map((r) => hits.get(r)));
    const whole = rows.filter((r) => terms.length && hits.get(r) === terms.length), open = whole.filter((r) => !r.dataset.closed);
    // Every word first. Then listings that have closed, and say so. Then whatever matches the most words.
    const list = open.length ? open : whole.length ? whole : best ? live.filter((r) => hits.get(r) === best) : [];
    // A match in the title comes before one in the small print.
    const weight = new Map(list.map((r) => [r, order.get(r) - 1e4 * terms.filter((w) => has(title.get(r), w)).length])); list.sort((a, b) => weight.get(a) - weight.get(b));
    for (const r of rows) r.hidden = true;
    list.forEach((r, i) => { r.hidden = i >= shown; }); results.prepend(...list);
    count.textContent = fill(open.length === 1 ? words.countOne : open.length ? words.countOpen : whole.length ? words.countNone : best ? words.countClosest : words.countNothing, { n: open.length, term });
    more.hidden = shown >= list.length; matched = whole.length;
  };
  // The address holds the search, so it can be shared, and Back works.
  const read = () => { q.value = new URLSearchParams(location.search).get("q") ?? ""; shown = STEP; draw(); };
  const search = () => {
    clearTimeout(timer); shown = STEP; draw();
    const term = q.value.trim(), next = term.length < 2 ? location.pathname : `?${new URLSearchParams({ q: term })}`, was = new URLSearchParams(location.search).get("q");
    clearTimeout(settled); settled = setTimeout(settle, 1500);
    if (next !== (location.search || location.pathname)) history[was ? "replaceState" : "pushState"](null, "", next);
  };
  q.addEventListener("input", () => { clear.hidden = !q.value; clearTimeout(timer); timer = setTimeout(search, 120); });
  q.form.addEventListener("submit", (e) => { e.preventDefault(); search(); if (matchMedia("(pointer: coarse)").matches) q.blur(); }); // puts a phone's keyboard away
  clear.addEventListener("click", () => { q.value = ""; search(); q.focus(); });
  more.addEventListener("click", () => { const next = shown; shown += STEP; draw(); $$("li", results)[next]?.querySelector("a").focus(); });
  addEventListener("pagehide", () => { if (settled) settle(); });
  addEventListener("popstate", read);
  read();
  if (!q.value && matchMedia("(pointer: fine)").matches) q.focus();
}
