// The frame around every page. The styles and scripts go inside the page itself, so nothing else has to
// load before a visitor can read it. Next's own browser code is left out: these pages do not need it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Head, Html, Main } from "next/document";
import { raw } from "../lib/words";

const read = (path) => readFileSync(join(process.cwd(), path), "utf8");
const styles = ["../project/design/system/tokens.css", "../project/design/system/components.css", "site.css"]
  .map(read).join("\n").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").trim();

// Which scripts a page needs, and which approved words they write.
const copy = ["K-02", "K-03", "K-41"], days = ["K-148", "K-149", "K-150", "K-151", "K-175"];
const needs = {
  "/": [["copy", "door"], [...copy, "K-08"]],
  "/install": [["copy"], copy],
  "/browse": [["register"], [...days, "K-11", "K-12", "K-14", "K-15", "K-134", "K-136", "K-162", "N-03"]],
  "/opportunity/[id]": [["record"], [...days, "K-65", "K-173", "K-174", "K-176", "K-177", "K-178", "K-179"]],
};

export default function Document({ __NEXT_DATA__: { page } }) {
  const [scripts, words] = needs[page] ?? [[], []];
  const code = scripts.length > 0 && `(() => {\nconst words = ${JSON.stringify(Object.fromEntries(words.map((id) => [id, raw(id)]))).replace(/</g, "\\u003c")};\n${["shared", ...scripts].map((name) => read(`client/${name}.js`)).join("\n")}\n})();`;
  return (
    <Html lang="en-GB">
      <Head>
        <style dangerouslySetInnerHTML={{ __html: styles }} />
        <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.className = "js";' }} />
      </Head>
      <body><Main />{code && <script dangerouslySetInnerHTML={{ __html: code }} />}</body>
    </Html>
  );
}
