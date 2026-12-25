import { hasReviewerEvidence, officialCheckDate } from "./review.js";
import { say } from "./words.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { findOpportunity } from "./data.js";
import type { Opportunity } from "./types.js";
import { deadlineLabel, isClosed, linkLabel, OPPORTUNITY_TYPES, scopeLabel, SCOPES } from "./types.js";
import { searchOpportunities } from "./search.js";
import { getTips } from "./tips.js";

function verificationLabel(o: Opportunity): string {
  if (o.review) return hasReviewerEvidence(o.review) ? say("K-19", { checkedDate: o.review.date }) : say("K-16");
  if (o.official_check) {
    const checkDate = officialCheckDate(o.official_check);
    return checkDate ? say("P-20", { checkDate }) : say("K-16");
  }
  return say(o.added_by === "collector" ? "K-188" : "K-187");
}

const fundingLabel = (o: Opportunity) => (!o.funding_amount ? say("K-13") : typeof o.funding_amount === "string" ? o.funding_amount : say("K-156"));
const byId = (all: Opportunity[], id: string) => all.find((o) => o.id.toLowerCase() === id.trim().toLowerCase());
const reply = (text: string) => ({ content: [{ type: "text" as const, text }] });

function formatSummary(o: Opportunity): string {
  return [
    `• ${o.title}`,
    `    id: ${o.id}`,
    `    type: ${o.type}  |  scope: ${scopeLabel(o)}${o.country ? ` (${o.country})` : ""}`,
    `    organization: ${o.organization || say("K-157")}`,
    `    deadline: ${deadlineLabel(o)}`,
    `    funding: ${fundingLabel(o)}`,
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

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** `answered` runs each time a tool gives an answer. It is told which tool, and never what was asked. */
export function registerReadTools(server: McpServer, loadOpportunities: () => Opportunity[], answered: (what: "search" | "search-none" | "details" | "tips") => void = () => {}): void {
  // ---------------------------------------------------------------------------
  // search_opportunities
  // ---------------------------------------------------------------------------
  server.registerTool(
    "search_opportunities",
    {
      title: "Search opportunities",
      description:
        "Search for available fellowships, grants, seminars, and events that a person or non-profit is eligible to apply for. " +
        "Returns results in priority order: global → africa → thematic → country → unknown, so a user is never limited to their own country. " +
        "Scope 'unknown' means Posivio could not tell from the listing who can apply: tell the user to check before applying. " +
        "Use this whenever someone wants to find funding or development opportunities. " +
        "Results identify source listings and unknown deadlines when application details are unavailable.",
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe("Free-text search across titles, descriptions, organizations, themes, and eligibility."),
        type: z
          .enum(OPPORTUNITY_TYPES)
          .optional()
          .describe("Filter by opportunity type: grant, fellowship, seminar, event, or other."),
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
      const matches = searchOpportunities(all, options);

      if (!matches.length) {
        answered("search-none");
        // A listing that matches but has closed is not the same as no match.
        const hidden = args.open_only === false ? 0 : searchOpportunities(all, { ...options, openOnly: false }).length;
        const term = args.query?.trim();
        return reply([hidden && term ? say("N-03", { term }) : say("K-192"), hidden && say("K-162", { hidden })].filter(Boolean).join("\n"));
      }

      const shown = matches.slice(0, args.limit ?? 10);
      return reply([
        say("K-191", { shown: shown.length, matches: matches.length }),
        ...shown.map(formatSummary),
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
