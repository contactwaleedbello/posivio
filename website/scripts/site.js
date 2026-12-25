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
addEventListener("click", (e) => { if (e.target.closest?.("[data-official]")) report("official"); });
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
  if (!calm.matches && !pet.closest("#ask")) { pet.classList.add("wait"); const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); feed(); } }, { threshold: 0.8 }); seen.observe(pet); }
  pet.addEventListener("click", feed);
  for (const button of $$("main > section [data-copy]")) button.addEventListener("click", feed);
  const faces = $$(".pet svg, .reply > svg"); let frame;
  addEventListener("pointermove", (e) => { if (calm.matches || frame) return; frame = requestAnimationFrame(() => { frame = 0; for (const f of faces) { const r = f.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * 0.55, far = Math.hypot(x, y) || 1, reach = Math.min(4, far / 20); f.style.setProperty("--x", `${x / far * reach}px`); f.style.setProperty("--y", `${y / far * reach}px`); } }); });
  // A question shows its own answer.
  const chips = $$(".step .chip"), talks = $$(".talk");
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

// Open government grants, which the server reads each day. The page asks for them once someone searches or answers the questions.
// Everyone gets the same file, so asking says nothing about them. Without it, the page still has Posivio's own listings.
const grantRow = (g) => {
  const make = (tag, text, name) => { const e = document.createElement(tag); e.textContent = text; if (name) e.className = name; return e; };
  const { title, link, on, amount, text, ...facts } = g, li = make("li", "", "row"), about = make("div", ""), a = make("a", title);
  const day = make("p", new Date(g.until).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).replace("Sept", "Sep")), n = Math.round((Date.parse(g.until) - Date.parse(today)) / 864e5);
  a.href = link; a.dataset.official = "";
  about.append(a, make("p", [g.funder, on].filter(Boolean).join(" · "), "quiet"));
  day.append(make("span", n === 0 ? words.closesToday : n === 1 ? words.oneDay : fill(words.days, { n }), "quiet"));
  li.append(about, make("p", amount ?? words.noAmount, amount ? "" : "quiet"), day);
  Object.assign(li.dataset, facts, { on, checked: "1", text: `${text} ${title} ${g.funder ?? ""}` }); li.hidden = true;
  return li;
};
let asked;
const addGrants = async () => { const res = await fetch("/more.json"); if (res.ok) $("#results").append(...(await res.json()).filter((g) => !past(g.until)).map(grantRow)); };
const government = () => (asked ??= addGrants().catch(() => {}));

// Five questions, and the listings that fit. The answers stay in this browser, under one name, until someone clears them.
const ask = $("#ask");
if (ask) {
  const YOU = "posivio-you", main = ask.parentElement, list = $("#you"), cards = $(".cards", list), moreFits = $("#you-more"), questions = $$(".q", ask), place = $("select", ask), close = $(".close", ask);
  const of = (question) => $$(".chip", $(`[data-q=${question}]`, ask)), press = (b, on) => b.setAttribute("aria-pressed", on), pressed = (b) => b.getAttribute("aria-pressed") === "true";
  const chosen = (question) => of(question).filter(pressed).map((b) => b.value);
  const answers = () => ({ who: chosen("who")[0] ?? "", place: place.value, topics: chosen("topics").flatMap((t) => t.split("|")), want: chosen("want")[0] ?? "", only: chosen("only") });
  // "I'm a woman" becomes "Women lead it" when an organisation is applying.
  const reword = () => { const theirs = ["nonprofit", "business", "public"].includes(chosen("who")[0]); for (const b of of("only")) b.textContent = theirs ? b.dataset.theirs : b.dataset.mine; };
  // Puts kept answers back on the buttons. What the questions no longer offer is dropped.
  const put = (you) => {
    for (const [question, values] of Object.entries({ who: [you.who], topics: you.topics, want: [you.want], only: you.only })) for (const b of of(question)) press(b, Array.isArray(values) && b.value.split("|").some((v) => values.includes(v)));
    place.value = you.place ?? ""; if (place.selectedIndex < 0) place.value = "";
    reword();
  };
  const listings = () => $$("#results > li").filter((r) => !r.dataset.closed && !past(r.dataset.until)).map((row) => {
    const d = row.dataset, some = (v) => v?.split("|") ?? [];
    return { row, who: some(d.who), where: some(d.where), not: some(d.not), only: some(d.only), topics: some(d.topics), type: d.type, region: d.region, funder: d.funder, end: d.until, soon: !!d.soon, checked: !!d.checked, research: !!d.research, team: d.team, lead: some(d.lead) };
  });

  const card = (m) => {
    const li = document.createElement("li"), why = document.createElement("p"), [org, amount, day] = $$("p", m.l.row).map((p) => p.cloneNode(true));
    li.className = "card"; why.className = "why"; why.textContent = reason(m, words); org.textContent = [m.l.funder, m.l.row.dataset.on].filter(Boolean).join(" · ");
    li.append($("a", m.l.row).cloneNode(true), org, why, amount, day);
    return li;
  };
  let found = [], shown = 0;
  const showMore = (n) => { cards.append(...found.slice(shown, shown + n).map(card)); shown += n; moreFits.hidden = shown >= found.length; };

  // "": nobody has answered. "asking": a question is open. "known": the listings that fit.
  const state = (to) => { main.dataset.you = to; list.hidden = to !== "known"; close.hidden = to !== "asking"; };
  let turn = 0;
  const know = async () => {
    const mine = ++turn;
    told.textContent = ""; written.hidden = true; cards.replaceChildren(); list.classList.add("wait"); state("known");
    await Promise.race([government(), new Promise((ok) => setTimeout(ok, 1500))]); // on a slow line, our own listings will do
    if (mine !== turn) return;
    list.classList.remove("wait");
    found = matches(listings(), { ...answers(), groups: place.selectedOptions[0]?.dataset.in?.split("|") ?? [] }, today);
    shown = 0; cards.replaceChildren(); showMore(3); $("#you-none").hidden = found.length > 0; $("#you-close").hidden = !found.some((m) => m.misses);
  };
  const step = (i) => {
    turn++; government();
    questions.forEach((q, n) => { q.hidden = n !== i; }); state(i ? "asking" : "");
    // A question with one answer moves on by itself, so its button is needed only when someone has come back to it.
    for (const q of questions) if (q.dataset.one) $("[data-next]", q).hidden = !$$(".chip", q).some(pressed);
    $("h2", questions[i]).focus({ preventScroll: true }); ask.scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" });
  };
  const open = () => questions.findIndex((q) => !q.hidden), at = (name) => questions.findIndex((q) => q.dataset.q === name), LAST = at("only");
  let sure = []; // the answers that someone's CV or website gave, once they have said "That's me"
  const next = () => {
    for (let i = open() + 1; i <= LAST; i++) if (!sure.includes(questions[i].dataset.q)) return step(i);
    try { localStorage.setItem(YOU, JSON.stringify(answers())); } catch { /* they last until the page closes */ }
    sure = []; know(); once("matched"); $("h2", list).focus();
  };
  // The character eats each answer.
  const taste = (text) => { const wide = Math.max(64, Math.min(180, text.length * 7.6 + 26)), box = $(".food rect", ask); $(".food text", ask).textContent = text; box.setAttribute("width", wide); box.setAttribute("x", 80 - wide / 2); feed(); };
  for (const b of $$(".chip", ask)) b.addEventListener("click", () => {
    const q = b.closest(".q"), one = !!q.dataset.one, on = one || !pressed(b);
    if (one) for (const other of $$(".chip", q)) press(other, false);
    press(b, on); if (on) taste(b.textContent); reword(); if (one) next();
  });
  // A CV or a website suggests who, where and what for. A CV is read here, and a website on our server, because a browser may not read other sites.
  const using = questions[at("cv")], pick = $("input[type=file]", using), site = $("#site"), says = $("[role=status]", using); let reading = 0;
  const suggest = async (read, food, word) => {
    const mine = ++reading, was = turn, still = () => mine === reading && was === turn; // someone may have moved on
    says.textContent = words.reading; taste(food);
    let found; try { found = await read(); } catch (e) { if (still()) says.textContent = words[e.message] ?? words.cvFailed; return; }
    if (!still()) return;
    if ([found.who, found.place, found.topics.length].filter(Boolean).length < 2) { says.textContent = words.tooLittle; return; }
    put(found); const mineAre = about(); if (!mineAre) return;
    $("#found").textContent = mineAre[0].toUpperCase() + mineAre.slice(1); once(word); step(at("found"));
  };
  $("[data-use]", ask).addEventListener("click", () => { says.textContent = ""; step(at("cv")); });
  $("[data-pick]", using).addEventListener("click", () => pick.click());
  pick.addEventListener("change", () => {
    const [file] = pick.files; pick.value = ""; if (!file) return;
    suggest(async () => { const { wordsIn, guess } = await import("/read/cv.js"); return guess(await wordsIn(file)); }, "CV", "read-cv");
  });
  site.form.addEventListener("submit", (e) => {
    e.preventDefault(); const typed = site.value.trim(); if (!typed) return site.focus();
    suggest(async () => {
      const res = await fetch("/read-site", { method: "POST", body: typed }).catch(() => ({ status: 0 }));
      if (res.status !== 200) throw new Error(res.status === 400 ? "siteOdd" : res.status === 429 ? "siteBusy" : "siteFailed");
      return res.json();
    }, typed.replace(/^https?:\/\/(www\.)?/, "").slice(0, 20), "read-site");
  });
  $("[data-home]", ask).addEventListener("click", () => step(0));
  $("[data-right]", ask).addEventListener("click", () => { const { who, place, topics } = answers(); sure = [who && "who", place && "place", topics.length && "topics"].filter(Boolean); step(0); next(); });
  $("[data-wrong]", ask).addEventListener("click", () => { sure = []; step(1); });
  place.addEventListener("change", () => { if (place.value) taste(place.value); });
  for (const b of $$("[data-next]", ask)) b.addEventListener("click", next);
  for (const b of $$("[data-back]", ask)) b.addEventListener("click", () => step(open() - 1));
  const kept = () => { try { const you = JSON.parse(localStorage.getItem(YOU)); return you && typeof you === "object" ? you : null; } catch { return null; } };
  const forget = () => { sure = []; try { localStorage.removeItem(YOU); } catch { /* it kept nothing */ } put({}); step(0); };
  close.addEventListener("click", () => { sure = []; const you = kept(); if (!you) { put({}); step(0); $("[data-next]", ask).focus(); return; } put(you); know(); $("#change").focus(); });
  // The answers go into the request that the person copies. Where they paste it is up to them.
  const about = () => {
    const labels = (question) => of(question).filter(pressed).map((b) => b.textContent).join(", "), [who, topics, want, only] = ["who", "topics", "want", "only"].map(labels);
    const lines = [[who, place.value && fill(words.aboutPlace, { place: inWords(place.value) })].filter(Boolean).join(", "), topics && fill(words.aboutTopics, { topics }), want && fill(words.aboutWant, { want }), only];
    return lines.filter(Boolean).map((line) => line.replace(/\.?$/, ".")).join(" ");
  };
  const beyond = $("#beyond"), told = $("[role=status]", beyond), written = $("pre", beyond);
  $("button", beyond).addEventListener("click", async () => {
    const mine = about(), text = mine ? `${words.request}\n\n${words.aboutMe} ${mine}` : words.request;
    written.hidden = true; told.textContent = "";
    try { await navigator.clipboard.writeText(text); told.textContent = words.beyondCopied; }
    catch { written.textContent = text; written.hidden = false; told.textContent = words.copyFailed; getSelection().selectAllChildren(written); }
  });
  moreFits.addEventListener("click", () => { const at = shown; showMore(6); $("a", cards.children[at]).focus(); });
  $("#change").addEventListener("click", () => { sure = []; step(1); });
  $("#forget").addEventListener("click", forget);
  const you = kept(); if (you) { put(you); know(); } else state("");
}

// Search: results appear while someone types. Before that, the page shows only a few listings.
const results = $("#results");
if (results) {
  const main = $("[data-view]"), q = $("#q"), clear = $("#clear"), rows = [], count = $("#count"), more = $("#more"), STEP = 10;
  const plain = (text) => ` ${text.toLowerCase().normalize("NFD").replace(/[\p{M}'’]/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const text = new Map(), title = new Map(), order = new Map();
  // Posivio's own listings come first. There are many more government grants.
  const enter = (r) => { if (past(r.dataset.until)) r.dataset.closed = "1"; text.set(r, plain(r.dataset.text)); title.set(r, plain(`${r.dataset.type} ${$("a", r).textContent}`)); order.set(r, rows.push(r) + (r.dataset.on ? 1e6 : 0)); };
  $$("li", results).forEach(enter);
  const small = new Set("a an and any are at by can do find for from i in is me my of on or that the to want what who with".split(" "));
  let every = false, shown = STEP, timer, matched = 0, counted, settled;
  // A search counts once it has settled, not at each letter.
  const settle = () => { clearTimeout(settled); const term = plain(q.value); if (term.length < 4 || term === counted) return; counted = term; report("search"); if (!matched) report("search-none"); };
  // Each word must begin a word in the listing, so "ngo" does not find "ongoing". "Grants" also finds "grant", and "Nigerian" finds "Nigeria".
  const has = (t, w) => t.includes(` ${w}`) || (w.length > 3 && w.endsWith("s") && t.includes(` ${w.slice(0, -1)} `)) || (w.length > 5 && w.endsWith("an") && t.includes(` ${w.slice(0, -1)}`));
  const draw = () => {
    const term = q.value.trim(), typed = plain(term).split(" ").filter(Boolean), kept = typed.filter((w) => !small.has(w)), terms = kept.length ? kept : typed;
    const start = term.length < 2; // one letter matches too much to be useful
    main.dataset.view = start ? "start" : "results"; clear.hidden = !q.value;
    if (!start && !every) { every = true; government().then(() => { $$("li", results).filter((r) => !text.has(r)).forEach(enter); draw(); }); }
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
