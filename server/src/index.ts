import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  loadOpportunities,
  saveOpportunities,
  addOpportunity,
  findOpportunity,
  slugify,
} from "./data.js";
import type { Opportunity } from "./types.js";
import { deadlineLabel, linkLabel, OPPORTUNITY_TYPES, SCOPES } from "./types.js";
import { searchOpportunities } from "./search.js";
import { buildCalendarEvent } from "./calendar.js";
import { getTips } from "./tips.js";

const SERVER_NAME = "posivio";
const SERVER_VERSION = "0.1.1";

function formatSummary(o: Opportunity): string {
  const deadline = deadlineLabel(o);
  const funding = o.funding_amount || "Not stated";
  return [
    `• ${o.title}`,
    `    id: ${o.id}`,
    `    type: ${o.type}  |  scope: ${o.scope}${o.country ? ` (${o.country})` : ""}`,
    `    organization: ${o.organization}`,
    `    deadline: ${deadline}`,
    `    funding: ${funding}`,
    `    ${linkLabel(o)}: ${o.application_link}`,
  ].join("\n");
}

function formatDetail(o: Opportunity): string {
  return [
    `# ${o.title}`,
    ``,
    `Organization: ${o.organization}`,
    `Type: ${o.type}`,
    `Scope: ${o.scope}${o.country ? ` — ${o.country}` : ""}${o.region ? ` (${o.region})` : ""}`,
    `Category: ${o.category}`,
    `Deadline: ${deadlineLabel(o)}`,
    `Funding: ${o.funding_amount || "Not stated"}`,
    `Status: ${o.status}`,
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

const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

// ---------------------------------------------------------------------------
// search_opportunities
// ---------------------------------------------------------------------------
server.registerTool(
  "search_opportunities",
  {
    title: "Search opportunities",
    description:
      "Search for available fellowships, grants, seminars, and events that a person or non-profit is eligible to apply for. " +
      "Returns results in priority order: global → africa → thematic → country, so a user is never limited to their own country. " +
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
        .describe("Filter by scope: global, africa, thematic, or country."),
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
    const opp = args.opportunity_id
      ? findOpportunity(all, args.opportunity_id)
      : args.title
        ? findOpportunity(all, args.title)
        : undefined;

    if (!opp) {
      return {
        content: [
          {
            type: "text" as const,
            text:
              "Opportunity not found. Use search_opportunities to list available opportunities, or check the id/title.",
          },
        ],
      };
    }

    return { content: [{ type: "text" as const, text: formatDetail(opp) }] };
  },
);

// ---------------------------------------------------------------------------
// save_opportunity
// ---------------------------------------------------------------------------
server.registerTool(
  "save_opportunity",
  {
    title: "Save an opportunity",
    description:
      "Add a new opportunity to the dataset (crowdsourcing). Use this when someone shares or pastes an opportunity — a fellowship, grant, seminar, or event — that is not yet in the dataset. " +
      "Provide as many details as available; the tool stores it locally and returns a snippet you can contribute upstream via pull request.",
    inputSchema: {
      title: z.string().describe("The name/title of the opportunity."),
      type: z.enum(OPPORTUNITY_TYPES).describe("The type of opportunity."),
      organization: z.string().describe("The host or funding organization."),
      scope: z.enum(SCOPES).describe("The scope: global, africa, thematic, or country."),
      description: z.string().describe("A short description of the opportunity."),
      eligibility: z.string().describe("Eligibility criteria, as a short sentence or semicolon-separated list."),
      deadline: z
        .union([z.string().date(), z.literal("rolling")])
        .optional()
        .describe("YYYY-MM-DD, or 'rolling' if confirmed by the funder. Omit if unknown."),
      application_link: z.string().describe("The official application/portal URL."),
      funding_amount: z.string().optional().describe("Funding amount, e.g. 'up to $50,000'."),
      country: z.string().optional().describe("Country restriction, if scope is 'country'."),
      theme: z.string().optional().describe("Focus area/theme, e.g. 'climate' or 'women'."),
      tips: z.string().optional().describe("Any application tips, semicolon-separated."),
    },
  },
  async (args) => {
    const id = slugify(args.title);
    const opportunity: Opportunity = {
      id,
      title: args.title,
      type: args.type,
      organization: args.organization,
      scope: args.scope,
      country: args.country ?? null,
      region: null,
      theme: args.theme ? [args.theme] : [],
      category: args.type,
      description: args.description,
      eligibility: args.eligibility
        .split(";")
        .map((s) => s.trim())
        .filter(Boolean),
      deadline: args.deadline === "rolling" ? null : args.deadline ?? null,
      ...(args.deadline === "rolling" ? { rolling: true } : {}),
      application_link: args.application_link,
      funding_amount: args.funding_amount ?? null,
      tips: args.tips
        ? args.tips.split(";").map((s) => s.trim()).filter(Boolean)
        : [],
      tags: args.theme ? [args.theme] : [],
      source: args.application_link,
      added_by: "local-mcp-user",
      added_at: new Date().toISOString().slice(0, 10),
      status: "active",
    };

    const result = addOpportunity(opportunity);

    if (result.duplicate) {
      return {
        content: [
          {
            type: "text" as const,
            text: `An opportunity with id "${id}" already exists. Use get_opportunity with that id to view it, or save under a different title.`,
          },
        ],
      };
    }

    const snippet =
      `Saved "${args.title}" to ${result.path}.\n\n` +
      `To contribute it upstream, add this JSON object to data/opportunities.json and open a pull request:\n\n` +
      `\`\`\`json\n${JSON.stringify(opportunity, null, 2)}\n\`\`\``;

    return { content: [{ type: "text" as const, text: snippet }] };
  },
);

// ---------------------------------------------------------------------------
// schedule_application
// ---------------------------------------------------------------------------
server.registerTool(
  "schedule_application",
  {
    title: "Schedule an application reminder",
    description:
      "Create a calendar reminder for an opportunity's application deadline. Generates a downloadable .ics file (works in Google, Outlook, Apple Calendar) and a Google Calendar 'add event' link with reminders set in advance of the deadline. " +
      "Use this when someone wants to be reminded to apply before a deadline.",
    inputSchema: {
      opportunity_id: z
        .string()
        .optional()
        .describe("The opportunity_id returned by search_opportunities (e.g. 'rhodes-scholarship')."),
      title: z.string().optional().describe("The opportunity title, if you don't have the opportunity_id."),
      deadline: z.string().optional().describe("Deadline as YYYY-MM-DD, if not already in the dataset."),
      reminder_days: z
        .array(z.number().int().min(1))
        .optional()
        .describe("Days before the deadline to remind. Defaults to [14, 7, 2]."),
    },
  },
  async (args) => {
    const all = loadOpportunities();
    let opp: Opportunity | undefined;
    if (args.opportunity_id) opp = findOpportunity(all, args.opportunity_id);
    if (!opp && args.title) opp = findOpportunity(all, args.title);

    if (!opp && args.title && args.deadline) {
      opp = {
        id: slugify(args.title),
        title: args.title,
        type: "other",
        organization: "",
        scope: "global",
        country: null,
        region: null,
        theme: [],
        category: "other",
        description: "",
        eligibility: [],
        deadline: args.deadline,
        application_link: "",
        funding_amount: null,
        tips: [],
        tags: [],
        source: "",
        added_by: null,
        added_at: new Date().toISOString().slice(0, 10),
        status: "active",
      };
    }

    if (!opp) {
      return {
        content: [
          {
            type: "text" as const,
            text: "Could not find the opportunity and no title + deadline were provided. Use search_opportunities first, or pass a title and deadline.",
          },
        ],
      };
    }

    const reminders = args.reminder_days ?? [14, 7, 2];
    const result = buildCalendarEvent(opp, reminders);

    if (!opp.deadline) {
      return {
        content: [
          {
            type: "text" as const,
            text:
              `"${opp.title}" has no fixed deadline recorded (${deadlineLabel(opp)}). A reminder needs a date. ` +
              `${linkLabel(opp)}: ${opp.application_link || "not available"}.`,
          },
        ],
      };
    }

    const icsLine = result.icsPath
      ? `• Calendar file (.ics): ${result.icsPath}`
      : `• Calendar file (.ics): not written${result.icsError ? ` (${result.icsError})` : ""} — use the Google Calendar link instead`;
    const text =
      `Reminder scheduled for "${opp.title}" (deadline ${opp.deadline}).\n\n` +
      `${icsLine}\n` +
      `• Google Calendar link (click to add): ${result.googleLink}\n` +
      `• Reminders set ${result.reminders.join(", ")} day(s) before the deadline.\n\n` +
      `Click the Google Calendar link to add it instantly, or import the .ics file into Google, Outlook, or Apple Calendar.`;

    return { content: [{ type: "text" as const, text }] };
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

// ---------------------------------------------------------------------------
// refresh_data
// ---------------------------------------------------------------------------
server.registerTool(
  "refresh_data",
  {
    title: "Refresh opportunity data",
    description:
      "Refresh from Posivio's public GitHub dataset (or OPPORTUNITIES_DATA_URL) and keep locally saved opportunities. " +
      "Use this to keep the dataset current without reinstalling.",
    inputSchema: {},
  },
  async () => {
    const url = process.env.OPPORTUNITIES_DATA_URL ||
      "https://raw.githubusercontent.com/contactwaleedbello/posivio/main/data/opportunities.json";
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) {
      return {
        isError: true, content: [{ type: "text" as const, text: `Failed to fetch data: HTTP ${res.status}.` }],
      };
    }
    const json = await res.json();
    const strings = z.array(z.string());
    const record = z.object({
      id: z.string().min(1), title: z.string().min(1), type: z.string(), scope: z.string(),
      organization: z.string(), category: z.string(), description: z.string(),
      country: z.string().nullable(), region: z.string().nullable(), theme: strings,
      eligibility: strings, tips: strings, tags: strings, deadline: z.string().date().nullable(),
      rolling: z.boolean().optional(), application_link: z.string(), source: z.string(),
      funding_amount: z.string().nullable(), added_by: z.string().nullable(),
      added_at: z.string(), status: z.string(),
    }).passthrough();
    const opportunities = z.array(record).min(1).parse(Array.isArray(json) ? json : json?.opportunities);
    const byId = new Map<string, Opportunity>(opportunities.map(o => [o.id, o]));
    if (byId.size !== opportunities.length) throw new Error("Duplicate IDs in remote dataset; refresh cancelled.");
    const local = loadOpportunities().filter(o => o.added_by === "local-mcp-user");
    for (const saved of local) byId.set(saved.id, saved);
    saveOpportunities([...byId.values()]);
    return {
      content: [
        {
          type: "text" as const,
          text: `Refreshed ${opportunities.length} remote opportunities; kept ${local.length} local saves. Total: ${byId.size}.`,
        },
      ],
    };
  },
);

// ---------------------------------------------------------------------------
// start
// ---------------------------------------------------------------------------
async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Log to stderr so it never pollutes the stdio protocol stream.
  console.error(`${SERVER_NAME} v${SERVER_VERSION} running over stdio`);
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
