import { WorksWith } from "../components/connect";
import { Row } from "../components/listing";
import { CopyRow, Header, Main } from "../components/parts";
import { copy } from "../lib/copy.mjs";
import { isDay, open, picks } from "../lib/register";

export const metadata = { title: copy.homeTitle, description: copy.lede.join(open.length) };

// The number of listings that have not closed. site.js takes away those whose deadline has passed by the time someone visits.
const Count = () => <span data-count={open.length} data-deadlines={open.map((o) => o.deadline).filter(isDay).sort().join()}>{open.length}</span>;

export default function HomePage() {
  return (
    <>
      <Header />
      <Main>
        <section className="hero">
          <h1>{copy.headline}</h1>
          <p className="lede">{copy.lede[0]}<Count />{copy.lede[1]}</p>
          <CopyRow filled />
          <p className="quiet" id="answered" hidden><strong></strong> {copy.answered}</p>
        </section>
        <WorksWith />
        <section>
          <div className="head"><h2>{copy.comingUp}</h2><a href="/browse/">{copy.searchAll}<Count /></a></div>
          <ul className="rows" role="list" data-show="3">{picks.map((o, i) => <Row key={o.id} o={o} hidden={i > 2} />)}</ul>
        </section>
      </Main>
    </>
  );
}
