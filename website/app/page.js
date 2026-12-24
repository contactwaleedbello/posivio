import { addressOf, deadlineOf, organisationOf } from "../components/listing";
import { Columns, CopyRow, Fallback, Main, Masthead, Note, Section, Strong, Text, Themes } from "../components/parts";
import { open, searchText } from "../lib/register";
import { say } from "../lib/words";

export const metadata = { title: say("K-31"), description: say("K-38") };

const ASSISTANTS = [["claude", "K-50"], ["chatgpt", "K-51"], ["gemini", "K-52"], ["claude-code", "K-53"], ["cursor", "K-54"]];

// What the connector itself answers to the question in the example: its first three, and spare ones for when a deadline passes.
function Example() {
  const answers = open.filter((o) => o.type === "fellowship" && searchText(o).includes("leadership")).slice(0, 9);
  return (
    <div className="example">
      <p className="ask">{say("K-106")}</p>
      <ul className="answer" role="list" data-show="3">
        {answers.map((o, i) => {
          const deadline = deadlineOf(o);
          return (
            <li key={o.id} data-until={o.deadline} hidden={i > 2}>
              <div>
                <p className="subheading"><a className="link" href={addressOf(o)}>{o.title}</a></p>
                <p className="meta">{organisationOf(o)}</p>
              </div>
              <div className="date">
                <p className={deadline.missing ? "label missing" : "label"}>{deadline.value}</p>
                <p className="meta" data-day={deadline.day}>{deadline.note}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="meta">{say("P-09")}</p>
    </div>
  );
}

export default function HomePage() {
  return (
    <>
      <Masthead tag="K-23" />
      <Main>
        <div className="wrap">
          <div className="hero hero-split">
            <div className="stack">
              <p className="label label-quiet">{say("K-36")}</p>
              <h1 className="display">{say("K-37").split(/(?<=\.) /).map((sentence, i) => <span key={i}>{i > 0 && " "}{sentence}</span>)}</h1>
              <p className="lede">{say("K-38")}</p>
              <CopyRow>
                <p className="small"><Strong text={say("K-40")} /> <a href="#how">{say("K-05")}</a></p>
                <Fallback />
              </CopyRow>
            </div>
            <Example />
          </div>
          <section className="section">
            <h2 className="visually-hidden">{say("K-26")}</h2>
            <ol className="columns">
              {[["K-43", "K-44"], ["K-45", "K-46"], ["K-47", "K-48"]].map(([title, text], i) => (
                <li key={title}><span className="numeral" aria-hidden="true">{i + 1}</span><h3 className="label">{say(title)}</h3><Text id={text} /></li>
              ))}
            </ol>
          </section>
          <Section heading="K-49" more={<a className="link link-action" href="/install/">{say("K-55")}</a>}>
            <ul className="tiles" role="list">{ASSISTANTS.map(([id, name]) => <li key={id}><a href={`/install/#${id}`}>{say(name)}</a></li>)}</ul>
            <p className="small">{say("K-56")}</p>
          </Section>
          <section className="section">
            <div className="stack"><h2 className="heading" id="how" tabIndex={-1}>{say("K-57")}</h2><Text id="K-58" /></div>
            <Columns list={[["K-59", "K-60"], ["K-61", "K-62"], ["K-63", "K-64"]].map((pair) => pair.map((id) => say(id)))} />
          </section>
        </div>
        <div className="wrap">
          <Note><p className="small"><Strong text={say("K-04")} /></p><p className="small">{say("K-65")}</p></Note>
          <section className="door">
            <p className="label label-quiet">{say("K-66")}</p>
            <h2 className="heading">{say("K-67")}</h2>
            <Text id="K-68" />
            <form className="field" role="search" action="/browse/">
              <label htmlFor="door">{say("K-07")}</label>
              <div className="field-row">
                <input id="door" name="q" type="search" placeholder={say("K-69")} aria-describedby="door-hint" />
                <button className="button">{say("K-70")}</button>
              </div>
              <p className="message" id="door-hint" role="status" hidden>{say("K-08")}</p>
            </form>
            <Themes />
          </section>
        </div>
      </Main>
    </>
  );
}
