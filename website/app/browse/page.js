import { Cards, Register } from "../../components/listing";
import { CheckNote, Main, Masthead, Section, Themes } from "../../components/parts";
import { formatDate, inOrder, latestCheck, matched, newest, open } from "../../lib/register";
import { say } from "../../lib/words";

export const metadata = { title: say("K-33"), description: say("K-68") };

const everyListing = <a className="link link-action" href="/browse/?all=1" data-all>{say("P-06", { matches: open.length })}</a>;

export default function BrowsePage() {
  const count = open.filter((o) => matched(o) && o.official_check.date === latestCheck).length;
  const date = latestCheck && formatDate(latestCheck).replaceAll(" ", "\u00a0");
  return (
    <>
      <Masthead tag="K-24" current="K-27" />
      <Main data-browse suppressHydrationWarning>
        {/* Before anything is drawn, choose what to show: what is new, or results. */}
        <script data-site="" dangerouslySetInnerHTML={{ __html: 'document.currentScript.parentElement.dataset.view = location.search ? "results" : "start";' }} />
        <div className="wrap">
          <div className="hero hero-search">
            <h1 className="title" tabIndex={-1}>{say("K-113")}</h1>
            <form className="searchbar" role="search" action="/browse/">
              <label>{say("K-07")}<input id="q" name="q" type="search" placeholder={say("K-69")} aria-describedby="hint" /></label>
              <button className="button button-filled">{say("K-70")}</button>
            </form>
            <p className="message" id="hint" role="status" hidden>{say("K-08")}</p>
            {count > 0 && <p className="small" data-matched-on={latestCheck} data-date={date}>{say("P-17", { matched: count, checkDate: date })}</p>}
          </div>
          {newest.length > 0 && <div className="start"><Section heading="P-01" more={everyListing}><Cards list={newest} isNew /></Section></div>}
          <section className="results">
            <h2 className="visually-hidden">{say("K-138")}</h2>
            <noscript><p className="message">{say("P-16")}</p></noscript>
            <div className="results-bar">
              <p className="count" id="count" role="status" tabIndex={-1} />
              <p className="meta" id="hidden"><span /> <button className="button button-plain" type="button" data-show-passed>{say("K-163")}</button></p>
            </div>
            <Register list={inOrder} />
            <div className="empty" id="empty" hidden>
              <p className="subheading" id="empty-text" />
              <div className="stack" id="empty-hidden" hidden><p className="text" /><button className="button" type="button" data-show-passed>{say("K-163")}</button></div>
              <p className="text">{say("K-08")}</p>
              <Themes />
              {everyListing}
            </div>
            <p className="more" id="more"><button className="button" type="button">{say("K-137")}</button></p>
            <CheckNote />
          </section>
        </div>
      </Main>
    </>
  );
}
