// The parts that more than one page uses. Names and rules are in project/design/system/components.json.
import { ENDPOINT, REPO, say } from "../lib/words";

/** The opening words of a sentence, up to and including `end`, in bold. */
export function Strong({ text, end = ". " }) {
  const at = text.indexOf(end) + end.trimEnd().length;
  if (at < end.trimEnd().length) return text;
  return end === " — " ? <><strong>{text.slice(0, text.indexOf(end))}</strong>{text.slice(text.indexOf(end))}</> : <><strong>{text.slice(0, at)}</strong>{text.slice(at)}</>;
}

/** Turns some of the words in a sentence into a link. */
export function LinkIn({ text, words, href }) {
  const [before, after] = text.split(words);
  if (after === undefined) throw new Error(`Cannot build: "${words}" is not in "${text}"`);
  return <>{before}<a href={href}>{words}</a>{after}</>;
}

export function Masthead({ tag, current }) {
  return (
    <header className="masthead">
      <div className="wrap">
        <a className="wordmark" href="/"><b>{say("K-22")}</b><span className="label label-quiet">{say(tag)}</span></a>
        <nav aria-label="Main">
          {[["/#how", "K-25"], ["/install/", "K-26"], ["/browse/", "K-27"]].map(([href, id]) => <a key={id} href={href} aria-current={id === current ? "page" : undefined}>{say(id)}</a>)}
          <a href={REPO} target="_blank" rel="noopener noreferrer" aria-label={say("K-29")}>{say("K-28")}</a>
        </nav>
      </div>
    </header>
  );
}

export const Main = (props) => <main id="main" tabIndex={-1} {...props} />;
export const Text = ({ id, ...rest }) => <p className="text" {...rest}>{say(id)}</p>;

export const CopyButton = ({ label, filled }) => <button className={filled ? "button button-filled" : "button"} type="button" data-copy>{say(label)}</button>;
export const CopyNotes = () => <><p className="visually-hidden" role="status" /><p className="message" role="alert" hidden>{say("K-03")}</p></>;
export const CopyRow = ({ children }) => (
  <div className="copy-block">
    <p className="label label-quiet" id="link-label">{say("K-39")}</p>
    <div className="copy-row"><code aria-labelledby="link-label">{ENDPOINT}</code><CopyButton label="K-01" filled /></div>
    <CopyNotes />
    {children}
  </div>
);
export const Fallback = () => <p className="small"><LinkIn text={say("K-42")} words={say("K-42").split("there. ")[1]} href="/browse/" /></p>;

export const Section = ({ heading, more, children }) => (
  <section className="section">
    <div className="section-head"><h2 className="heading">{say(heading)}</h2>{more}</div>
    {children}
  </section>
);
export const Columns = ({ list }) => <div className="columns">{list.map(([title, text]) => <div key={title}><h3 className="label">{title}</h3><p className="text">{text}</p></div>)}</div>;
export const Note = ({ children }) => <div className="note">{children}</div>;
export const CheckNote = () => <Note><p className="small"><Strong text={say("P-21")} /></p><p className="small">{say("K-65")}</p></Note>;

export const Themes = () => (
  <div className="chips">
    <span className="meta">{say("K-71")}</span>
    {["K-72", "K-73", "K-74", "K-75", "K-76", "K-77"].map((id) => <a key={id} className="chip" href={`/browse/?q=${say(id).toLowerCase()}`}>{say(id)}</a>)}
  </div>
);
