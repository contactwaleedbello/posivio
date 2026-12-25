// Runs after `next build`. The pages are plain HTML that works alone, so this takes out the 180 KB of framework scripts that Next.js adds.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const out = path.resolve(import.meta.dirname, "..", "out");
for (const folder of ["_next", "_not-found"]) rmSync(path.join(out, folder), { recursive: true });
let pages = 0;
for (const name of readdirSync(out, { recursive: true })) {
  const file = path.join(out, name);
  if (/(^|[\\/])(index|__next\..*)\.txt$/.test(name)) rmSync(file); // the framework's copies of each page
  if (!name.endsWith(".html")) continue;
  const html = readFileSync(file, "utf8")
    .replace(/<script\b(?![^>]*\bdata-site\b)[^>]*>[\s\S]*?<\/script>/g, "")
    .replace(/<link\b[^>]*\bhref="\/_next\/[^>]*>/g, "");
  if (html.includes("/_next/") || html.includes("__next_f")) throw new Error(`${name} still needs a framework file`);
  writeFileSync(file, html);
  pages++;
}
// What reads a CV. The Search page asks for it only when someone chooses a file. Mozilla's PDF reader is used unchanged; its "legacy" build runs in older browsers.
const site = path.resolve(import.meta.dirname, ".."), read = path.join(out, "read"), pdf = path.join(site, "node_modules", "pdfjs-dist");
mkdirSync(read);
for (const name of ["cv.js", "guess.js"]) cpSync(path.join(site, "scripts", name), path.join(read, name));
for (const name of ["pdf", "pdf.worker"]) cpSync(path.join(pdf, "legacy", "build", `${name}.min.mjs`), path.join(read, `${name}.mjs`));
cpSync(path.join(pdf, "LICENSE"), path.join(read, "pdf-license.txt"));
console.log(`${pages} finished pages in website/out/`);
