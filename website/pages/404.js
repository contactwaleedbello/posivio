import { Page } from "../components/parts";
import { k } from "../lib/words";

export const config = { unstable_runtimeJS: false };

export default function NotFound() {
  return (
    <Page title={k(35)} tagline={24}>
      <main id="main" tabIndex={-1}><div className="wrap section-pad"><div className="stack">
        <h1 className="title">{k(20)}</h1><p className="text">{k(189)}</p><a className="link link-action" href="/browse/">{k(190)}</a>
      </div></div></main>
    </Page>
  );
}
