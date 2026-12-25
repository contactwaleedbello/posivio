import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import type { RequestHandler } from "express";

// Every page is one file that loads nothing else, so the browser is told to refuse anything more.
// "connect-src" lets it report to /count on this server.
const HEADERS = {
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-cache", // always ask, so a new version shows at once; an unchanged page costs a 304
  Vary: "Accept, Accept-Encoding",
};

// The homepage has this line, hidden and with no number in it, until there is one to show.
const LINE = '<p class="quiet" id="answered" hidden=""><strong></strong>';

/**
 * Serves the built website (`website/out/`) beside the connector.
 * The pages are read once and kept compressed. Only the homepage changes while the server runs,
 * when `answered` gives a new number of searches to show.
 * Only files found then can be served: no address is ever turned into a file path.
 */
export function serveWebsite(folder: string, answered: () => number | undefined = () => undefined): RequestHandler {
  const files = new Map<string, Buffer>();
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    files.set(`/${path.relative(folder, file).split(path.sep).join("/")}`, gzipSync(readFileSync(file)));
  }
  const missing = files.get("/404.html");
  files.delete("/404.html");

  const home = files.get("/index.html") && gunzipSync(files.get("/index.html")!).toString();
  let shown: number | undefined;
  const updateHome = () => {
    const n = answered();
    if (!home || n === shown) return;
    shown = n;
    const line = n === undefined ? LINE : LINE.replace(' hidden=""', "").replace("</strong>", `${n.toLocaleString("en-GB")}</strong>`);
    files.set("/index.html", gzipSync(home.replace(LINE, line)));
  };

  return (req, res, next) => {
    // Programs that ask for JSON get the server's own answers.
    if ((req.method !== "GET" && req.method !== "HEAD") || !req.accepts("html")) return next();
    const name = req.path.endsWith("/") ? `${req.path}index.html` : req.path;
    if (files.has(`${name}/index.html`)) {
      const query = req.originalUrl.indexOf("?");
      return res.redirect(301, `${name}/${query < 0 ? "" : req.originalUrl.slice(query)}`);
    }
    if (name === "/index.html") updateHome();
    const body = files.get(name) ?? missing;
    if (!body) return next();
    res.status(files.has(name) ? 200 : 404).set(HEADERS).type(files.has(name) ? path.extname(name) : "html");
    if (!req.acceptsEncodings("gzip")) return res.send(gunzipSync(body));
    res.set("Content-Encoding", "gzip").send(body);
  };
}
