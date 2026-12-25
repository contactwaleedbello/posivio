import { Card, Row } from "../../components/listing";
import { Match } from "../../components/match";
import { Header, Main } from "../../components/parts";
import { copy } from "../../lib/copy.mjs";
import { inOrder, newest, open } from "../../lib/register";

export const metadata = { title: copy.searchTitle, description: copy.lede.join(open.length) };

export default function SearchPage() {
  return (
    <>
      <Header at="/browse/" />
      <Main data-view="start" suppressHydrationWarning>
        {/* Choose what to show before anything is drawn: results, listings for someone who has answered the questions, or a few new ones. */}
        <script data-site="" dangerouslySetInnerHTML={{ __html: '{ const main = document.currentScript.parentElement; if (location.search) main.dataset.view = "results"; try { if (localStorage.getItem("posivio-you")) main.dataset.you = "known"; } catch {} }' }} />
        <h1>{copy.searchHeading}</h1>
        <form className="search" role="search" action="/browse/">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7" /><path d="m16 16 5 5" /></svg>
          <input id="q" name="q" type="search" enterKeyHint="search" autoComplete="off" aria-label={copy.searchLabel} placeholder={copy.searchHint} />
          <button className="close" id="clear" type="button" aria-label={copy.clear} hidden><span aria-hidden="true">×</span></button>
        </form>
        <p id="count" role="status" />
        <Match />
        <section className="start fresh"><h2>{copy.fresh}</h2><ul className="cards" role="list" data-show="3">{newest.map((o, i) => <Card key={o.id} o={o} hidden={i > 2} />)}</ul></section>
        <div className="results">
          <ul className="rows" role="list" id="results">{inOrder.map((o) => <Row key={o.id} o={o} search />)}</ul>
          <button className="button" id="more" type="button" hidden>{copy.more}</button>
        </div>
      </Main>
    </>
  );
}
