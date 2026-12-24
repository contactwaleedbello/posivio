// How one listing appears: as a card, as a row, and the facts and check state both share.
import { checkOf, daysLeft, describe, formatDate, isClosed, isDay, isPast, isPublicListing, searchText, shorten } from "../lib/register";
import { say } from "../lib/words";
import { Strong } from "./parts";

const TYPES = { grant: "K-119", fellowship: "K-120", seminar: "K-121", event: "K-122", other: "K-123" };
const SCOPES = { global: "K-126", africa: "K-127", thematic: "K-128", country: "K-129" };
export const typeOf = (o) => say(TYPES[o.type]);
// "Scope unknown" is not in the approved words, because the data gained that scope later. It is the label the site already used.
export const scopeOf = (o) => (o.scope === "unknown" ? o.region || "Scope unknown" : o.scope === "country" && o.country ? o.country : say(SCOPES[o.scope]));
export const organisationOf = (o) => o.organization || say("K-157");
export const addressOf = (o) => `/opportunity/${o.id}/`;
const joined = (date) => formatDate(date).replaceAll(" ", "\u00a0");

export const Marker = ({ kind }) => <span className={kind ? `marker marker-${kind}` : "marker"} aria-hidden="true" />;

export function amountOf(o) {
  if (o.funding_amount == null || o.funding_amount === "") return { missing: true, value: say("K-13"), note: say("K-147") };
  if (typeof o.funding_amount !== "string") return { missing: true, value: say("K-156") };
  return { value: o.funding_amount, note: say("K-146") };
}

export function deadlineOf(o) {
  if (o.rolling) return { missing: true, value: say("K-154"), note: say("K-155") };
  if (!o.deadline) return { missing: true, value: say("K-152"), note: say("K-153") };
  if (!isDay(o.deadline)) return { missing: true, value: say("K-156") };
  const value = formatDate(o.deadline), days = daysLeft(o);
  if (isPast(o)) return { value, note: say("K-151") };
  if (isClosed(o)) return { value, note: say("K-175") };
  // site.js counts these again from the visitor's own date.
  return { value, day: o.deadline, note: days === 0 ? say("K-150") : days === 1 ? say("K-149") : say("K-148", { days }) };
}

const quiet = (fact, name = "") => [name, fact.missing && "missing"].filter(Boolean).join(" ") || undefined;

function Facts({ o }) {
  const deadline = deadlineOf(o), amount = amountOf(o);
  return (
    <dl className="facts">
      <div>
        <dt className="meta">{say("K-141")}</dt>
        <dd className={quiet(deadline)}>{deadline.value}</dd>
        <dd className="meta" data-day={deadline.day}>{deadline.note}</dd>
      </div>
      <div>
        <dt className="meta">{say("K-140")}</dt>
        <dd className={quiet(amount)}>{amount.value}</dd>
      </div>
    </dl>
  );
}

function ShortStatus({ o }) {
  const check = checkOf(o);
  const text = { person: () => say("K-158", { checkedDate: joined(check.date) }).split(" — ")[0], system: () => say("P-19", { checkDate: joined(check.date) }) }[check.by]?.() ?? say("P-08");
  return <p className="status"><Marker kind={check.date && "checked"} /><span>{text}</span></p>;
}

export function Card({ o, isNew, spare }) {
  return (
    <article className="card" data-until={o.deadline} hidden={spare}>
      <p className="card-top">
        <span className="tag">{typeOf(o)}</span>
        <span className="meta">{isNew ? say("P-07", { openedDate: formatDate(o.official_check.opened) }) : scopeOf(o)}</span>
      </p>
      <h3 className="subheading"><a className="card-link" href={addressOf(o)}>{o.title}</a></h3>
      <p className="meta">{isNew ? `${organisationOf(o)} · ${scopeOf(o)}` : organisationOf(o)}</p>
      <Facts o={o} />
      <ShortStatus o={o} />
    </article>
  );
}

/** Three cards. The rest wait, hidden, for one of the three to pass its deadline. */
export const Cards = ({ list, isNew }) => <div className="cards" data-show="3">{list.map((o, i) => <Card key={o.id} o={o} isNew={isNew} spare={i > 2} />)}</div>;

function LongStatus({ o }) {
  const check = checkOf(o);
  if (check.by === "unknown") return <p className="status"><Marker /><span>{say("K-16")}</span></p>;
  const text = { person: () => say("K-158", { checkedDate: formatDate(check.date) }), system: () => say("P-18", { checkDate: formatDate(check.date) }) }[check.by]?.() ?? say(o.added_by === "collector" ? "K-160" : "K-159");
  return <p className="status"><Marker kind={check.date && "checked"} /><span><Strong text={text} end=" — " /></span></p>;
}

const Row = ({ o, rank }) => {
  const deadline = deadlineOf(o), amount = amountOf(o);
  return (
    <tr role="row" data-rank={rank} data-type={o.type} data-until={isDay(o.deadline) ? o.deadline : undefined} data-closed={isClosed(o) ? "1" : undefined} data-matched={checkOf(o).by === "system" ? o.official_check.date : undefined} data-text={searchText(o, typeOf(o), scopeOf(o))}>
      <td role="cell" data-label={say("K-139")}>
        <a className="row-title" href={addressOf(o)}>{o.title}</a>
        <p className="kind">{[typeOf(o), scopeOf(o), organisationOf(o)].join(" · ")}</p>
        <p className="row-text">{shorten(describe(o), 120)}</p>
        <LongStatus o={o} />
      </td>
      <td role="cell" data-label={say("K-140")}>
        <span className={quiet(amount, "amount")}>{amount.value}</span>
        <span className="meta">{amount.note}</span>
      </td>
      <td role="cell" data-label={say("K-141")}>
        <span className={quiet(deadline, "date")}>{deadline.value}</span>
        <span className="meta" data-day={deadline.day}>{deadline.note}</span>
      </td>
      <td role="cell" data-label={say("K-142")}>
        <a className="link link-action" href={o.application_link} target="_blank" rel="noopener noreferrer" aria-label={say(isPublicListing(o) ? "K-145" : "K-144", { title: o.title })}>{say("K-143")}</a>
      </td>
    </tr>
  );
};

export const Register = ({ list }) => (
  <table className="register" role="table">
    <caption className="visually-hidden">{say("K-138")}</caption>
    <thead role="rowgroup">
      <tr role="row">{["K-139", "K-140", "K-141", "K-142"].map((id) => <th key={id} role="columnheader" scope="col">{say(id)}</th>)}</tr>
    </thead>
    <tbody role="rowgroup">{list.map((o, i) => <Row key={o.id} o={o} rank={i} />)}</tbody>
  </table>
);
