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

  // How it works
  how: "How it works",
  stepCopy: "Copy the link.",
  stepFeed: "Feed it to your AI.",
  pick: "Pick yours",
  stepAsk: "Then just ask.",
  tryOne: "Try one",
  you: "You:",
  example: "Example chat. Real listings.",
  // What someone may ask, and listings that fit it. The page shows the first 3 that are still open.
  questions: [
    { chip: "Study abroad", ask: "I want to study abroad.", finds: ["gates-cambridge-scholarship", "rotary-peace-fellowship", "rhodes-scholarship", "schwarzman-scholars"] },
    { chip: "A wild idea", ask: "I have a wild idea.", finds: ["awesome-foundation-grant", "pollination-project", "halcyon-incubator", "global-innovation-fund"] },
    { chip: "Women in business", ask: "I'm a woman with a business in Africa.", finds: ["awief-awards", "cartier-womens-initiative", "tony-elumelu-foundation"] },
    { chip: "Plant trees", ask: "I want to plant trees in England.", finds: ["england-woodland-creation-offer-ewco", "trees-woodlands-and-forestry-woodland-creation-planning-grant", "pollination-project"] },
  ],
  browseTitle: "Rather look yourself?",
  browseText: "Search every listing here. No AI needed.",
  browse: "Browse funding",
  // The cards beside it. The page shows the first 3 that are still open.
  deck: ["mo-ibrahim-leadership-fellowship", "global-innovation-fund", "music-export-growth-scheme", "global-greengrants-fund"],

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
  countFew: "{n} listings match. The rest come close.",
  countFewOne: "1 listing matches. The rest come close.",
  countNone: "Nothing open for “{term}”.",
  countClosest: "Nothing matches all of “{term}”. These are the closest.",
  countNothing: "No matches for “{term}”. Try a single word, like health.",
  more: "Show more",

  // Five questions, then the listings that fit. `value` is what a listing's "fit" and "theme" say.
  ask: "Not sure what to search?",
  askText: "Five quick questions. Your answers stay in this browser.",
  askStart: "Find my match",
  askUse: "Use my CV or website",
  cv: "Feed it your CV",
  cvText: "We'll suggest your answers. Your CV never leaves this browser.",
  cvPick: "Choose a file",
  site: "Or type your website. Our server reads it once and keeps nothing.",
  siteExample: "example.org",
  siteRead: "Read it",
  reading: "Reading…",
  cvFailed: "We couldn't read that file. Try a PDF or Word file, or answer the questions.",
  siteOdd: "That isn't a web address. Try one like example.org.",
  siteFailed: "We couldn't read that site. Try another, or answer the questions.",
  siteBusy: "That's a lot of reading. Try again in 10 minutes.",
  tooLittle: "That didn't tell us enough. Try another, or answer the questions.",
  found: "Is this you?",
  foundYes: "That's me",
  foundNo: "Change it",
  askClose: "Close the questions",
  askNext: "Next",
  askBack: "Back",
  askLast: "Show my matches",
  askStep: "{n} of 5",
  askPlace: "Choose a country",
  who: "Who's applying?",
  whoAnswers: [["person", "Just me"], ["student", "I'm a student"], ["researcher", "I'm a researcher"], ["nonprofit", "My nonprofit"], ["business", "My business"], ["public", "A public body"]],
  place: "Where are you?",
  topics: "What's it for? Pick any.",
  topicsAnswers: [["education", "Education"], ["business", "Business"], ["community", "Community"], ["climate", "Climate and nature"], ["health", "Health"], ["arts|media", "Arts and media"], ["science", "Science and tech"], ["food", "Food and farming"], ["rights", "Rights and peace"], ["leadership", "Leadership"]],
  want: "What would help?",
  wantAnswers: [["money", "Money"], ["study", "Study, a fellowship or an internship"], ["training", "Training or an event"], ["any", "Anything"]],
  only: "Pick any that are true.",
  onlyAnswers: [["women", "I'm a woman", "Women lead it"], ["under-35", "I'm under 35", "Under-35s lead it"]],
  forYou: "For you",
  forYouClose: "Few listings fit every answer, so these come close.",
  forYouNone: "Nothing fits yet. Change an answer, or search.",
  forYouChange: "Change my answers",
  forYouForget: "Forget me",
  beyond: "Want more? Your assistant can search the web too.",
  beyondCopy: "Copy the request",
  beyondCopied: "Copied. Paste it into your assistant.",
  aboutMe: "About me:",
  aboutPlace: "in {place}",
  aboutTopics: "For: {topics}.",
  aboutWant: "Looking for: {want}.",
  // server/src/words.ts has the same words. server/match-test.mjs checks it.
  request: `Find funding I can apply for.

1. If you have Posivio, use its find_matches first. Ask me who is applying and where, if I haven't said.
2. Then search the web for open calls that fit me and that Posivio doesn't have. Read each funder's own page. Leave out any that has closed, or that I can't apply for.
3. List those apart, under "Not checked by Posivio". Give each one's link, deadline, amount and who can apply. Say so when you can't find one of these.

If you can't search the web, tell me.`,
  // Why a listing is there: "For nonprofits in Kenya".
  fits: "For {who} in {place}.",
  fitsAnywhere: "For {who}, anywhere.",
  fitsOutside: "For {who} outside {place}.",
  fitsWho: "For {who}. Check where it's open.",
  fitsPlace: "In {place}. Check who can apply.",
  fitsUnknown: "Check who can apply.",
  fitsResearch: "Mostly for research projects.",
  fitsTeam: { any: "You'll need a partner.", abroad: "You'll need partners in other countries.", host: "You'll need a host institution in Europe.", local: "You'll need a local partner." },
  fitsWork: "The work is in {place}.",
  fitsJoin: "You can join a team, but not lead it.",
  fitsSoon: "Not open yet.",
  forWho: { person: "individuals", student: "students", researcher: "researchers", nonprofit: "nonprofits", business: "businesses", public: "public bodies" },
  forWomen: { person: "women", student: "women", researcher: "women", nonprofit: "women-led nonprofits", business: "women-led businesses", public: "women" },
  forYoung: { person: "under-35s", student: "students under 35", researcher: "researchers under 35", nonprofit: "youth-led nonprofits", business: "young founders", public: "under-35s" },

  // Listings
  deadline: "Deadline",
  amount: "Amount",
  where: "Where",
  noDeadline: "No deadline given",
  notOpen: "Not open yet",
  opening: "Opens",
  opens: "Opens {date}",
  closes: "Closes {date}",
  maybeOpen: "May be open now",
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
  checkedByAssistant: "Read by an AI on the funder's own page on {date}. No person has checked it.",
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
    "If you answer our five questions, your answers stay in your browser. We only count that someone finished them. “Forget me” deletes them.",
    "If you use your CV, your browser reads it, and we never get it. If you type your website, our server reads it once to suggest your answers. We don't keep the address or what it says. We only count that one was used.",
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
