import { readFileSync } from "node:fs";
import path from "node:path";
import { Footer } from "../components/parts";
import { copy } from "../lib/copy.mjs";

const read = (...file) => readFileSync(path.resolve(process.cwd(), ...file), "utf8");
// The styles sit inside the page, so nothing has to load before it can be read. The colours are the design system's own.
const css = [read("..", "project", "design", "system", "tokens.css"), read("app", "site.css")].join("").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
const USED = ["copied", "copyFailed", "closed", "closesToday", "oneDay", "days", "countOpen", "countOne", "countFew", "countFewOne", "countNone", "countClosest", "countNothing", "counted", "notCounted", "notCountedAsked", "stopCounting", "startCounting",
  "fits", "fitsAnywhere", "fitsOutside", "fitsWho", "fitsPlace", "fitsUnknown", "fitsResearch", "fitsTeam", "fitsWork", "fitsJoin", "fitsSoon", "noAmount", "beyondCopied", "reading", "cvFailed", "siteOdd", "siteFailed", "siteBusy", "tooLittle", "aboutMe", "aboutPlace", "aboutTopics", "aboutWant", "request", "forWho", "forWomen", "forYoung"];
const words = JSON.stringify(Object.fromEntries(USED.map((name) => [name, copy[name]]))).replaceAll("<", "\\u003c");
// One script: matching, then searching, then what the pages do.
const code = ["match.js", "find.js", "site.js"].map((file) => read("scripts", file).replace(/^import .*$/gm, "").replace(/^export /gm, "")).join("");
const script = `(words => {${code}})(${words});`;
// While developing, Next.js reads the page first, so ours waits for it.
const inline = process.env.NODE_ENV === "development" ? `addEventListener("load", () => setTimeout(() => {${script}}, 500))` : script;

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head><style dangerouslySetInnerHTML={{ __html: css }} /></head>
      <body>
        <a className="skip" href="#main">{copy.skip}</a>
        {children}
        <Footer />
        <script data-site="" dangerouslySetInnerHTML={{ __html: inline }} />
      </body>
    </html>
  );
}
