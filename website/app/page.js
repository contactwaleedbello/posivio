import { WorksWith } from "../components/connect";
import { HowItWorks } from "../components/how";
import { CopyRow, Header, Live, Main } from "../components/parts";
import { copy } from "../lib/copy.mjs";
import { isDay, open } from "../lib/register";

const deadlines = open.map((o) => o.deadline).filter(isDay).sort().join();
export const metadata = { title: copy.homeTitle, description: copy.lede.join(open.length) };

export default function HomePage() {
  return (
    <>
      <Header />
      <Main>
        <section className="hero">
          <h1>{copy.headline}</h1>
          <p className="lede">{copy.lede[0]}<span data-count={open.length} data-deadlines={deadlines}>{open.length}</span>{copy.lede[1]}</p>
          <CopyRow filled />
        </section>
        <WorksWith />
        <Live />
        <HowItWorks />
      </Main>
    </>
  );
}
