// How it works: copy the link, watch it get eaten, ask a question. Then a card for people who would rather look themselves.
import { chats, deck } from "../lib/register";
import { copy } from "../lib/copy.mjs";
import { amountOf } from "./listing";
import { CopyRow } from "./parts";

// A made-up character that stands for any assistant. site.js makes it eat, and makes its eyes follow the pointer.
const Face = () => (
  <g className="face">
    <rect x="52" y="130" width="16" height="14" rx="7" /><rect x="92" y="130" width="16" height="14" rx="7" />
    <rect x="32" y="46" width="96" height="92" rx="34" />
    <g className="eyes"><circle cx="62" cy="84" r="10" /><circle cx="98" cy="84" r="10" /><g className="pupils"><circle cx="62" cy="84" r="5" /><circle cx="98" cy="84" r="5" /></g></g>
    <path className="glad" d="M53 87q9-11 18 0M89 87q9-11 18 0" />
    <path className="smile" d="M66 107q14 13 28 0" />
    <ellipse className="mouth" cx="80" cy="111" rx="15" ry="14" />
  </g>
);

export const Pet = () => (
  <div className="pet" aria-hidden="true">
    <svg viewBox="0 0 160 148">
      <Face />
      <g className="food"><rect x="38" y="4" width="84" height="28" rx="14" /><text x="80" y="23">posivio</text></g>
      {[["$", 16, 74], ["£", 146, 60], ["€", 140, 112]].map(([sign, x, y]) => <g className="coin" key={sign}><circle cx={x} cy={y} r="13" /><text x={x} y={y + 5}>{sign}</text></g>)}
    </svg>
  </div>
);

const Chat = () => (
  <>
    <div className="talks" aria-live="polite">
      {chats.map(({ ask, finds }, i) => (
        <div className={i ? "talk" : "talk on"} key={ask}>
          <p className="said"><span className="hush">{copy.you} </span>{ask}</p>
          <div className="reply">
            <svg viewBox="28 42 104 104" aria-hidden="true"><Face /></svg>
            <span className="dots" aria-hidden="true"><i /><i /><i /></span>
            <ul className="finds" role="list" data-show="3">
              {finds.map((o, n) => <li key={o.id} data-until={o.deadline ?? undefined} hidden={n > 2}><a href={`/opportunity/${o.id}/`}>{o.title}</a><span className="quiet">{amountOf(o).value}</span></li>)}
            </ul>
          </div>
        </div>
      ))}
    </div>
    <div className="chips" role="group" aria-label={copy.tryOne}>{chats.map(({ chip }, i) => <button className="chip" type="button" key={chip} aria-pressed={i === 0}>{chip}</button>)}</div>
    <p className="quiet">{copy.example}</p>
  </>
);

export const HowItWorks = () => (
  <section aria-labelledby="how">
    <h2 className="big" id="how">{copy.how}</h2>
    <ol className="how" role="list">
      <li className="step"><h3>{copy.stepCopy}</h3><CopyRow label={copy.copy} says={copy.copyLink} /></li>
      <li className="step feed"><div><h3>{copy.stepFeed}</h3><a href="#works-with">{copy.pick}</a></div><Pet /></li>
      <li className="step"><h3>{copy.stepAsk}</h3>{chats.length > 0 && <Chat />}</li>
    </ol>
    <div className="dig">
      <div><h3>{copy.browseTitle}</h3><p>{copy.browseText}</p><a className="button" href="/browse/">{copy.browse}</a></div>
      <div className="fan" aria-hidden="true" data-show="3">{deck.map((o, i) => <p key={o.id} data-until={o.deadline ?? undefined} hidden={i > 2}><b>{o.title}</b>{amountOf(o).value}</p>)}</div>
    </div>
  </section>
);
