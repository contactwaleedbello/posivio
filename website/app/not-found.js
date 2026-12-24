import { Main, Masthead } from "../components/parts";
import { say } from "../lib/words";

export const metadata = { title: say("K-35") };

export default function NotFound() {
  return (
    <>
      <Masthead tag="K-24" />
      <Main>
        <div className="wrap">
          <div className="hero">
            <h1 className="title">{say("K-20")}</h1>
            <p className="lede">{say("K-189")}</p>
            <p><a className="link link-action" href="/browse/">{say("K-190")}</a></p>
          </div>
        </div>
      </Main>
    </>
  );
}
