import { hasReviewerEvidence, officialCheckDate } from "./review.js";
import { REASONS, REQUEST, say } from "./words.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { findOpportunity } from "./data.js";
import type { Opportunity } from "./types.js";
import { deadlineLabel, isClosed, linkLabel, OPPORTUNITY_TYPES, scopeLabel, SCOPES } from "./types.js";
import { searchOpportunities } from "./search.js";
import { getTips } from "./tips.js";
import { FIT, TOPICS } from "./fit.js";
import { forMatching } from "./listing.js";
import { inWords, matches as matching, rate, reason } from "./match.js";
import { findPlace } from "./place.js";

function verificationLabel(o: Opportunity): string {
  if (o.added_by === "government") return say("C-08", { readDate: o.added_at });
  if (o.review) return hasReviewerEvidence(o.review) ? say("K-19", { checkedDate: o.review.date }) : say("K-16");
  if (o.official_check) {
    const checkDate = officialCheckDate(o.official_check);
    return checkDate ? say("P-20", { checkDate }) : say("K-16");
  }
  if (o.added_by === "assistant") return say("C-10", { readDate: o.added_at });
  return say(o.added_by === "collector" ? "K-188" : "K-187");
}

const fundingLabel = (o: Opportunity) => (!o.funding_amount ? say("K-13") : typeof o.funding_amount === "string" ? o.funding_amount : say("K-156"));
const byId = (all: Opportunity[], id: string) => all.find((o) => o.id.toLowerCase() === id.trim().toLowerCase());
const reply = (text: string) => ({ content: [{ type: "text" as const, text }] });

/** How much was looked through, and where it comes from. */
function looked(open: Opportunity[]): string {
  const read = open.filter((o) => o.added_by === "government");
  if (!read.length) return say("C-05", { n: open.length });
  return say("C-09", { n: open.length, own: open.length - read.length, government: read.length, readDate: read.reduce((day, o) => (o.added_at > day ? o.added_at : day), "") });
}

function formatSummary(o: Opportunity, fits?: string): string {
  return [
    `• ${o.title}`,
    `    id: ${o.id}`,
    `    type: ${o.type}  |  scope: ${scopeLabel(o)}${o.country ? ` (${o.country})` : ""}`,
    `    organization: ${o.organization || say("K-157")}`,
    `    deadline: ${deadlineLabel(o)}`,
    `    funding: ${fundingLabel(o)}`,
    ...(fits ? [`    fits: ${fits}`] : []),
    `    verification: ${verificationLabel(o)}`,
    `    ${linkLabel(o)}: ${o.application_link}`,
  ].join("\n");
}

function formatDetail(o: Opportunity): string {
  return [
    `# ${o.title}`,
    ``,
    `Organization: ${o.organization || say("K-157")}`,
    `Type: ${o.type}`,
    `Scope: ${scopeLabel(o)}${o.country ? ` — ${o.country}` : ""}${o.region ? ` (${o.region})` : ""}`,
    `Category: ${o.category}`,
    `Deadline: ${deadlineLabel(o)}`,
    `Funding: ${fundingLabel(o)}`,
    `Status: ${isClosed(o) ? "closed" : o.status}`,
    `Verification: ${verificationLabel(o)}`,
    ``,
    `## Description`,
    o.description,
    ``,
    `## Eligibility`,
    ...(o.eligibility?.length ? o.eligibility.map((e) => `- ${e}`) : [say("K-18")]),
    ``,
    `## ${linkLabel(o)}`,
    o.application_link,
    ``,
    `## Themes`,
    (o.theme?.length ? o.theme : ["general"]).map((t) => `- ${t}`).join("\n"),
    ``,
    `## Source`,
    o.source,
    ``,
    say("K-65"),
  ].join("\n");
}

const READ_ONLY = { readOnlyHint: true, openWorldHint: false };
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** `answered` runs each time a tool gives an answer. It is told which tool, and never what was asked. */
export function registerReadTools(server: McpServer, loadOpportunities: () => Opportunity[], answered: (what: "match" | "match-none" | "search" | "search-none" | "details" | "tips") => void = () => {}): void {
  // ---------------------------------------------------------------------------
  // find_matches
  // ---------------------------------------------------------------------------
  server.registerTool(
    "find_matches",
    {
      title: "Find what fits an applicant",
      description:
        "Find open fellowships, grants, internships, seminars and events that one applicant can apply for. " +
        "It leaves out every listing that rules the applicant out, by who can apply or where, and puts the closest fit first. " +
        "Each result says why it fits, or what the listing does not state. " +
        "Use it when someone asks what they are eligible for, or wants funding for themselves or their organisation. " +
        "It covers the listings that Posivio holds: its own, and where the server reads them each day, open grants from the United States and United Kingdom governments and the European Union.",
      inputSchema: {
        who: z.enum(FIT.who as [string, ...string[]]).describe("Who is applying: a person, a student, a researcher, a nonprofit, a business, or a public body such as a council."),
        country: z.string().min(1).describe("Where the applicant is, such as Kenya. In the United Kingdom, give the nation, such as Scotland."),
        topics: z.array(z.enum(TOPICS as [string, ...string[]])).optional().describe("What the work or study is about. Leave it out for every topic."),
        want: z.enum(["money", "study", "training", "any"]).optional().describe("What would help: money (grants), study (fellowships, scholarships and internships), training (seminars and events), or any. Defaults to any."),
        women: z.boolean().optional().describe("True when the applicant is a woman, or women lead the organisation. Leave it out when not known."),
        under_35: z.boolean().optional().describe("True when the applicant is under 35, or under-35s lead the organisation. Leave it out when not known."),
        limit: z.number().int().min(1).max(25).optional().describe("Maximum number of results to return (1–25). Defaults to 5."),
      },
      annotations: READ_ONLY,
    },
    async (args) => {
      const home = findPlace(args.country);
      if (!home) return reply(say("C-06", { requested: args.country.trim() }));

      const open = loadOpportunities().filter((o) => !isClosed(o)), today = new Date().toISOString().slice(0, 10);
      const listings = open.map((o) => ({ ...forMatching(o), o })), told = { women: args.women, "under-35": args.under_35 };
      const only = FIT.only.filter((rule) => told[rule as keyof typeof told]), unsaid = FIT.only.filter((rule) => told[rule as keyof typeof told] === undefined);
      const you = { who: args.who, place: home.place, groups: home.groups, topics: args.topics ?? [], want: args.want ?? "any", only };
      const found = matching(listings, you, today) as { l: (typeof listings)[number]; misses: number; as: string | null; at: string | null; leads: boolean; team: string }[];
      const who = REASONS.forWho[args.who as keyof typeof REASONS.forWho], country = inWords(home.place);
      // Listings that would fit too, if the applicant were a woman or under 35. Nobody has said.
      const more = unsaid.length ? listings.filter((l) => !rate(l, you, today) && rate(l, { ...you, only: [...only, ...unsaid] }, today)?.misses === 0).length : 0;
      const also = more ? say("C-03", { n: more }) : "";

      answered("match");
      if (!found.length) {
        answered("match-none");
        return reply([say("C-07", { n: open.length, who, country }), also].filter(Boolean).join("\n\n"));
      }
      const shown = found.slice(0, args.limit ?? 5);
      return reply([
        found.some((m) => m.misses) ? say("C-02") : say("C-01", { shown: shown.length, matches: found.length, who, country }),
        ...shown.map((m) => formatSummary(m.l.o, reason(m, REASONS))),
        also,
        say("C-04"),
        say("K-65"),
        looked(open),
      ].filter(Boolean).join("\n\n"));
    },
  );

  // A request that people pick for themselves. It adds a web search, which only the assistant can do.
  server.registerPrompt(
    "find_funding",
    {
      title: "Find funding for me",
      description: "Looks in Posivio first, then searches the web for more.",
      argsSchema: { about: z.string().optional().describe("Who you are, where, and what it's for") },
    },
    ({ about }) => ({ messages: [{ role: "user", content: { type: "text", text: about?.trim() ? `${REQUEST}\n\nAbout me: ${about.trim()}` : REQUEST } }] }),
  );

  // ---------------------------------------------------------------------------
  // search_opportunities
  // ---------------------------------------------------------------------------
  server.registerTool(
    "search_opportunities",
    {
      title: "Search opportunities",
      description:
        "Look up Posivio's fellowships, grants, internships, seminars and events by words, type, country, theme or deadline. " +
        "With words, the closest fit comes first, and what people in Africa can apply for comes before the rest unless the words name another place. It reads a subject, a place, a kind of applicant and a kind of funding, such as 'health grants for NGOs in Kenya', and says so when nothing has all of them. " +
        "Without words, results come in priority order: global → africa → thematic → country → unknown, so a user is never limited to their own country. " +
        "To check what one applicant can apply for, find_matches is more exact. " +
        "Scope 'unknown' means Posivio could not tell from the listing who can apply: tell the user to check before applying. " +
        "Use this when someone names a subject, a funder or a programme. " +
        "Results identify source listings and unknown deadlines when application details are unavailable.",
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe("What to look for, in plain words, such as 'gender-based violence' or 'scholarships for Nigerians'. A country here also finds what is open worldwide."),
        type: z
          .enum(OPPORTUNITY_TYPES)
          .optional()
          .describe("Filter by opportunity type: grant, fellowship, internship, seminar, event, or other."),
        scope: z
          .enum(SCOPES)
          .optional()
          .describe("Filter by scope: global, africa, thematic, country, or unknown."),
        country: z
          .string()
          .optional()
          .describe("Filter to opportunities restricted to a specific country (e.g. 'Nigeria')."),
        theme: z
          .string()
          .optional()
          .describe("Filter by theme or focus area (e.g. 'climate', 'women', 'education', 'entrepreneurship')."),
        deadline_before: z
          .string()
          .regex(DAY, "Use a date such as 2027-01-31")
          .optional()
          .describe("Only include opportunities with a deadline on or before this date (YYYY-MM-DD)."),
        deadline_after: z
          .string()
          .regex(DAY, "Use a date such as 2027-01-31")
          .optional()
          .describe("Only include opportunities with a deadline on or after this date (YYYY-MM-DD)."),
        open_only: z
          .boolean()
          .optional()
          .describe("Only include open or upcoming opportunities (exclude closed). Defaults to true."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(25)
          .optional()
          .describe("Maximum number of results to return (1–25). Defaults to 10."),
      },
      annotations: READ_ONLY,
    },
    async (args) => {
      const all = loadOpportunities();
      answered("search");
      const options = {
        query: args.query,
        type: args.type,
        scope: args.scope,
        country: args.country,
        theme: args.theme,
        deadlineBefore: args.deadline_before,
        deadlineAfter: args.deadline_after,
        openOnly: args.open_only,
      };
      const { found: matches, sure, near } = searchOpportunities(all, options);

      if (!matches.length || !sure) answered("search-none");
      if (!matches.length) {
        // A listing that matches but has closed is not the same as no match.
        const hidden = args.open_only === false ? 0 : searchOpportunities(all, { ...options, openOnly: false }).found.length;
        const term = args.query?.trim();
        return reply([hidden && term ? say("N-03", { term }) : say("K-192"), hidden && say("K-162", { hidden })].filter(Boolean).join("\n"));
      }

      const shown = matches.slice(0, args.limit ?? 10);
      return reply([
        near ? say("C-13", { term: args.query!.trim(), n: matches.length - near }) : sure ? say("K-191", { shown: shown.length, matches: matches.length }) : say("C-11", { term: args.query!.trim() }),
        ...shown.map((o) => formatSummary(o)),
        "Use get_opportunity with an id for full details, eligibility, and tips.",
        say("K-65"),
      ].join("\n\n"));
    },
  );

  // ---------------------------------------------------------------------------
  // get_opportunity
  // ---------------------------------------------------------------------------
  server.registerTool(
    "get_opportunity",
    {
      title: "Get opportunity details",
      description:
        "Get full details, eligibility, and application information or a source listing for a single opportunity. " +
        "Use this after search_opportunities, or when someone asks about a specific program by name.",
      inputSchema: {
        opportunity_id: z
          .string()
          .optional()
          .describe("The opportunity_id returned by search_opportunities (e.g. 'rhodes-scholarship')."),
        title: z
          .string()
          .optional()
          .describe("The title/name of the opportunity, if you don't have the opportunity_id."),
      },
      annotations: READ_ONLY,
    },
    async (args) => {
      const all = loadOpportunities();
      answered("details");
      const opp = args.opportunity_id !== undefined
        ? byId(all, args.opportunity_id)
        : args.title
          ? findOpportunity(all, args.title)
          : undefined;

      return reply(opp ? formatDetail(opp) : say("K-193", { requested: args.opportunity_id ?? args.title ?? "" }));
    },
  );

  // ---------------------------------------------------------------------------
  // get_application_tips
  // ---------------------------------------------------------------------------
  server.registerTool(
    "get_application_tips",
    {
      title: "Get application tips",
      description:
        "Get suggestions on what to use or do to strengthen an application — tailored to the opportunity type, theme, and eligibility. " +
        "Use this when someone wants advice on how to be successful in their application.",
      inputSchema: {
        opportunity_id: z
          .string()
          .optional()
          .describe("The opportunity_id returned by search_opportunities (e.g. 'rhodes-scholarship')."),
        type: z
          .enum(OPPORTUNITY_TYPES)
          .optional()
          .describe("Opportunity type, if no id is given (e.g. 'grant' or 'fellowship')."),
        theme: z.string().optional().describe("Focus area/theme, e.g. 'climate' or 'women'."),
      },
      annotations: READ_ONLY,
    },
    async (args) => {
      const all = loadOpportunities();
      answered("tips");
      const opp = args.opportunity_id === undefined ? undefined : byId(all, args.opportunity_id);
      if (args.opportunity_id !== undefined && !opp) return reply(say("K-193", { requested: args.opportunity_id }));

      const tips = getTips(opp, args.type, args.theme ? [args.theme] : []);
      const heading = opp
        ? `Application tips for "${opp.title}" (${opp.type}):`
        : `Application tips for a ${args.type || "general"} opportunity${args.theme ? ` (${args.theme})` : ""}:`;

      return reply(heading + "\n\n" + tips.map((t) => `- ${t}`).join("\n"));
    },
  );
}
