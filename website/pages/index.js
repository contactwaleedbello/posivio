import { Band, CopyRow, Fallback, Lead, Page, Search } from "../components/parts";
import { k } from "../lib/words";

export const config = { unstable_runtimeJS: false };

const steps = [[43, 44], [45, 46], [47, 48]], tools = [[59, 60], [61, 62], [63, 64]];
const assistants = [["claude", 50], ["chatgpt", 51], ["gemini", 52], ["claude-code", 53], ["cursor", 54]];
const themes = [72, 73, 74, 75, 76, 77];

export default function Home() {
  return (
    <Page title={k(31)} about={k(38)} tagline={23}>
      <main id="main" tabIndex={-1}>
        <section className="hero"><div className="wrap wrap-column">
          <p className="label label-quiet">{k(36)}</p>
          <h1 className="display">{k(37).split(/(?<=\.) /).map((s, i) => <span key={s}>{i ? " " : ""}{s}</span>)}</h1>
          <p className="lede">{k(38)}</p>
          <CopyRow hideLabel>
            <p className="small"><Lead text={k(40)} /> <a href="#how">{k(5)}</a></p>
            <Fallback />
          </CopyRow>
          <ol className="columns">
            {steps.map(([name, text], i) => <li key={name}><span className="numeral" aria-hidden="true">{i + 1}</span><h2 className="label">{k(name)}</h2><p className="text">{k(text)}</p></li>)}
          </ol>
        </div></section>

        <div className="strip"><div className="wrap">
          <span className="meta">{k(49)}</span>
          <ul role="list">{assistants.map(([id, n]) => <li key={id}><a className="link-action" href={`/install/#${id}`}>{k(n)}</a></li>)}</ul>
          <a className="link link-action end" href="/install/">{k(55)}</a>
          <p className="small">{k(56)}</p>
        </div></div>

        <section className="section"><div className="wrap">
          <div className="stack"><h2 className="heading" id="how" tabIndex={-1}>{k(57)}</h2><p className="text">{k(58)}</p></div>
          <div className="columns columns-strong">{tools.map(([name, text]) => <div key={name}><h3 className="label">{k(name)}</h3><p className="text">{k(text)}</p></div>)}</div>
        </div></section>

        <Band first={<Lead text={k(4)} />} second={k(65)} />

        <section><div className="wrap section-pad"><div className="stack">
          <p className="label label-quiet">{k(66)}</p><h2 className="heading">{k(67)}</h2><p className="text">{k(68)}</p>
          <Search id="door" />
          <div className="strip-inline"><span className="meta">{k(71)}</span>{themes.map((n) => <a key={n} className="link link-action" href={`/browse/?q=${encodeURIComponent(k(n))}`}>{k(n)}</a>)}</div>
        </div></div></section>
      </main>
    </Page>
  );
}
