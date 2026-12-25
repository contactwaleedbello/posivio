import { Header, Live, Main } from "../../components/parts";
import { copy } from "../../lib/copy.mjs";

export const metadata = { title: copy.numbersTitle, description: copy.numbersAbout };

export default function NumbersPage() {
  return <><Header at="/numbers/" /><Main><h1>{copy.numbers}</h1><Live /></Main></>;
}
