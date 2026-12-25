import { JsonFile } from "./store.js";

export const ASSISTANTS = ["claude", "chatgpt", "gemini", "claude-code", "cursor"] as const;

/** What a page may report. Anything else is ignored, so nothing a visitor types can ever be stored. */
export const FROM_PAGES: ReadonlySet<string> = new Set([
  "visit", // a browser's first page of the day
  "new", // its first visit ever
  "returned", // the first time it comes back on a later day
  "copy",
  ...ASSISTANTS.map((id) => `open:${id}`),
  "search",
  "search-none", // no listing matched every word
  "read-cv", // answers were suggested from a CV, which stays in the browser
  "read-site", // or from a website
  "matched", // someone finished the five questions. Their answers are never sent
  "official", // someone went on to the funder's page or the listing
]);

const day = (ago = 0) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);

interface Totals {
  since: string;
  days: Record<string, Record<string, number>>;
}

/** One day's count of every name that is `name` or starts with "name:". */
function sum(totals: Record<string, number> = {}, name: string): number {
  return Object.entries(totals).reduce((n, [key, count]) => (key === name || key.startsWith(`${name}:`) ? n + count : n), 0);
}

/** How many times each thing happened on each day (UTC). It holds totals only: nothing about who did it. */
export class Numbers {
  private readonly file: JsonFile<Totals>;
  private readonly data: Totals;

  constructor(folder?: string) {
    this.file = new JsonFile(folder, "numbers.json", () => this.data);
    this.data = this.file.start ?? { since: day(), days: {} };
    this.save(); // find out now, not later, whether the folder can be written
  }

  add(name: string): void {
    const totals = (this.data.days[day()] ??= {});
    totals[name] = (totals[name] ?? 0) + 1;
    this.file.changed();
  }

  /** The total of a name, and of every name under it, over the last `days` days or since the start. */
  total(name: string, days = Infinity): number {
    const from = days === Infinity ? "" : day(days - 1);
    return Object.entries(this.data.days).reduce((n, [date, totals]) => (date < from ? n : n + sum(totals, name)), 0);
  }

  /** One day's total, counted back from today. */
  on(ago: number, name: string): number {
    return sum(this.data.days[day(ago)], name);
  }

  get since(): string {
    return this.data.since;
  }

  get saved(): boolean {
    return this.file.saved;
  }

  save(): void {
    this.file.save();
  }
}

/** Which assistant connected, from the name and the return address that it registers with. */
export function assistantOf(client: { client_name?: string; redirect_uris?: unknown[] } | undefined): string {
  const text = [client?.client_name, ...(client?.redirect_uris ?? [])].join(" ").toLowerCase();
  if (/claude[ -]?code/.test(text)) return "claude-code";
  if (/claude|anthropic/.test(text)) return "claude";
  if (/chatgpt|openai/.test(text)) return "chatgpt";
  if (/gemini|google/.test(text)) return "gemini";
  if (/cursor/.test(text)) return "cursor";
  return "other";
}
