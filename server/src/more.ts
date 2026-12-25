import { gunzipSync, gzipSync } from "node:zlib";
import type { RequestHandler } from "express";
import { ideasIn } from "./find.js";
import { fitOf } from "./fit.js";
import type { Opportunity } from "./types.js";

const KEEP_MS = 10 * 60_000;
// Other names that people type for a place, as in website/lib/register.js.
const ALSO: Record<string, string> = { "United Kingdom": "UK Britain", England: "UK", Scotland: "UK", Wales: "UK", "United States": "US USA America" };

// Where the server reads grants each day, by the name people know.
const READ_FROM: Record<string, string> = { "www.grants.gov": "Grants.gov", "find-government-grants.service.gov.uk": "Find a grant", "ec.europa.eu": "EU Funding Portal" };

/** What the Search page needs to show a grant, to search for it and to match it. An empty part is left out. */
export function brief(o: Opportunity) {
  const { who, where, not, only, topics, research, team, lead } = fitOf(o), some = (list: string[]) => (list.length ? list.join("|") : undefined);
  return {
    title: o.title, link: o.application_link, funder: o.organization || undefined, on: READ_FROM[new URL(o.source).host],
    amount: o.funding_amount ?? undefined, until: o.deadline, type: o.type,
    text: [o.type, o.scope === "global" ? "worldwide" : o.country, ALSO[o.country ?? ""], ...o.tags, ...o.theme].filter(Boolean).join(" "),
    who: some(who), where: some(where), not: some(not), only: some(only), topics: some(topics), about: some(ideasIn([o.title, o.description, ...o.eligibility, ...o.tags].join(" "))), research: research || undefined, team: team || undefined, lead: some(lead),
  };
}

/** Serves the grants as one small file that is the same for everyone, so it says nothing about who asks. */
export function forWebsite(grants: () => Opportunity[]): RequestHandler {
  let body: Buffer | undefined, made = 0;
  return (req, res) => {
    if (!body || Date.now() - made > KEEP_MS) { body = gzipSync(JSON.stringify(grants().map(brief))); made = Date.now(); }
    res.set({ "Cache-Control": "public, max-age=600", Vary: "Accept-Encoding", "X-Content-Type-Options": "nosniff" }).type("json");
    if (!req.acceptsEncodings("gzip")) return void res.send(gunzipSync(body));
    res.set("Content-Encoding", "gzip").send(body);
  };
}
