import { readFileSync } from "node:fs";
import path from "node:path";
import { raw, say } from "../lib/words";

const read = (...file) => readFileSync(path.resolve(process.cwd(), ...file), "utf8");
// The design system's own styles, unchanged. They sit inside the page, so nothing has to load before it can be read.
const css = ["tokens.css", "components.css"].map((f) => read("..", "project", "design", "system", f)).join("").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
// On a phone the homepage shows the copy box straight after the heading, so nobody has to scroll to install.
const cssForPhones = "@media (max-width: 720px) { .hero-split:not(.hero-install) .lede { order: 1; } }";
// Without scripts nobody can count days from today, so the pages show dates only.
const cssWithoutScripts = "[data-day], [data-state], .copy-block .button, .code-block .button { display: none !important; }";

const words = Object.fromEntries(Object.entries({
  copied: "K-02", copyFailed: "K-41",
  daysLeft: "K-148", oneDayLeft: "K-149", closesToday: "K-150", passed: "K-151", closed: "K-173", closedNote: "K-174",
  count: "K-12", countFor: "K-14", hidden: "K-134", nothing: "K-11", allPassed: "N-03", nothingHidden: "K-162", all: "P-06", matched: "P-17",
}).map(([name, id]) => [name, raw(id)]));
const script = `(words => {${read("scripts", "site.js")}})(${JSON.stringify(words).replaceAll("<", "\\u003c")});`;
// While developing, Next.js reads the page first, so ours waits for it.
const code = process.env.NODE_ENV === "development" ? `addEventListener("load", () => setTimeout(() => {${script}}, 500))` : script;

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: css + cssForPhones }} />
        <noscript><style dangerouslySetInnerHTML={{ __html: cssWithoutScripts }} /></noscript>
      </head>
      <body>
        <a className="skip" href="#main">{say("K-21")}</a>
        {children}
        <footer className="footer"><div className="wrap"><p className="small">{say("K-30")}</p></div></footer>
        <script data-site="" dangerouslySetInnerHTML={{ __html: code }} />
      </body>
    </html>
  );
}
