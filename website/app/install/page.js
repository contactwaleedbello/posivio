import { Columns, CopyButton, CopyNotes, CopyRow, Fallback, LinkIn, Main, Masthead, Note, Text } from "../../components/parts";
import { ENDPOINT, REPO, say } from "../../lib/words";

export const metadata = { title: say("K-32"), description: say("K-78") };

const Steps = ({ ids }) => <ol>{ids.map((id) => <li key={id}>{say(id)}</li>)}</ol>;
const Code = ({ name, copy, children }) => (
  <div className="code-block">
    <pre tabIndex={0} role="region" aria-label={name}><code>{children}</code></pre>
    <CopyButton label={copy} />
    <CopyNotes />
  </div>
);
const Assistant = ({ id, name, open, children }) => (
  <details className="assistant" id={id} name="assistant" open={open}>
    <summary className="subheading">{say(name)}</summary>
    <div className="stack">{children}</div>
  </details>
);
const Tool = (id) => {
  const [title, text] = say(id).split(/: (.*)/);
  return [title, text[0].toUpperCase() + text.slice(1)];
};

export default function InstallPage() {
  return (
    <>
      <Masthead tag="K-23" current="K-26" />
      <Main>
        <div className="wrap">
          <div className="hero hero-split hero-install">
            <div className="stack">
              <h1 className="title">{say("K-06")}</h1>
              <p className="lede">{say("K-78")}</p>
              <CopyRow />
              <Text id="K-79" />
              <Text id="K-80" />
              <h2 className="subheading">{say("K-105")}</h2>
              <p className="ask">{say("K-106")}</p>
            </div>
            <div className="stack">
              <h2 className="heading">{say("P-10")}</h2>
              <p className="small">{say("K-56")}</p>
              <div className="assistants">
                <Assistant id="claude" name="K-84" open><Text id="K-89" /><Steps ids={["K-85", "K-86", "K-87", "K-88"]} /></Assistant>
                <Assistant id="chatgpt" name="K-51"><Text id="K-90" /><Text id="K-91" /></Assistant>
                <Assistant id="gemini" name="K-52"><Text id="K-92" /><Text id="K-93" /></Assistant>
                <Assistant id="desktop" name="K-94">
                  <Text id="K-97" />
                  <ol className="text"><li><LinkIn text={say("K-95")} words="the latest release" href={`${REPO}/releases/latest`} /></li><li>{say("K-96")}</li></ol>
                </Assistant>
                <Assistant id="claude-code" name="K-53">
                  <Text id="K-98" />
                  <Code name="Claude Code command" copy="K-101">{`claude mcp add --transport http posivio ${ENDPOINT}`}</Code>
                  <Text id="K-99" />
                </Assistant>
                <Assistant id="cursor" name="K-54">
                  <Text id="K-100" />
                  <Code name="Cursor settings" copy="K-102">{JSON.stringify({ mcpServers: { posivio: { url: ENDPOINT } } })}</Code>
                </Assistant>
                <Assistant id="other" name="K-103"><p className="text"><LinkIn text={say("K-104")} words="the installation guide" href={`${REPO}/blob/main/docs/install.md`} /></p></Assistant>
              </div>
            </div>
          </div>
          <section className="section">
            <div className="stack"><h2 className="heading">{say("K-57")}</h2><Text id="K-58" /></div>
            <Columns list={["K-81", "K-82", "K-83"].map(Tool)} />
          </section>
          <Note>
            <div className="stack"><h2 className="label">{say("K-107")}</h2><ul className="text">{["K-108", "K-109", "K-110"].map((id) => <li key={id}>{say(id)}</li>)}</ul></div>
            <div className="stack"><h2 className="label">{say("K-111")}</h2><Text id="K-112" /><Fallback /></div>
          </Note>
        </div>
      </Main>
    </>
  );
}
