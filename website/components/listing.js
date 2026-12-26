// What a listing says about itself, the same way on every page.
import { fitOf } from "../lib/fit.mjs";
import { checkOf, daysLeft, formatDate, hasBegun, isClosed, isDay, isMonth, isPublicListing, searchText } from "../lib/register";
import { copy, fill } from "../lib/copy.mjs";

const TYPES = { grant: "Grant", fellowship: "Fellowship", internship: "Internship", seminar: "Seminar", event: "Event", other: "" };
/** Where it is open to, if the listing says so. */
export const placeOf = (o) => (o.country && o.region ? `${o.region}, ${o.country}` : o.country || copy.places[o.scope] || o.region || null);

export const amountOf = (o) =>
  o.funding_amount == null || o.funding_amount === "" ? { missing: true, value: copy.noAmount }
  : typeof o.funding_amount !== "string" ? { missing: true, value: copy.unclear }
  : { value: o.funding_amount };

export function deadlineOf(o) {
  if (o.rolling) return { missing: true, value: copy.rolling };
  if (!o.deadline) return isClosed(o) ? { missing: true, value: copy.closed } : { missing: true, value: o.status === "upcoming" && !o.opens ? copy.notOpen : copy.noDeadline };
  if (!isDay(o.deadline)) return { missing: true, value: copy.unclear };
  const value = formatDate(o.deadline), days = daysLeft(o);
  if (isClosed(o)) return { value, note: copy.closed };
  // site.js counts these again from the visitor's own date.
  return { value, day: o.deadline, note: days === 0 ? copy.closesToday : days === 1 ? copy.oneDay : fill(copy.days, { n: days }) };
}

/** For what is shown only before a listing opens, and only after. site.js turns them over on the visitor's own date. */
export const before = (o) => ({ "data-opens": o.opens, hidden: hasBegun(o) });
export const after = (o) => ({ "data-opened": o.opens, hidden: !hasBegun(o) });

/** One of the few that the search page shows before a search. */
export function Card({ o, hidden }) {
  const deadline = deadlineOf(o);
  return (
    <li className="card" data-until={o.deadline ?? undefined} hidden={hidden}>
      <a href={`/opportunity/${o.id}/`}>{o.title}</a>
      <p className="quiet">{o.organization}</p>
      <p>{amountOf(o).value}</p>
      <p>{deadline.value}{deadline.note && <span className="quiet" data-day={deadline.day}>{deadline.note}</span>}</p>
    </li>
  );
}

// What matching compares. site.js reads it, and leaves out what is not there.
function matchData(o) {
  const { who, where, not, only, topics, research, team, lead, work } = fitOf(o), some = (list) => list.join("|") || undefined;
  return { "data-who": some(who), "data-where": some(where), "data-not": some(not), "data-only": some(only), "data-topics": some(topics), "data-research": research ? "1" : undefined, "data-team": team || undefined, "data-lead": some(lead), "data-work": work || undefined, "data-region": o.region && o.country ? o.region : undefined, "data-funder": o.organization || undefined, "data-soon": o.opens ?? (o.status === "upcoming" ? "1" : undefined), "data-checked": checkOf(o).date || !isPublicListing(o) ? "1" : undefined };
}

export function Row({ o, search, hidden }) {
  const amount = amountOf(o), deadline = isMonth(o.opens) && !o.deadline && !isClosed(o) ? { missing: true, value: copy.maybeOpen } : deadlineOf(o), { date } = checkOf(o), coming = !!o.opens && !isClosed(o);
  const find = search && { "data-type": o.type, "data-closed": isClosed(o) ? "1" : undefined, "data-text": searchText(o, TYPES[o.type], o.scope !== "unknown" && placeOf(o)), ...(!isClosed(o) && matchData(o)) };
  return (
    <li className="row" data-until={isDay(o.deadline) ? o.deadline : undefined} hidden={hidden} {...find}>
      <div>
        <a href={`/opportunity/${o.id}/`}>{o.title}</a>
        <p className="quiet">{[o.organization, date && fill(copy.checked, { date: formatDate(date) })].filter(Boolean).join(" · ")}</p>
      </div>
      <p className={amount.missing ? "quiet" : undefined}>{amount.value}</p>
      {coming && <p {...before(o)}>{fill(copy.opens, { date: formatDate(o.opens) })}{isDay(o.deadline) && <span className="quiet">{fill(copy.closes, { date: formatDate(o.deadline) })}</span>}</p>}
      <p className={deadline.missing ? "quiet" : undefined} {...(coming ? after(o) : {})}>{deadline.value}{deadline.note && <span className="quiet" data-day={deadline.day}>{deadline.note}</span>}</p>
    </li>
  );
}
