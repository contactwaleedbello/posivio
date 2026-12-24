// Serves out/ the way a static host does: a folder gives its index.html, anything else gives 404.html.
import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const kinds = { ".html": "text/html; charset=utf-8", ".json": "application/json", ".txt": "text/plain; charset=utf-8" };

export function serve(port = 0, folder = fileURLToPath(new URL("../out/", import.meta.url))) {
  const server = createServer((request, response) => {
    let file = join(folder, "404.html"), status = 404;
    try {
      const { pathname, search } = new URL(request.url, "http://localhost");
      const asked = normalize(join(folder, decodeURIComponent(pathname)));
      if (asked.startsWith(folder)) {
        if (statSync(asked).isFile()) [file, status] = [asked, 200];
        else if (pathname.endsWith("/")) { statSync(join(asked, "index.html")); [file, status] = [join(asked, "index.html"), 200]; }
        else return response.writeHead(308, { location: `${pathname}/${search}` }).end();
      }
    } catch { /* there is no such file, so the not-found page is sent */ }
    const type = kinds[extname(file)] ?? "application/octet-stream";
    response.writeHead(status, { "content-type": type, "content-encoding": "gzip" }).end(gzipSync(readFileSync(file)));
  });
  return new Promise((ready) => server.listen(port, "127.0.0.1", () => ready(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = await serve(Number(process.env.PORT) || 3000);
  console.log(`http://localhost:${server.address().port}/`);
}
