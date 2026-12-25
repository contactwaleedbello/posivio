import { ENDPOINT, REPO, copy } from "../lib/copy.mjs";

const TABS = [["/browse/", copy.search], ["/numbers/", copy.numbers]];

export const Header = ({ at }) => (
  <header className="wrap header">
    <a className="brand" href="/">{copy.brand}</a>
    <nav aria-label="Main">{TABS.map(([address, name]) => <a key={address} href={address} aria-current={address === at ? "page" : undefined}>{name}</a>)}</nav>
  </header>
);

export const Footer = () => (
  <footer className="wrap footer">
    <p>{copy.footer}</p>
    <p><a href="/privacy/">{copy.privacy}</a><a href={REPO} target="_blank" rel="noopener noreferrer">{copy.source}</a></p>
  </footer>
);

export const Main = ({ children, ...rest }) => <main className="wrap" id="main" tabIndex={-1} {...rest}>{children}</main>;

/** Where the server puts live numbers. The same text is in server/src/website.ts. */
export const Live = () => <section data-live="" hidden />;

/** The link, or a command that holds it, and a button that copies it. */
export const CopyRow = ({ text = ENDPOINT, name = copy.linkName, label = copy.copyLink, says, filled }) => (
  <div className="copy">
    <code tabIndex={0} aria-label={name}>{text.split(/(?=\/mcp$)/).flatMap((part, i) => (i ? [<wbr key={i} />, part] : [part]))}</code>
    <button className={filled ? "button filled" : "button"} type="button" data-copy aria-label={says}>{label}</button>
    <p role="status" />
  </div>
);
