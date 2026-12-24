import { Amount, CheckBlock, Deadline, Marker, Page, WhatCheckedMeans } from "../../components/parts";
import { listings } from "../../lib/listings";
import { k, linkName, scopeName, typeName } from "../../lib/words";

export const config = { unstable_runtimeJS: false };
export const getStaticPaths = () => ({ paths: listings.map(({ id }) => ({ params: { id } })), fallback: false });
export const getStaticProps = ({ params }) => ({ props: { id: params.id } });

const Part = ({ name, children }) => <section className="record-part"><h2 className="label">{k(name)}</h2>{children}</section>;
const List = ({ of, none }) => (of.length ? <ul>{of.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="text">{k(none)}</p>);
const Fact = ({ name, children, ...rest }) => <div {...rest}><dt className="label">{k(name)}</dt><dd>{children}</dd></div>;

export default function Record({ id }) {
  const o = listings.find((x) => x.id === id);
  // With a date, the status depends on the day of the visit, so a script fills it in and then shows it.
  const status = o.deadline ? ["", ""] : o.status === "closed" ? [k(173), k(175)] : [k(180), k(181)];
  return (
    <Page title={k(34, { title: o.title })} about={o.description || undefined} tagline={24}>
      <nav className="crumbs" aria-label="Breadcrumb"><div className="wrap"><ol>
        <li><a className="link" href="/browse/">{k(166)}</a></li>
        <li><a className="link" href={`/browse/?type=${o.type}`}>{typeName(o)}</a></li>
        <li><span aria-current="page">{o.title}</span></li>
      </ol></div></nav>
      <main id="main" tabIndex={-1}>
        <div className="wrap record">
          <div>
            <div className="record-head">
              <h1 className="title">{o.title}</h1><p className="text">{o.organisation || k(157)}</p>
              <div className="tags"><span className="tag tag-scope">{scopeName(o)}</span><span className="tag">{typeName(o)}</span></div>
              {o.description && <p className="lede">{o.description}</p>}
            </div>
            <Part name={167}><List of={o.eligibility} none={18} /></Part>
            <Part name={63}>{o.tips.length ? o.tips.map((t) => <p className="text tip" key={t}>{t}</p>) : <p className="text">{k(169)}</p>}</Part>
            <Part name={168}><List of={o.themes} none={170} /></Part>
          </div>
          <aside aria-labelledby="facts"><div className="panel">
            <h2 className="label" id="facts">{k(171)}</h2>
            <dl id="record" data-date={o.deadline || undefined} data-state={o.status}>
              <Fact name={140}><Amount of={o} /></Fact>
              <Fact name={141}><Deadline of={o} /></Fact>
              <Fact name={172} id="record-status" hidden={Boolean(o.deadline)}><span>{status[0]}</span><span className="meta">{status[1]}</span></Fact>
              <Fact name={129}><span>{o.country || k(13)}</span>{!o.country && <span className="meta">{k(182)}</span>}</Fact>
            </dl>
            <div className="stack">
              <a className="button button-filled" href={o.link} target="_blank" rel="noopener" aria-label={linkName(o)}>{k(o.toPublicListing ? 183 : 17)}</a>
              {o.toPublicListing && <p className="status"><Marker kind="caution" /><span>{k(184)}</span></p>}
              {o.deadline && <template id="calendar"><a className="link link-action" target="_blank" rel="noopener" aria-label={k(186)}>{k(185)}</a></template>}
              <CheckBlock of={o} />
            </div>
          </div></aside>
        </div>
        <WhatCheckedMeans />
      </main>
    </Page>
  );
}
