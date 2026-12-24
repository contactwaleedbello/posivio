import { Page, Row, Search, WhatCheckedMeans } from "../components/parts";
import { counts, listings } from "../lib/listings";
import { k } from "../lib/words";

export const config = { unstable_runtimeJS: false };

const types = [["", 118], ["grant", 119], ["fellowship", 120], ["seminar", 121], ["event", 122], ["other", 123]];
const scopes = [["", 125], ["global", 126], ["africa", 127], ["thematic", 128], ["country", 129], ["unknown", "N-01"]];
const orders = [["", 131], ["deadline", 132]];
const Menu = ({ id, label, options }) => <label className="filter">{k(label)} <select id={id} autoComplete="off">{options.map(([value, n]) => <option key={value} value={value}>{k(n)}</option>)}</select></label>;

export default function Browse() {
  const scopeLine = k(counts.checked ? 115 : 114);
  // `place` keeps the recommended order. Listings that have passed go last, as they do once the script runs.
  const today = new Date().toISOString().slice(0, 10), passed = (o) => o.status === "closed" || (o.deadline && o.deadline < today);
  const rows = listings.map((o, place) => ({ o, place }));
  return (
    <Page title={k(33)} about={scopeLine} tagline={24} now={27}>
      <main id="main" tabIndex={-1}>
        <div className="wrap section-pad"><div className="stack"><h1 className="title">{k(113)}</h1><p className="text">{scopeLine} {k(116)}</p></div></div>
        <div className="toolbar"><div className="wrap">
          <Search id="search" />
          <Menu id="type" label={117} options={types} /><Menu id="scope" label={124} options={scopes} /><Menu id="order" label={130} options={orders} />
          <label className="filter"><input type="checkbox" id="hide-passed" defaultChecked autoComplete="off" /> {k(133)}</label>
          <button className="button button-plain" type="button" id="clear">{k(135)}</button>
          <p className="count" id="count" />
        </div></div>
        <noscript><div className="toolbar toolbar-off"><div className="wrap"><p className="text">{k(164)}</p></div></div></noscript>
        <div className="wrap">
          <table className="register" role="table" id="register">
            <caption className="visually-hidden">{k(138)}</caption>
            <thead role="rowgroup"><tr role="row">{[139, 140, 141, 142].map((n) => <th key={n} role="columnheader" scope="col">{k(n)}</th>)}</tr></thead>
            <tbody role="rowgroup">{[...rows.filter((r) => !passed(r.o)), ...rows.filter((r) => passed(r.o))].map(({ o, place }) => <Row key={o.id} of={o} place={place} />)}</tbody>
          </table>
          <p className="more" id="more" hidden><button className="button" type="button">{k(137)}</button></p>
        </div>
        <WhatCheckedMeans />
      </main>
      <template id="nothing"><div className="empty"><p className="subheading" /><p className="text">{k(161)}</p><button className="button" type="button">{k(135)}</button></div></template>
      <template id="nothing-passed"><p className="small" /><button className="button" type="button">{k(163)}</button></template>
    </Page>
  );
}
