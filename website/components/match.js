// Five questions for people who don't know what to search for, and the listings that fit. A CV or a website can suggest the first answers.
// site.js runs all of it. Only the address of a website is sent anywhere, to our own server.
import { copy, fill } from "../lib/copy.mjs";
import { PLACES } from "../lib/fit.mjs";
import { Pet } from "./how";

const Chips = ({ of }) => <div className="chips">{of.map(([value, label, theirs]) => <button className="chip" type="button" key={value} value={value} aria-pressed="false" data-mine={theirs && label} data-theirs={theirs}>{label}</button>)}</div>;

const QUESTIONS = [
  ["who", copy.who, <Chips key="who" of={copy.whoAnswers} />, "one"],
  ["place", copy.place, (
    <select key="place" aria-labelledby="q-place" autoComplete="country-name">
      <option value="">{copy.askPlace}</option>
      {PLACES.map(({ place, label, groups }) => <option key={place} value={place} data-in={groups.join("|") || undefined}>{label}</option>)}
    </select>
  )],
  ["topics", copy.topics, <Chips key="topics" of={copy.topicsAnswers} />],
  ["want", copy.want, <Chips key="want" of={copy.wantAnswers} />, "one"],
  ["only", copy.only, <Chips key="only" of={copy.onlyAnswers} />],
];

export const Match = () => (
  <>
    <section className="start ask" id="ask" aria-labelledby="ask-title">
      <Pet />
      <div className="q" data-q="">
        <h2 className="big" id="ask-title" tabIndex={-1}>{copy.ask}</h2>
        <p>{copy.askText}</p>
        <p className="go"><button className="button" type="button" data-next>{copy.askStart}</button><button className="plain" type="button" data-use>{copy.askUse}</button></p>
      </div>
      {QUESTIONS.map(([name, question, answers, one], i) => (
        <div className="q" data-q={name} data-one={one} key={name} role="group" aria-labelledby={`q-${name}`} aria-describedby={`n-${name}`} hidden>
          <h2 className="big" id={`q-${name}`} tabIndex={-1}>{question}</h2>
          {answers}
          <p className="turn">
            <button className="plain" type="button" data-back>{copy.askBack}</button>
            <span id={`n-${name}`}>{fill(copy.askStep, { n: i + 1 })}</span>
            <button className="button" type="button" data-next>{i === QUESTIONS.length - 1 ? copy.askLast : copy.askNext}</button>
          </p>
        </div>
      ))}
      <div className="q" data-q="cv" role="group" aria-labelledby="q-cv" hidden>
        <h2 className="big" id="q-cv" tabIndex={-1}>{copy.cv}</h2>
        <p>{copy.cvText}</p>
        <p className="go"><button className="button" type="button" data-pick>{copy.cvPick}</button><input type="file" accept=".pdf,.docx,.odt,.txt" aria-label={copy.cvPick} hidden /></p>
        <form className="site" noValidate>
          <label htmlFor="site">{copy.site}</label>
          <input id="site" type="text" inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} maxLength={250} placeholder={copy.siteExample} />
          <button className="button" type="submit">{copy.siteRead}</button>
        </form>
        <p role="status" />
        <p className="turn"><button className="plain" type="button" data-home>{copy.askBack}</button></p>
      </div>
      <div className="q" data-q="found" role="group" aria-labelledby="q-found" aria-describedby="found" hidden>
        <h2 className="big" id="q-found" tabIndex={-1}>{copy.found}</h2>
        <p id="found" />
        <p className="turn"><button className="plain" type="button" data-wrong>{copy.foundNo}</button><button className="button" type="button" data-right>{copy.foundYes}</button></p>
      </div>
      <button className="close" type="button" aria-label={copy.askClose} hidden><span aria-hidden="true">×</span></button>
    </section>
    <section className="start" id="you" aria-labelledby="for-you" hidden>
      <div className="head"><h2 id="for-you" tabIndex={-1}>{copy.forYou}</h2><p><button className="plain" type="button" id="change">{copy.forYouChange}</button><button className="plain" type="button" id="forget">{copy.forYouForget}</button></p></div>
      <p id="you-close" hidden>{copy.forYouClose}</p>
      <ul className="cards" role="list" />
      <p id="you-none" hidden>{copy.forYouNone}</p>
      <div className="after">
        <button className="button" type="button" id="you-more" hidden>{copy.more}</button>
        <div id="beyond"><p>{copy.beyond} <button className="plain" type="button">{copy.beyondCopy}</button></p><p className="quiet" role="status" /><pre hidden /></div>
      </div>
    </section>
  </>
);
