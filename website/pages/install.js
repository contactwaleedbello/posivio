import { CodeBlock, CopyRow, Fallback, Page } from "../components/parts";
import { LINK, REPO, k } from "../lib/words";

export const config = { unstable_runtimeJS: false };

const P = ({ n, children }) => <p className="text">{children ?? k(n)}</p>;
const Steps = ({ children }) => <ol>{children.map((c, i) => <li key={i}>{typeof c === "number" ? k(c) : c}</li>)}</ol>;
const Part = ({ id, name, children }) => <section className="assistant"><h2 className="subheading" id={id} tabIndex={-1}>{k(name)}</h2>{children}</section>;

// Turns one phrase of an approved sentence into a link that leaves the site.
function WithLink({ n, phrase, to }) {
  const [before, after] = k(n).split(phrase);
  if (after === undefined) throw new Error(`The words numbered ${n} no longer contain "${phrase}".`);
  return <>{before}<a className="link" href={to}>{phrase}<span aria-hidden="true"> ↗</span></a>{after}</>;
}

export default function Install() {
  return (
    <Page title={k(32)} about={k(78)} tagline={23} now={26}>
      <main id="main" tabIndex={-1}>
        <section className="section"><div className="wrap wrap-column"><div className="stack">
          <h1 className="title">{k(6)}</h1><p className="lede">{k(78)}</p><P n={79} />
          <CopyRow />
          <P n={80} /><ul className="text">{[81, 82, 83].map((n) => <li key={n}>{k(n)}</li>)}</ul><p className="small">{k(56)}</p>
        </div></div></section>

        <div className="wrap wrap-column">
          <Part id="claude" name={84}><P n={89} /><Steps>{[85, 86, 87, 88]}</Steps></Part>
          <Part id="chatgpt" name={51}><P n={90} /><P n={91} /></Part>
          <Part id="gemini" name={52}><P n={92} /><P n={93} /></Part>
          <Part id="extension" name={94}><P n={97} /><Steps>{[<WithLink key="r" n={95} phrase="the latest release" to={`${REPO}/releases/latest`} />, 96]}</Steps></Part>
          <Part id="claude-code" name={53}><P n={98} /><CodeBlock name={`${k(53)}: ${k(98)}`} code={`claude mcp add --transport http posivio ${LINK}`} button={101} /><P n={99} /></Part>
          <Part id="cursor" name={54}><P n={100} /><CodeBlock name={`${k(54)}: ${k(100)}`} code={JSON.stringify({ mcpServers: { posivio: { url: LINK } } })} button={102} /></Part>
          <Part id="other" name={103}><P><WithLink n={104} phrase="the installation guide" to={`${REPO}/blob/main/docs/install.md`} /></P></Part>
          <Part id="ask" name={105}><P n={106} /></Part>
        </div>

        <div className="band"><div className="wrap">
          <div className="stack"><h2 className="label">{k(107)}</h2><ul className="text">{[108, 109, 110].map((n) => <li key={n}>{k(n)}</li>)}</ul></div>
          <div className="stack"><h2 className="label">{k(111)}</h2><P n={112} /><Fallback /></div>
        </div></div>
      </main>
    </Page>
  );
}
