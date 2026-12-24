import { Cards, Marker, amountOf, deadlineOf, organisationOf, scopeOf, typeOf } from "../../../components/listing";
import { CheckNote, Main, Masthead, Section, Strong, Text } from "../../../components/parts";
import { all, calendarUrl, checkOf, describe, formatDate, isClosed, isDay, isPast, isPublicListing, sameType, shorten } from "../../../lib/register";
import { say } from "../../../lib/words";

export const dynamicParams = false; // an address that is not in the register gets the not-found page
export const generateStaticParams = () => all.map((o) => ({ id: o.id }));
const find = async (params) => { const { id } = await params; return all.find((o) => o.id === id); };

export async function generateMetadata({ params }) {
  const o = await find(params);
  return { title: say("K-34", { title: o.title }), description: shorten(describe(o), 160) };
}

function statusOf(o) {
  if (isPast(o)) return { value: say("K-173"), note: say("K-174") };
  if (isClosed(o)) return { value: say("K-173"), note: say("K-175") };
  if (o.rolling || !isDay(o.deadline)) return { value: say("K-180"), note: say("K-181") };
  return o.status === "upcoming" ? { value: say("K-176"), note: say("K-177"), state: o.deadline } : { value: say("K-178"), note: say("K-179"), state: o.deadline };
}

const Fact = ({ name, value, note, missing, style = "label", day, state }) => (
  <div data-state={state}>
    <dt className="label label-quiet">{say(name)}</dt>
    <dd>
      <span className={missing ? `${style} missing` : style}>{value}</span>
      {note && <span className="meta" data-day={day}>{note}</span>}
    </dd>
  </div>
);

function CheckBlock({ o }) {
  const check = checkOf(o);
  const text = { person: () => say("K-19", { checkedDate: formatDate(check.date) }), system: () => say("P-20", { checkDate: formatDate(check.date) }), unknown: () => say("K-16") }[check.by]?.() ?? say(o.added_by === "collector" ? "K-188" : "K-187");
  return <div className={check.date ? "check check-done" : "check"}><Marker kind={check.date && "checked"} /><p><Strong text={text} /></p></div>;
}

const Part = ({ heading, items, otherwise }) => (
  <section className="record-part">
    <h2 className="label">{say(heading)}</h2>
    {items?.length ? <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul> : <Text id={otherwise} />}
  </section>
);

const MORE = { grant: "P-11", fellowship: "P-12", seminar: "P-13", event: "P-14", other: "P-15" };

export default async function OpportunityPage({ params }) {
  const o = await find(params);
  const more = sameType(o), elsewhere = isPublicListing(o);
  return (
    <>
      <Masthead tag="K-24" />
      <nav className="crumbs" aria-label="Breadcrumb">
        <div className="wrap">
          <ol>
            <li><a className="link" href="/browse/">{say("K-166")}</a></li>
            <li>{o.type === "other" ? typeOf(o) : <a className="link" href={`/browse/?q=${o.type}`}>{typeOf(o)}</a>}</li>
            <li><span aria-current="page">{o.title}</span></li>
          </ol>
        </div>
      </nav>
      <Main>
        <div className="wrap">
          <div className="record">
            <div className="record-head">
              <div className="tags"><span className="tag tag-scope">{scopeOf(o)}</span><span className="tag">{typeOf(o)}</span></div>
              <h1 className="title">{o.title}</h1>
              <p className="label">{organisationOf(o)}</p>
              <p className="lede">{describe(o)}</p>
            </div>
            <aside aria-labelledby="facts">
              <div className="panel">
                <h2 className="visually-hidden" id="facts">{say("K-171")}</h2>
                <dl>
                  <Fact name="K-141" style="date" {...deadlineOf(o)} />
                  <Fact name="K-140" {...amountOf(o)} />
                  <Fact name="K-172" {...statusOf(o)} />
                  <Fact name="K-129" {...(o.country ? { value: o.country } : { missing: true, value: say("K-13"), note: say("K-182") })} />
                </dl>
                <a className="button button-filled" href={o.application_link} target="_blank" rel="noopener noreferrer" aria-label={say(elsewhere ? "K-145" : "K-144", { title: o.title })}>{say(elsewhere ? "K-183" : "K-17")}</a>
                {elsewhere && <p className="status"><Marker kind="caution" /><span>{say("K-184")}</span></p>}
                {isDay(o.deadline) && !isClosed(o) && <a className="link link-action" data-until={o.deadline} href={calendarUrl(o)} target="_blank" rel="noopener noreferrer" aria-label={say("K-186")}>{say("K-185")}</a>}
                <CheckBlock o={o} />
              </div>
            </aside>
            <div>
              <Part heading="K-167" items={o.eligibility} otherwise="K-18" />
              <Part heading="K-63" items={o.tips} otherwise="K-169" />
              <Part heading="K-168" items={o.theme.map((t) => t[0].toUpperCase() + t.slice(1))} otherwise="K-170" />
            </div>
          </div>
          {more.length > 0 && <Section heading={MORE[o.type]}><Cards list={more} /></Section>}
          <CheckNote />
        </div>
      </Main>
    </>
  );
}
