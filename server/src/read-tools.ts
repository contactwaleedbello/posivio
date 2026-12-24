import { hasReviewerEvidence, officialCheckDate } from "./review.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { findOpportunity } from "./data.js";
import type { Opportunity } from "./types.js";
import { deadlineLabel, linkLabel, OPPORTUNITY_TYPES, scopeLabel, SCOPES } from "./types.js";
import { searchOpportunities } from "./search.js";
import { getTips } from "./tips.js";

function verificationLabel(o: Opportunity): string {
  if (hasReviewerEvidence(o.review)) return "Details checked";
  const date = officialCheckDate(o.official_check);
  return date ? `Deadline and amount matched the official government page on ${date}; eligibility not checked` : "Unverified";
}

function formatSummary(o: Opportunity): string {
  const deadline = deadlineLabel(o);
  const funding = o.funding_amount || "Not stated";
  return [
    `• ${o.title}`,
    `    id: ${o.id}`,
    `    type: ${o.type}  |  scope: ${scopeLabel(o)}${o.country ? ` (${o.country})` : ""}`,
    `    organization: ${o.organization}`,
    `    deadline: ${deadline}`,
    `    funding: ${funding}`,
    `    verification: ${verificationLabel(o)}`,
    `    ${linkLabel(o)}: ${o.application_link}`,
  ].join("\n");
}

function formatDetail(o: Opportunity): string {
  return [
    `# ${o.title}`,
    ``,
    `Organization: ${o.organization}`,
    `Type: ${o.type}`,
    `Scope: ${scopeLabel(o)}${o.country ? ` — ${o.country}` : ""}${o.region ? ` (${o.region})` : ""}`,
    `Category: ${o.category}`,
    `Deadline: ${deadlineLabel(o)}`,
    `Funding: ${o.funding_amount || "Not stated"}`,
    `Status: ${o.status}`,
    `Verification: ${verificationLabel(o)}`,
    ``,
    `## Description`,
    o.description,
    ``,
    `## Eligibility`,
    ...(o.eligibility?.length ? o.eligibility.map((e) => `- ${e}`) : ["- Not specified"]),
    ``,
    `## ${linkLabel(o)}`,
    o.application_link,
    ``,
    `## Themes`,
    (o.theme?.length ? o.theme : ["general"]).map((t) => `- ${t}`).join("\n"),
    ``,
    `## Source`,
    o.source,
  ].join("\n");
}

export function registerReadTools(server: McpServer, loadOpportunities: () => Opportunity[]): void {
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
          .optional()
          .describe("Only include opportunities with a deadline on or before this date (YYYY-MM-DD)."),
        deadline_after: z
          .string()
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
      const results = searchOpportunities(all, {
        query: args.query,
        type: args.type,
        scope: args.scope,
        country: args.country,
        theme: args.theme,
        deadlineBefore: args.deadline_before,
        deadlineAfter: args.deadline_after,
        openOnly: args.open_only,
        limit: args.limit,
      });

      if (results.length === 0) {
        return {
          content: [
            {
              type: "text" as const,
              text: "No matching opportunities found. Try broadening your search (remove filters or use fewer keywords).",
            },
          ],
        };
      }

      const text =
        `Found ${results.length} opportunity(s):\n\n` + results.map(formatSummary).join("\n\n") +
        `\n\nUse get_opportunity with an id for full details, eligibility, and tips.`;

      return { content: [{ type: "text" as const, text }] };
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
      const requestedId = args.opportunity_id?.trim().toLowerCase();
      const opp = args.opportunity_id !== undefined
        ? all.find((item) => item.id.toLowerCase() === requestedId)
        : args.title
          ? findOpportunity(all, args.title)
          : undefined;

      if (!opp) {
        return {
          content: [
            {
              type: "text" as const,
              text:
                `Opportunity not found (${args.opportunity_id ?? args.title ?? "no ID or title supplied"}). Use search_opportunities to list available opportunities.`,
            },
          ],
        };
      }

      return { content: [{ type: "text" as const, text: formatDetail(opp) }] };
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
      const opp = args.opportunity_id ? findOpportunity(all, args.opportunity_id) : undefined;

      const tips = getTips(opp, args.type, args.theme ? [args.theme] : []);
      const heading = opp
        ? `Application tips for "${opp.title}" (${opp.type}):`
        : `Application tips for a ${args.type || "general"} opportunity${args.theme ? ` (${args.theme})` : ""}:`;

      const text = heading + "\n\n" + tips.map((t) => `- ${t}`).join("\n");

      return { content: [{ type: "text" as const, text }] };
    },
  );
}
