import { readFileSync } from "node:fs";
import path from "node:path";
import { Footer } from "../components/parts";
import { copy } from "../lib/copy.mjs";

const read = (...file) => readFileSync(path.resolve(process.cwd(), ...file), "utf8");
// The styles sit inside the page, so nothing has to load before it can be read. The colours are the design system's own.
const css = [read("..", "project", "design", "system", "tokens.css"), read("app", "site.css")].join("").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
const { copied, copyFailed, closed, closesToday, oneDay, days, countOpen, countOne, countNone, countClosest, countNothing, counted, notCounted, notCountedAsked, stopCounting, startCounting } = copy;
const words = JSON.stringify({ copied, copyFailed, closed, closesToday, oneDay, days, countOpen, countOne, countNone, countClosest, countNothing, counted, notCounted, notCountedAsked, stopCounting, startCounting }).replaceAll("<", "\\u003c");
const script = `(words => {${read("scripts", "site.js")}})(${words});`;
// While developing, Next.js reads the page first, so ours waits for it.
const code = process.env.NODE_ENV === "development" ? `addEventListener("load", () => setTimeout(() => {${script}}, 500))` : script;

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head><style dangerouslySetInnerHTML={{ __html: css }} /></head>
      <body>
        <a className="skip" href="#main">{copy.skip}</a>
        {children}
        <Footer />
        <script data-site="" dangerouslySetInnerHTML={{ __html: code }} />
      </body>
    </html>
  );
}
