{
  const { date, state } = $("record").dataset;
  if (date) {
    const passed = daysLeft(date) < 0, closed = state === "closed";
    $("record").querySelector("[data-days]").textContent = deadlineNote(date, closed);

    const [name, note] = $("record-status").querySelectorAll("dd span");
    const [a, b] = passed ? ["K-173", "K-174"] : closed ? ["K-173", "K-175"] : state === "upcoming" ? ["K-176", "K-177"] : ["K-178", "K-179"];
    name.textContent = fill(a);
    note.textContent = fill(b);
    $("record-status").hidden = false;

    if (!passed && !closed) {
      const link = $("calendar").content.firstElementChild, day = (d) => d.toISOString().slice(0, 10).replaceAll("-", "");
      const from = new Date(date), to = new Date(from.getTime() + 864e5);
      link.href = `https://calendar.google.com/calendar/render?${new URLSearchParams({
        action: "TEMPLATE", text: document.querySelector("h1").textContent, dates: `${day(from)}/${day(to)}`, details: `${fill("K-65")}\n${location.href.split("#")[0]}`,
      })}`;
      $("calendar").replaceWith(link);
    }
  }
}
