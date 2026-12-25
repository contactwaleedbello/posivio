import { Header, Main } from "../components/parts";
import { copy } from "../lib/copy.mjs";

export const metadata = { title: copy.missingTitle };

export default function NotFound() {
  return <><Header /><Main><section className="hero"><h1>{copy.missing}</h1><p className="lede"><a href="/browse/">{copy.searchHeading}</a></p></section></Main></>;
}
