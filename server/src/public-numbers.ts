import { ASSISTANTS, type Numbers } from "./numbers.js";
import { downloads, NAMES, row, table } from "./numbers-page.js";

type Count = (name: string) => number;
const found = (count: Count, name: string) => Math.max(0, count(name) - count(`${name}-none`)); // a search that found nothing was not answered
const byAssistant = (count: Count) => found(count, "answer:search") + found(count, "answer:match");

/** What everyone can see. The homepage shows each total on a card, and /numbers/ shows each one day by day. */
const SHOWN: { label: string; of: (count: Count) => number }[] = [
  { label: "Visitors", of: (count) => count("new") },
  { label: "Links copied", of: (count) => count("copy") + count("open") }, // a button that opens an assistant takes the link with it
  { label: "Searches answered", of: (count) => found(count, "search") + byAssistant(count) },
  { label: "Assistants connected", of: (count) => count("connect") },
];

const DAYS = 30;
const say = (n: number) => n.toLocaleString("en-GB");
const date = (ago: number) => new Date(Date.now() - ago * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).replace("Sept", "Sep");
const total = (numbers: Numbers, days = Infinity): Count => (name) => numbers.total(name, days);

/** The top of a chart: the next round number, and never under 5, so one visit does not look like a crowd. */
function top(most: number): number {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(most || 1)));
  return Math.max(5, [1, 2, 3, 4, 5, 6, 8, 10].map((n) => n * step).find((n) => n >= most)!);
}

/** The homepage's cards. A number that is still 0 has no card, and with no cards there is no section. */
export function cards(numbers: Numbers): string {
  const items = SHOWN.map(({ label, of }) => ({ label, n: of(total(numbers)) })).filter(({ n }) => n > 0);
  if (!items.length) return "";
  return `<section aria-labelledby="so-far"><div class="head"><h2 id="so-far">So far</h2><a href="/numbers/">See the details</a></div><ul class="stats" role="list">${items.map(({ label, n }) => `<li class="stat"><strong>${say(n)}</strong> ${label}</li>`).join("")}</ul></section>`;
}

/** Everything under the heading of /numbers/: a chart for each number, then a table. */
export async function details(numbers: Numbers): Promise<string> {
  const files = await downloads();
  const days = Array.from({ length: DAYS }, (_, i) => DAYS - 1 - i); // the oldest first
  const daily = SHOWN.map(({ of }) => days.map((ago) => of((name) => numbers.on(ago, name))));
  const charts = SHOWN.map(({ label, of }, i) => {
    const most = Math.max(...daily[i]), end = top(most), when = days[daily[i].lastIndexOf(most)];
    const bars = daily[i].map((n, d) => `<i data-n="${say(n)}" data-on="${days[d] ? `on ${date(days[d])}` : "today"}">${n ? `<b style="height:${Math.round((n / end) * 1000) / 10}%"></b>` : ""}</i>`).join("");
    const summary = most ? `The most in one day was ${say(most)}, ${when ? `on ${date(when)}` : "today"}.` : "None yet.";
    return `<li class="stat"><h2>${label}</h2><strong>${say(of(total(numbers)))}</strong><div class="chart"><p class="tip" role="status"></p><span class="top" aria-hidden="true">${say(end)}</span><div class="plot" role="img" tabindex="0" aria-label="${label}, each day for ${DAYS} days. ${summary}">${bars}</div><p class="ends" aria-hidden="true"><span>${date(DAYS - 1)}</span><span>Today</span></p></div></li>`;
  }).join("");

  const all = (label: string, of: (count: Count) => number, inner = false) => row(label, (d) => of(total(numbers, d)), inner);
  const only = (label: string, name: string) => (numbers.total(name) ? all(label, (count) => count(name), true) : "");
  const [visitors, links, searches, connected] = SHOWN;
  const rows = [
    all(visitors.label, visitors.of),
    all("Came back another day", (count) => count("returned")),
    all(links.label, links.of),
    only("Copy button", "copy"),
    ...ASSISTANTS.map((id) => only(`For ${NAMES[id]}`, `open:${id}`)),
    all(searches.label, searches.of),
    all("On this website", (count) => found(count, "search"), true),
    all("Through an assistant", byAssistant, true),
    all(connected.label, connected.of),
    ...[...ASSISTANTS, "other"].map((id) => only(NAMES[id], `connect:${id}`)),
    files === undefined ? "" : `<tr><th scope="row">Claude Desktop downloads</th><td colspan="4">${say(files)}</td></tr>`,
  ].join("");
  const byDay = [...days].reverse().map((ago) => `<tr><th scope="row">${ago ? date(ago) : "Today"}</th>${daily.map((n) => `<td>${say(n[DAYS - 1 - ago])}</td>`).join("")}</tr>`).join("");

  return `<ul class="stats charts" role="list">${charts}</ul>
<section>${table("In detail", rows)}
<details><summary>Day by day</summary><div class="wide" tabindex="0" role="region" aria-label="Day by day"><table><thead><tr><td></td>${SHOWN.map(({ label }) => `<th scope="col">${label}</th>`).join("")}</tr></thead><tbody>${byDay}</tbody></table></div></details>
<p class="quiet">Counting began on ${new Date(numbers.since).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}. A visitor is one browser, so a phone and a laptop count as two. An assistant that connects again counts again.</p></section>`;
}
