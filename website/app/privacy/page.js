import { Header, Main } from "../../components/parts";
import { copy } from "../../lib/copy.mjs";

export const metadata = { title: copy.privacyTitle, description: copy.privacyText[0] };

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <Main>
        <article>
          <h1>{copy.privacy}</h1>
          {copy.privacyText.map((text) => <p key={text}>{text}</p>)}
          <div id="counting"><p role="status">{copy.counted}</p><button className="button" type="button">{copy.stopCounting}</button></div>
        </article>
      </Main>
    </>
  );
}
