// The parts of the design system (project/design/system), as React components. The class names and markup
// follow its sample pages. No part holds a sentence of its own: k() and raw() fetch the approved words.
import Head from "next/head";
import { LINK, REPO, k, linkName, scopeName, typeName } from "../lib/words";
import { formatDate } from "../lib/listings";

export const Marker = ({ kind }) => <span className={`marker${kind ? ` marker-${kind}` : ""}`} aria-hidden="true" />;

// Makes the opening of a sentence bold, up to and including the text that `end` matches.
const Bold = ({ text, end }) => { const i = text.search(end) + 1; return i ? <><strong>{text.slice(0, i)}</strong>{text.slice(i)}</> : text; };
export const Lead = ({ text }) => <Bold text={text} end={/\.(?=\s)/} />;
const State = ({ text }) => <Bold text={text} end={/\S(?= — )/} />;

export function Page({ title, about, tagline, now, children }) {
  const nav = [["/#how", 25], ["/install/", 26], ["/browse/", 27]];
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {about && <meta name="description" content={about} />}
        {/* No icon has been approved. This stops browsers asking for one. */}
        <link rel="icon" href="data:," />
      </Head>
      <a className="skip" href="#main">{k(21)}</a>
      <header className="masthead"><div className="wrap">
        <a className="wordmark" href="/"><b>{k(22)}</b><span className="label label-quiet">{k(tagline)}</span></a>
        <nav aria-label="Main">
          {nav.map(([to, n]) => <a key={n} href={to} aria-current={n === now ? "page" : undefined}>{k(n)}</a>)}
          <a href={REPO} target="_blank" rel="noopener" aria-label={k(29)}>{k(28)}</a>
        </nav>
      </div></header>
      {children}
      <footer className="footer"><div className="wrap"><p className="small">{k(30)}</p></div></footer>
      {/* Scripts write here so a screen reader hears what has changed. */}
      <p className="visually-hidden" role="status" id="status" />
      <p className="visually-hidden" role="alert" id="alert" />
    </>
  );
}

export const CopyRow = ({ hideLabel, children }) => (
  <div className="copy-block">
    <p className={hideLabel ? "visually-hidden" : "label label-quiet"} id="link-label">{k(39)}</p>
    <div className="copy-row"><code aria-labelledby="link-label">{LINK}</code><button className="button button-filled" type="button" data-copy="">{k(1)}</button></div>
    {children}
  </div>
);

export const CodeBlock = ({ name, code, button }) => (
  <div className="code-block">
    <pre tabIndex={0} role="region" aria-label={name}><code>{code}</code></pre>
    <button className="button" type="button" data-copy="">{k(button)}</button>
  </div>
);

export function Fallback() {
  const [first, second] = k(42).split(/(?<=there\.) /);
  return <p className="small">{first} <a href="/browse/">{second}</a></p>;
}

export const Search = ({ id, children }) => (
  <form className="field" role="search" action="/browse/" id={id}>
    <label htmlFor={`${id}-term`}>{k(7)}</label>
    <div className="field-row"><input id={`${id}-term`} name="q" type="search" placeholder={k(69)} autoComplete="off" /><button className="button">{k(70)}</button></div>
    {children}
  </form>
);

export const Band = ({ first, second }) => <div className="band"><div className="wrap"><p className="small">{first}</p><p className="small">{second}</p></div></div>;
export const WhatCheckedMeans = () => <Band first={<Lead text={k(165)} />} second={k(65)} />;

const amount = (o) => (o.amount ? [o.amount, k(o.wholeProgramme ? "N-02" : 146)] : o.amount === null ? [k(13), k(147)] : [k(156)]);
export const Amount = ({ of }) => { const [value, note] = amount(of); return <><span className="amount">{value}</span>{note && <span className="meta">{note}</span>}</>; };

// The number of days depends on the day of the visit, so a script writes it. Without scripts only the date shows.
export function Deadline({ of: o }) {
  if (o.deadline) return <><span className="date">{formatDate(o.deadline)}</span><span className="meta" data-days="" /></>;
  if (o.deadline === false) return <span className="date">{k(156)}</span>;
  if (o.status === "closed") return <><span className="date">{k(152)}</span><span className="meta">{k(175)}</span></>;
  if (o.rolling) return <><p className="status"><Marker kind="caution" /><span className="date">{k(154)}</span></p><span className="meta">{k(155)}</span></>;
  return <><span className="date">{k(152)}</span><span className="meta">{k(153)}</span></>;
}

export function CheckLine({ of: o }) {
  if (o.check.state === "unknown") return <p className="status"><Marker /><span><State text={k(16)} /></span></p>;
  if (o.check.state === "checked") return <p className="status"><Marker kind="checked" /><span><State text={k(158, { checkedDate: o.check.date })} /></span></p>;
  return <p className="status"><Marker /><span><State text={k(o.byHand ? 159 : 160)} /></span></p>;
}

export function CheckBlock({ of: o }) {
  if (o.check.state === "checked") return <div className="check check-done"><Marker kind="checked" /><p><Lead text={k(19, { checkedDate: o.check.date })} /></p></div>;
  return <div className="check"><Marker /><p>{o.check.state === "unknown" ? <State text={k(16)} /> : <Lead text={k(o.byHand ? 187 : 188)} />}</p></div>;
}

export const Row = ({ of: o, place }) => (
  <tr role="row" data-place={place} data-type={o.type} data-scope={o.scope} data-date={o.deadline || undefined} data-closed={o.status === "closed" ? "" : undefined} data-words={o.words}>
    <td role="cell" data-label={k(139)}>
      <p className="kind">{typeName(o)} · {scopeName(o)}</p>
      <a className="row-title" href={`/opportunity/${o.id}/`}>{o.title}</a>
      <span className="meta">{o.organisation || k(157)}</span>
      {o.summary && <p className="row-text">{o.summary}</p>}
      <CheckLine of={o} />
    </td>
    <td role="cell" data-label={k(140)}><Amount of={o} /></td>
    <td role="cell" data-label={k(141)}><Deadline of={o} /></td>
    <td role="cell" data-label={k(142)}><a className="link link-action" href={o.link} target="_blank" rel="noopener" aria-label={linkName(o)}>{k(143)}</a></td>
  </tr>
);
