// The logos, and the window that each one opens. Without scripts a logo is a plain link to the assistant.
import { readFileSync } from "node:fs";
import path from "node:path";
import { ASSISTANTS, ENDPOINT, REPO, copy } from "../lib/copy.mjs";
import { CopyRow } from "./parts";

// From @lobehub/icons-static-svg 1.107.0 (MIT). Each logo belongs to its own company.
const Logo = ({ id, at }) => <span className="logo" aria-hidden="true" dangerouslySetInnerHTML={{ __html: readFileSync(path.resolve("logos", `${id}.svg`), "utf8").replace(/<title>.*?<\/title>/, "").replaceAll("lobe-icons-", `${at}-`) }} />;

const Window = ({ id, name, how, limit, open, command, ready }) => (
  <dialog id={id} aria-labelledby={`${id}-title`}>
    <button className="close" type="button" data-close aria-label="Close"><span aria-hidden="true">×</span></button>
    <Logo id={id} at="window" />
    <h2 id={`${id}-title`}>Add to {name}</h2>
    <p>{how}</p>
    {command ? <CopyRow text={command} name={`${name} command`} label={copy.copyCommand} filled /> : <CopyRow label={copy.copy} says={copy.copyLink} />}
    {open && <a className="button filled" href={open} target={open.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer" data-carry={ready ? undefined : ENDPOINT}>{ready ? `Open ${name}` : `Copy and open ${name}`}</a>}
    {limit && <p className="quiet">{limit}</p>}
  </dialog>
);

export const WorksWith = () => (
  <section aria-labelledby="works-with">
    <h2 className="quiet" id="works-with">{copy.worksWith}</h2>
    <ul className="logos" role="list">
      {ASSISTANTS.map(({ id, name, open }) => <li key={id}><a href={open ?? `${REPO}/blob/main/docs/install.md`} data-window={id}><Logo id={id} at="row" />{name}</a></li>)}
    </ul>
    {ASSISTANTS.map((a) => <Window key={a.id} {...a} />)}
  </section>
);
