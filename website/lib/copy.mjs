// Every word on the site, except the labels on the numbers: those are in server/src/public-numbers.ts. Keep it short: one idea in a sentence, and no sentence that repeats another.
export const ENDPOINT = "https://posivio.fly.dev/mcp";
export const REPO = "https://github.com/contactwaleedbello/posivio";

export const copy = {
  brand: "Posivio",
  skip: "Skip to content",
  footer: "Check the funder's page before you apply.",
  source: "Source code",
  privacy: "Privacy",

  // Home
  homeTitle: "Posivio: ask your AI for funding",
  headline: "Ask your AI for funding.",
  lede: ["One free link gives it ", " grants, fellowships and more."],
  worksWith: "Works with",
  comingUp: "Coming up",
  searchAll: "Search all ",

  // Copy
  linkName: "Posivio link",
  copyLink: "Copy link",
  copy: "Copy",
  copyCommand: "Copy command",
  copied: "Copied",
  copyFailed: "Press Ctrl+C or ⌘C to copy.",

  // Search
  searchTitle: "Find funding · Posivio",
  searchHeading: "Find funding",
  searchLabel: "Search funding",
  searchHint: "Try health, Kenya or PhD",
  clear: "Clear search",
  fresh: "New",
  search: "Search",
  countOpen: "{n} listings",
  countOne: "1 listing",
  countNone: "Nothing open for “{term}”.",
  countClosest: "Nothing matches all of “{term}”. These are the closest.",
  countNothing: "No matches for “{term}”. Try a single word, like health.",
  more: "Show more",

  // Listings
  deadline: "Deadline",
  amount: "Amount",
  where: "Where",
  noDeadline: "No deadline given",
  noAmount: "No amount given",
  unclear: "Unclear",
  rolling: "Rolling",
  closed: "Closed",
  closesToday: "Closes today",
  oneDay: "1 day left",
  days: "{n} days left",
  checked: "Checked {date}",
  checkedByPerson: "A person checked this on {date}.",
  checkedByMatch: "The deadline and amount matched the official page on {date}.",
  unchecked: "We haven't checked these details.",
  publicListing: "The link opens a public listing, not the funder's page.",
  upcoming: "It may not be open yet.",
  openOfficial: "Go to the official page",
  openListing: "Go to the listing",
  calendar: "Add to calendar",
  eligibility: "Who can apply",
  noEligibility: "Not given.",
  tips: "Tips",
  places: { global: "Global", africa: "Africa" },

  // Numbers
  numbers: "Numbers",
  numbersTitle: "Numbers · Posivio",
  numbersAbout: "How many people use Posivio, day by day.",

  // Privacy
  privacyTitle: "Privacy · Posivio",
  privacyText: [
    "We count visits, copies and searches to learn what to improve. Anyone can see the totals.",
    "We don't record who you are or what you type.",
    "Your browser remembers the day of your last visit, so we can count people who come back. That note stays with you.",
    "When your assistant asks Posivio something, we count it and note the day. We don't keep the question.",
  ],
  counted: "Your visits are counted.",
  notCounted: "Your visits are not counted.",
  notCountedAsked: "Your browser asks sites not to track you, so your visits are not counted.",
  stopCounting: "Stop counting me",
  startCounting: "Count me again",

  missingTitle: "Page not found · Posivio",
  missing: "This page doesn't exist.",
};

/** Puts values where a sentence has braces. */
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, name) => values[name]);

const encoded = encodeURIComponent;
// How each assistant takes the link. `ready` means that it opens with the link already filled in.
export const ASSISTANTS = [
  { id: "claude", name: "Claude", ready: true, how: "The link is already filled in. Just confirm.",
    open: `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Posivio&connectorUrl=${encoded(ENDPOINT)}` },
  { id: "chatgpt", name: "ChatGPT", how: "Select +, then Add custom MCP server. Paste the link.", limit: "Not available on every plan.",
    open: "https://chatgpt.com/plugins" },
  { id: "gemini", name: "Gemini", how: "In Settings, open Connected Apps. Paste the link under Custom apps.", limit: "On the web, in the US, 18 and over.",
    open: "https://gemini.google.com/" },
  { id: "claude-code", name: "Claude Code", how: "Run this in your terminal. Then type /mcp to sign in.",
    command: `claude mcp add --transport http posivio ${ENDPOINT}` },
  { id: "cursor", name: "Cursor", ready: true, how: "The link is already filled in. Just confirm.", limit: "You need the Cursor app.",
    open: `cursor://anysphere.cursor-deeplink/mcp/install?name=posivio&config=${encoded(Buffer.from(JSON.stringify({ url: ENDPOINT })).toString("base64"))}` },
];
