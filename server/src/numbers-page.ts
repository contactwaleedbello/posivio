import { createHash, timingSafeEqual } from "node:crypto";
import type { Request, RequestHandler } from "express";
import type { PosivioAuthProvider } from "./auth.js";
import { ASSISTANTS, FROM_PAGES, SHOW_FROM, type Numbers } from "./numbers.js";

const NAMES: Record<string, string> = { claude: "Claude", chatgpt: "ChatGPT", gemini: "Gemini", "claude-code": "Claude Code", cursor: "Cursor", other: "Other" };
const RELEASES = "https://api.github.com/repos/contactwaleedbello/posivio/releases?per_page=100";
const MIN_PASSWORD = 12;
const WINDOW_MS = 10 * 60 * 1000;

/** Gives each address so many tries in 10 minutes. Addresses stay in memory and are dropped after that. */
function limiter(max: number) {
  let tries = new Map<string, number>();
  setInterval(() => (tries = new Map()), WINDOW_MS).unref();
  const spent = (req: Request) => tries.get(req.ip ?? "") ?? 0;
  return { over: (req: Request) => spent(req) >= max, spend: (req: Request) => void tries.set(req.ip ?? "", spent(req) + 1) };
}

/** Takes one word from one of our own pages. It always answers the same, so it tells nobody what was counted. */
export function countFromPages(numbers: Numbers, origin: string): RequestHandler {
  const limit = limiter(120);
  return async (req, res) => {
    let word = "";
    const size = Number(req.headers["content-length"]);
    if (size > 0 && size <= 40) for await (const chunk of req) word += chunk;
    const person = !/bot|crawl|spider|headless|preview|monitor/i.test(req.headers["user-agent"] ?? "bot");
    if (person && req.headers.origin === origin && FROM_PAGES.has(word) && !limit.over(req)) {
      limit.spend(req);
      numbers.add(word);
    }
    res.sendStatus(204);
  };
}

const hash = (text: string) => createHash("sha256").update(text).digest();
const cell = (n: number | string) => `<td>${typeof n === "number" ? n.toLocaleString("en-GB") : n}</td>`;

/** The Claude Desktop file is downloaded from GitHub, which keeps its own count. Asked for at most once an hour. */
function downloadCounter(): () => Promise<number | undefined> {
  let known: { n?: number; at: number } | undefined;
  return async () => {
    if (known && Date.now() - known.at < 60 * 60 * 1000) return known.n;
    try {
      const answer = await fetch(RELEASES, { headers: { "User-Agent": "posivio" }, signal: AbortSignal.timeout(3_000) });
      const releases = (await answer.json()) as { assets: { download_count: number }[] }[];
      known = { n: releases.flatMap((r) => r.assets).reduce((sum, a) => sum + a.download_count, 0), at: Date.now() };
    } catch {
      known = { n: known?.n, at: Date.now() }; // GitHub did not answer: show the last count, or none, and try again in an hour
    }
    return known.n;
  };
}

/** The owner's page, behind a password. */
export function numbersPage(numbers: Numbers, provider: PosivioAuthProvider, password = ""): RequestHandler {
  const limit = limiter(20);
  const downloads = downloadCounter();
  const page = (body: string) => `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Numbers · Posivio</title><style>${CSS}</style></head><body><main>${body}</main></body></html>`;

  return async (req, res) => {
    res.set({
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    }).type("html");
    if (password.length < MIN_PASSWORD) {
      res.status(503).send(page(`<h1>Numbers</h1><p>Set NUMBERS_PASSWORD first. Use ${MIN_PASSWORD} characters or more.</p>`));
      return;
    }
    if (limit.over(req)) {
      res.status(429).send(page("<h1>Too many tries</h1><p>Wait 10 minutes.</p>"));
      return;
    }
    const [, given] = /^Basic (.+)$/i.exec(req.headers.authorization ?? "") ?? [];
    const right = !!given && timingSafeEqual(hash(Buffer.from(given, "base64").toString().replace(/^[^:]*:/, "")), hash(password)); // any user name will do
    if (!right) {
      if (given) limit.spend(req);
      res.status(401).set("WWW-Authenticate", 'Basic realm="Posivio numbers", charset="UTF-8"').send(page("<h1>Numbers</h1><p>Enter the password to see them.</p>"));
      return;
    }

    const spans = [1, 7, 30, Infinity];
    const row = (label: string, count: (days: number) => number, inner = false) => `<tr${inner ? ' class="inner"' : ""}><th scope="row">${label}</th>${spans.map((d) => cell(count(d))).join("")}</tr>`;
    const of = (label: string, name: string, inner = false) => row(label, (d) => numbers.total(name, d), inner);
    const each = (prefix: string, ids: readonly string[]) => ids.filter((id) => numbers.total(`${prefix}:${id}`)).map((id) => of(NAMES[id], `${prefix}:${id}`, true)).join("");
    const table = (heading: string, rows: string) => `<h2>${heading}</h2><div class="wide" tabindex="0" role="region" aria-label="${heading}"><table><thead><tr><td></td><th scope="col">Today</th><th scope="col">7 days</th><th scope="col">30 days</th><th scope="col">All time</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    const files = await downloads();
    const daily = Array.from({ length: 14 }, (_, ago) => {
      const date = new Date(Date.now() - ago * 86_400_000).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
      return `<tr><th scope="row">${date}</th>${["visit", "copy", "search", "answer:search"].map((name) => cell(numbers.on(ago, name))).join("")}</tr>`;
    }).join("");

    res.send(page(`<h1>Numbers</h1>
<p>Counting since ${new Date(numbers.since).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}.${numbers.saved ? "" : " <strong>These are not being saved. A restart will empty them.</strong>"}</p>
<p>${numbers.answered < SHOW_FROM ? `Homepage: ${numbers.answered} of ${SHOW_FROM} searches answered. The number appears there at ${SHOW_FROM}.` : `Homepage: ${numbers.answered.toLocaleString("en-GB")} funding searches answered.`}</p>
${table("Assistants", [
  row("In use", (d) => (d === Infinity ? numbers.total("used") : provider.inUse(d))),
  of("Came back another day", "used-again"),
  of("Searches", "answer:search"),
  of("Searches with no match", "answer:search-none"),
  of("Listings read", "answer:details"),
  of("Tips given", "answer:tips"),
  of("Connections", "connect") + each("connect", [...ASSISTANTS, "other"]),
].join(""))}
${table("Website", [
  of("Visits", "visit"),
  of("New visitors", "new"),
  of("Came back another day", "returned"),
  of("Copied the link", "copy"),
  of("Opened an assistant", "open") + each("open", ASSISTANTS),
  of("Searches", "search"),
  of("Searches with no full match", "search-none"),
  of("Went on to a listing's own page", "official"),
].join(""))}
<p>Claude Desktop file: ${files === undefined ? "GitHub did not answer" : `${files.toLocaleString("en-GB")} downloads`}.</p>
<h2>Last 14 days</h2><div class="wide" tabindex="0" role="region" aria-label="Last 14 days"><table><thead><tr><td></td><th scope="col">Visits</th><th scope="col">Copies</th><th scope="col">Searches</th><th scope="col">Assistant searches</th></tr></thead><tbody>${daily}</tbody></table></div>
<p>A visit is one browser on one day. One person with a phone and a laptop counts twice. Someone who reconnects an assistant counts as a new connection. Days change at midnight UTC.</p>`));
  };
}

const CSS = `:root{color-scheme:light dark;--ink:#102c23;--muted:#56635e;--rule:#dde3e0;--bg:#fff}
@media(prefers-color-scheme:dark){:root{--ink:#eef2f0;--muted:#a3b0aa;--rule:#2b3632;--bg:#0f1412}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:1rem/1.55 system-ui,sans-serif}
main{max-width:820px;margin:auto;padding:48px 20px 80px}h1{margin:0;font-size:2.5rem;letter-spacing:-.04em;line-height:1.1}h2{margin:48px 0 8px;font-size:1.25rem}
p{max-width:38em;color:var(--muted)}strong{color:var(--ink)}.wide{overflow-x:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{padding:10px 0 10px 16px;text-align:right;white-space:nowrap;border-bottom:1px solid var(--rule)}thead th{font-weight:400;color:var(--muted)}
tbody th{padding-left:0;text-align:left;font-weight:600}.inner th{padding-left:20px;font-weight:400}.inner{color:var(--muted)}
@media(max-width:560px){th{white-space:normal}th,td{padding-left:12px}}`;
