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
  "official", // someone went on to the funder's page or the listing
]);

/** The homepage shows how many searches we have answered once there are this many. */
export const SHOW_FROM = 100;

const day = (ago = 0) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);

interface Totals {
  since: string;
  days: Record<string, Record<string, number>>;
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

  /** The total of every name that is `name` or starts with "name:", over the last `days` days or since the start. */
  total(name: string, days = Infinity): number {
    const from = days === Infinity ? "" : day(days - 1);
    let sum = 0;
    for (const [date, totals] of Object.entries(this.data.days)) {
      if (date < from) continue;
      for (const [key, n] of Object.entries(totals)) if (key === name || key.startsWith(`${name}:`)) sum += n;
    }
    return sum;
  }

  /** One day's total, counted back from today. */
  on(ago: number, name: string): number {
    return this.data.days[day(ago)]?.[name] ?? 0;
  }

  /** Searches that found something, on the website and through assistants. */
  get answered(): number {
    const found = (name: string) => Math.max(0, this.total(name) - this.total(`${name}-none`));
    return found("search") + found("answer:search");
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
