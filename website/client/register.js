{
  const STEP = 30;
  const table = $("register"), body = table.tBodies[0], field = $("search").elements.q;
  const type = $("type"), scope = $("scope"), order = $("order"), hidePassed = $("hide-passed"), more = $("more");

  // Every listing is already in the page. This reads them once, then only puts the matching ones back.
  const rows = [...body.rows].map((row) => {
    const { place, type, scope, date, closed, words } = row.dataset;
    if (date) row.querySelector("[data-days]").textContent = deadlineNote(date, closed !== undefined);
    return { row, place: Number(place), type, scope, date: date ?? "9999", closed: closed !== undefined || (date && daysLeft(date) < 0), words: ` ${words}` };
  });
  const toWords = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

  const nothing = $("nothing").content.firstElementChild;
  nothing.remove(); // out of its template, so replaceWith below acts only when it is on the page
  const [message, , clearHere] = nothing.children;
  const [passedCount, showPassed] = $("nothing-passed").content.children;
  let term = "", limit = STEP;

  // `announce` is false when the page opens, because nothing has changed yet.
  function show(announce = true) {
    const wanted = toWords(term);
    const found = !term ? rows : rows.filter((r) => wanted.length && wanted.every((w) => r.words.includes(` ${w}`)));
    const matches = found.filter((r) => (!type.value || r.type === type.value) && (!scope.value || r.scope === scope.value));
    const open = matches.filter((r) => !r.closed), passed = matches.length - open.length;
    const list = hidePassed.checked ? open : matches;
    const byPlace = (a, b) => a.place - b.place, byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : byPlace(a, b));
    list.sort((a, b) => Boolean(a.closed) - Boolean(b.closed) || (order.value ? byDate : byPlace)(a, b));

    body.replaceChildren(...list.slice(0, limit).map((r) => r.row));
    more.hidden = list.length <= limit;

    let text = "";
    if (list.length) {
      const values = { first: 1, last: Math.min(limit, list.length), matches: list.length, term };
      text = fill(term ? "K-14" : type.value || scope.value ? "K-136" : "K-12", values);
      if (hidePassed.checked && passed) text += ` · ${fill("K-134", { hidden: passed })}`;
      nothing.replaceWith(table);
      $("count").textContent = text;
    } else {
      // "Every listing has passed" must be true of the whole register, not only of the type or scope chosen.
      const allPassed = term && passed && found.every((r) => r.closed);
      text = message.textContent = fill(allPassed ? "N-03" : term ? "K-11" : "K-15", { term });
      $("count").textContent = "";
      if (passed) {
        passedCount.textContent = fill("K-162", { hidden: passed });
        nothing.append(passedCount, showPassed);
        text += ` ${passedCount.textContent}`;
      } else { passedCount.remove(); showPassed.remove(); }
      table.replaceWith(nothing);
    }
    if (announce) say("status", text);

    // The address keeps the search, so the Back button returns to the same list.
    const address = new URLSearchParams();
    if (term) address.set("q", term);
    if (type.value) address.set("type", type.value);
    if (scope.value) address.set("scope", scope.value);
    if (order.value) address.set("sort", order.value);
    if (!hidePassed.checked) address.set("passed", "show");
    history.replaceState({ limit }, "", `${location.pathname}${String(address) && `?${address}`}${location.hash}`);
    return list;
  }
  const change = () => { limit = STEP; show(); };

  function clear() {
    field.value = term = type.value = scope.value = order.value = "";
    hidePassed.checked = false;
    change();
  }

  $("search").addEventListener("submit", (event) => { event.preventDefault(); field.value = term = field.value.trim(); change(); });
  for (const control of [type, scope, order, hidePassed]) control.addEventListener("change", change);
  $("clear").addEventListener("click", clear);
  // These two buttons go away when they are used, so focus moves to the control that does the same.
  clearHere.addEventListener("click", () => { clear(); $("clear").focus(); });
  showPassed.addEventListener("click", () => { hidePassed.checked = false; change(); hidePassed.focus(); });
  more.firstElementChild.addEventListener("click", () => { const next = limit; limit += STEP; show()[next].row.querySelector(".row-title").focus(); });

  const asked = new URLSearchParams(location.search);
  const choose = (menu, value) => { if ([...menu.options].some((o) => o.value === value)) menu.value = value; };
  field.value = term = (asked.get("q") ?? "").trim();
  choose(type, asked.get("type"));
  choose(scope, asked.get("scope"));
  choose(order, asked.get("sort"));
  hidePassed.checked = asked.get("passed") !== "show";
  limit = Math.max(STEP, Number(history.state?.limit) || 0);
  show(false);
}
