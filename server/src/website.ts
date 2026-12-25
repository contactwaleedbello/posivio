import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import type { RequestHandler } from "express";

// Every page is one file, so the browser is told to refuse anything from another site.
// "connect-src" lets it report to /count on this server. A CV is read by scripts under /read/.
const HEADERS = {
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'self'; worker-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-cache", // always ask, so a new version shows at once; an unchanged page costs a 304
  Vary: "Accept, Accept-Encoding",
};

// A page that shows live numbers has this where they go. It stays hidden while there are none.
const SLOT = '<section data-live="" hidden=""></section>';

/**
 * Serves the built website (`website/out/`) beside the connector.
 * The pages are read once and kept compressed. Only those in `live` change while the server runs:
 * each is given the HTML that takes the place of its slot.
 * Only files found then can be served: no address is ever turned into a file path.
 */
export function serveWebsite(folder: string, live: Record<string, () => string | Promise<string>> = {}): RequestHandler {
  const files = new Map<string, Buffer>();
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    files.set(`/${path.relative(folder, file).split(path.sep).join("/")}`, gzipSync(readFileSync(file)));
  }
  const missing = files.get("/404.html");
  files.delete("/404.html");

  const slots = new Map<string, { page: string; shown: string }>();
  for (const name of Object.keys(live)) {
    const file = files.get(name);
    if (file) slots.set(name, { page: gunzipSync(file).toString(), shown: "" });
  }
  const update = async (name: string) => {
    const slot = slots.get(name);
    const html = slot && (await live[name]());
    if (!slot || html === undefined || html === slot.shown) return;
    slot.shown = html;
    files.set(name, gzipSync(slot.page.replace(SLOT, () => html || SLOT)));
  };

  return async (req, res, next) => {
    // Programs that ask for JSON get the server's own answers.
    if ((req.method !== "GET" && req.method !== "HEAD") || !req.accepts("html")) return next();
    const name = req.path.endsWith("/") ? `${req.path}index.html` : req.path;
    if (files.has(`${name}/index.html`)) {
      const query = req.originalUrl.indexOf("?");
      return res.redirect(301, `${name}/${query < 0 ? "" : req.originalUrl.slice(query)}`);
    }
    await update(name);
    const body = files.get(name) ?? missing;
    if (!body) return next();
    res.status(files.has(name) ? 200 : 404).set(HEADERS).type(files.has(name) ? path.extname(name) : "html");
    if (!req.acceptsEncodings("gzip")) return res.send(gunzipSync(body));
    res.set("Content-Encoding", "gzip").send(body);
  };
}
