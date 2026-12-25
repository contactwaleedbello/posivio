import { Row } from "../../components/listing";
import { Header, Main } from "../../components/parts";
import { copy, fill } from "../../lib/copy.mjs";
import { inOrder, open } from "../../lib/register";

export const metadata = { title: copy.browseTitle, description: copy.lede.join(open.length) };

export default function BrowsePage() {
  return (
    <>
      <Header browsing />
      <Main data-browse>
        <h1>{copy.browseHeading}</h1>
        <form className="search" role="search" action="/browse/">
          <input id="q" name="q" type="search" aria-label={copy.searchLabel} placeholder={copy.searchHint} />
          <button className="button filled">{copy.search}</button>
        </form>
        <div className="head"><p id="count" role="status" tabIndex={-1}>{fill(copy.countOpen, { n: open.length })}</p><button className="plain" id="closed" type="button" hidden /></div>
        <ul className="rows" role="list" id="results">{inOrder.map((o) => <Row key={o.id} o={o} search />)}</ul>
        <button className="button" id="more" type="button" hidden>{copy.more}</button>
      </Main>
    </>
  );
}
