import { lookup as resolve } from "node:dns";
import http, { type IncomingMessage } from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import type { RequestHandler } from "express";
import { guess } from "./guess.js";
import { limiter } from "./limiter.js";
import { decoded } from "./records.js";

// Reads a website once, to suggest answers to the Search page's questions. A browser may not read other sites, so the server does.
// It returns only the suggestions, and it keeps and logs nothing: not the address, not the words.
const SIZE = 800_000, TIME = 9_000, HOPS = 4, AT_ONCE = 3;

/** Addresses inside a private network, this machine's own, and others that are nobody's public website. */
const PRIVATE = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]] as const) PRIVATE.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) PRIVATE.addSubnet(net, bits, "ipv6");
const PUBLIC6 = new BlockList(); PUBLIC6.addSubnet("2000::", 3, "ipv6");
export const isPublic = (address: string) => (isIP(address) === 4 ? !PRIVATE.check(address, "ipv4") : isIP(address) === 6 && PUBLIC6.check(address, "ipv6") && !PRIVATE.check(address, "ipv6"));

// The check is on the address that the connection then uses, so a name cannot answer differently the second time.
export const publicOnly: LookupFunction = (host, options, done) =>
  resolve(host, { ...options, all: true }, (error, found) => {
    const open = error ? [] : found.filter((a) => isPublic(a.address));
    if (!open.length) return done(error ?? Object.assign(new Error("not a public address"), { code: "ENOTFOUND" }), "", 4);
    if (options.all) return (done as unknown as (e: null, all: typeof open) => void)(null, open);
    done(null, open[0].address, open[0].family);
  });

/** What someone typed, as an address that may be read. Its name must end in letters, so an address made of numbers is never one. */
export function publicSite(typed: string): URL | undefined {
  let url: URL;
  try { url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(typed) ? typed : `https://${typed}`); } catch { return; }
  const host = url.hostname;
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.port || !/\.[a-z][a-z\d-]*[a-z\d]$/i.test(host) || /\.(?:internal|local|localhost|lan|home|arpa|test|invalid|onion)$/i.test(host)) return;
  return url;
}

export type Get = (url: URL, signal: AbortSignal) => Promise<{ status: number; headers: Record<string, string | string[] | undefined>; body: Buffer }>;
export const getPage = (lookup: LookupFunction = publicOnly): Get => (url, signal) =>
  new Promise((done, fail) => {
    const headers = { Accept: "text/html", "Accept-Encoding": "identity", "Accept-Language": "en", "User-Agent": "Mozilla/5.0 (compatible)" };
    const req = (url.protocol === "https:" ? https : http).get(url, { lookup, signal, headers, agent: false }, (res: IncomingMessage) => {
      const parts: Buffer[] = []; let size = 0;
      const end = () => { done({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(parts) }); };
      if (!/^text\/html|^application\/xhtml/i.test(res.headers["content-type"] ?? "") || (res.headers["content-encoding"] ?? "identity") !== "identity") { end(); return void res.destroy(); }
      res.on("data", (part: Buffer) => { parts.push(part); size += part.length; if (size > SIZE) { end(); res.destroy(); } });
      res.on("end", end); res.on("error", fail);
    });
    req.on("error", fail);
  });

/** The words of a page, and the addresses it links to. It goes through the page once, so a hostile page cannot keep it busy. */
export function pageWords(html: string): { text: string; links: string[] } {
  const out: string[] = [], links: string[] = []; let at = 0;
  while (at < html.length) {
    const open = html.indexOf("<", at); if (open < 0) { out.push(html.slice(at)); break; }
    out.push(html.slice(at, open));
    if (html.startsWith("<!--", open)) { const end = html.indexOf("-->", open); if (end < 0) break; at = end + 3; continue; }
    const close = html.indexOf(">", open); if (close < 0) break;
    const tag = html.slice(open + 1, Math.min(close, open + 2_000)), name = /^\/?[a-z][a-z\d]*/i.exec(tag)?.[0].toLowerCase() ?? "";
    at = close + 1;
    if (["script", "style", "svg", "noscript", "template"].includes(name)) { const end = new RegExp(`</${name}`, "gi"); end.lastIndex = at; const found = end.exec(html); if (!found) break; at = found.index; continue; }
    if (name === "a") { const href = /\bhref\s*=\s*["']?([^"'\s>]+)/i.exec(tag)?.[1]; if (href && links.length < 400) links.push(href.replace(/&amp;/g, "&")); }
    if (name === "meta" && /\bname\s*=\s*["']?(?:description|keywords)/i.test(tag)) out.push(/\bcontent\s*=\s*"([^"]*)"/i.exec(tag)?.[1] ?? "", "\n");
    out.push(/^\/?(?:p|div|li|h\d|tr|br|section|article|header|footer|title|td|address|ul|nav)$/.test(name) ? "\n" : " ");
  }
  return { text: decoded(out.join("").slice(0, 200_000)).replace(/[^\S\n]+/g, " ").replace(/\s*\n\s*/g, "\n").slice(0, 60_000), links };
}

/** Reads the first page, then its "about" and "contact" pages. */
export async function readSite(typed: string, get: Get = getPage()): Promise<ReturnType<typeof guess> | undefined> {
  const start = publicSite(typed), signal = AbortSignal.timeout(TIME); if (!start) return;
  const open = async (from: URL) => {
    let url = from;
    for (let hop = 0; hop < HOPS; hop++) {
      const { status, headers, body } = await get(url, signal);
      if (status >= 300 && status < 400 && headers.location) { const next = publicSite(new URL(String(headers.location), url).href); if (!next) return; url = next; continue; }
      if (status !== 200 || !body.length) return;
      const set = /charset=["']?([\w-]+)/i.exec(String(headers["content-type"]))?.[1] ?? "utf-8"; let html: string;
      try { html = new TextDecoder(set).decode(body); } catch { html = body.toString(); }
      return { url, ...pageWords(html) };
    }
  };
  const first = (await open(start).catch(() => undefined)) ?? (/^https?:\/\//i.test(typed) ? undefined : await open(new URL(`http://${start.host}${start.pathname}`)).catch(() => undefined)); // some small sites have no https
  if (!first || first.text.trim().length < 40) return;
  const more = new Map<string, URL>();
  for (const link of first.links) {
    const url = URL.canParse(link, first.url) ? publicSite(new URL(link, first.url).href) : undefined, kind = url && /\/[\w-]*(?:about|contact|who-we-are)[\w-]*(?:\.\w+)?\/?$/i.exec(url.pathname)?.[0].replace(/.*(contact).*/i, "contact");
    if (url && kind && url.hostname === first.url.hostname) { const key = kind === "contact" ? kind : "about"; if (!more.has(key)) more.set(key, url); }
  }
  const others = await Promise.all([...more.values()].map((url) => open(url).catch(() => undefined)));
  return guess([first, ...others].map((p) => p?.text ?? "").join("\n"), first.url.hostname.toLowerCase());
}

/** POST /read-site, from our own pages only. The body is the address and nothing else. */
export function siteReader(origin: string, read = readSite): RequestHandler {
  const limit = limiter(10); let busy = 0;
  return async (req, res) => {
    res.set("Cache-Control", "no-store");
    let typed = ""; const size = Number(req.headers["content-length"]);
    if (size > 0 && size <= 300) for await (const chunk of req) typed += chunk;
    if (req.headers.origin !== origin || !publicSite(typed.trim())) return void res.sendStatus(400);
    if (busy >= AT_ONCE || limit.over(req)) return void res.sendStatus(429);
    limit.spend(req); busy++;
    try { const found = await read(typed.trim()); if (found) res.json(found); else res.sendStatus(422); } catch { res.sendStatus(422); } finally { busy--; }
  };
}
