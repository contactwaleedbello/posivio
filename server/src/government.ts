import { euFacts, openCalls, PORTAL } from "./europe.js";
import { JsonFile } from "./store.js";
import { KNOWN } from "./fit.js";
import { fillGaps, plainText, ukFacts, usFacts, type OfficialFacts } from "./records.js";
import type { Opportunity } from "./types.js";
import { REASONS } from "./words.js";

// Open grants from three official sites that Posivio's own list does not have. The server reads the sites
// once a day, so nobody's search or answers are ever sent to them. A grant is kept only when its own record,
// or for the EU its rulebook, says who can apply, from where, and by when.

const HOUR = 3_600_000;
const READ_EVERY = 20 * HOUR;
const READ_AGAIN = 7 * 24 * HOUR; // a record can change without a new title or date
const TOO_OLD = 4 * 24 * HOUR; // a list that could not be read for this long is not shown
const PAUSE = 100;

interface Kept {
  key: string; // what the site's own list shows about it, so a changed grant is read again
  at: number;
  grant?: Opportunity; // left out when its record does not say enough
}
interface SiteList {
  at: number; // when the whole list was last read
  grants: Record<string, Kept>;
}
type Ask = (url: string, body?: unknown) => Promise<string>;
type Open = (url: string) => Promise<AsyncIterable<Uint8Array>>; // for a file too large to hold
interface Site {
  name: string;
  list(ask: Ask, open: Open): Promise<Map<string, string>>;
  read(ask: Ask, id: string): Promise<Opportunity | undefined>;
}

const day = (at = Date.now()) => new Date(at).toISOString().slice(0, 10);

// Some competitions are only for people who already hold a grant, or for one named winner. The US site also holds test entries.
const PROMISED = /limited competition|(?:single|sole)[- ]source|notice of intent|\bexisting\b.*\b(?:grant|award|trial)|^IVV-/i;
const NOT_OPEN = /\b(?:available|open) only to\b|for a limited competition|by invitation only|no applications are being accepted|not (?:currently |yet )?accepting applications/i;

/** A listing in Posivio's own form, or nothing when the record leaves out who, where or when, or when newcomers cannot apply. */
function listingFrom(facts: OfficialFacts, notice: string, more: { id: string; organization: string; description: string; application_link: string; source: string }): Opportunity | undefined {
  const { reader, title, deadline, funding, opened, forecast } = facts, where = reader.where.filter((place) => KNOWN.has(place));
  if (forecast || !title || !deadline || !reader.who.length || !where.length || (opened && opened > day())) return undefined;
  if (PROMISED.test(title) || NOT_OPEN.test(notice) || /\btest agency\b/i.test(more.organization)) return undefined;
  const type = /\bfellowships?\b/i.test(title) ? "fellowship" : "grant";
  return fillGaps({
    ...more, title, type, category: type, scope: "unknown", country: null, region: null, theme: [], eligibility: [], deadline, funding_amount: funding,
    tips: [], tags: [], added_by: "government", added_at: day(), status: "active",
  }, { ...reader, where });
}

const US: Site = {
  name: "Grants.gov",
  async list(ask) {
    const { oppHits: hits } = JSON.parse(await ask("https://api.grants.gov/v1/api/search2", { oppStatuses: "posted", rows: 5000 })).data;
    return new Map(hits.map((h: any) => [String(h.id), [h.title, h.openDate, h.closeDate].join("|")]));
  },
  async read(ask, id) {
    const record = JSON.parse(await ask("https://api.grants.gov/v1/api/fetchOpportunity", { opportunityId: Number(id) })).data;
    const s = record.synopsis ?? {};
    return listingFrom(usFacts(record), plainText(`${s.applicantEligibilityDesc} ${s.synopsisDesc}`), {
      id: `grants-gov-${id}`, organization: plainText(s.agencyDetails?.agencyName ?? s.agencyName), description: plainText(s.synopsisDesc).slice(0, 600),
      application_link: `https://www.grants.gov/search-results-detail/${id}`, source: "https://www.grants.gov",
    });
  },
};

const UK_SITE = "https://find-government-grants.service.gov.uk";
const pageData = (html: string) => JSON.parse(html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)![1]).props.pageProps;
const UK: Site = {
  name: "Find a grant",
  async list(ask) {
    const found = new Map<string, string>();
    for (let page = 1, last = 1; page <= last && page <= 100; page++) {
      const { searchResult: grants, totalGrants } = pageData(await ask(`${UK_SITE}/grants?page=${page}`));
      last = Math.ceil(totalGrants / 10);
      for (const g of grants) if (/^[\w-]+$/.test(g.label)) found.set(g.label, [g.grantName, g.grantApplicationOpenDate, g.grantApplicationCloseDate].join("|"));
    }
    return found;
  },
  async read(ask, id) {
    const html = await ask(`${UK_SITE}/grants/${id}`), f = pageData(html).grantDetail.fields;
    return listingFrom(ukFacts(html), plainText(f.grantShortDescription), {
      id: `find-a-grant-${id}`, organization: plainText(f.grantFunder), description: plainText(f.grantShortDescription).slice(0, 600),
      application_link: `${UK_SITE}/grants/${id}`, source: UK_SITE,
    });
  },
};

const EU: Site = {
  name: "EU Funding Portal",
  async list(_, open) {
    const { found, unread } = await openCalls(await open(`${PORTAL}/data/referenceData/grantsTenders.json`));
    if (unread.length) console.error(`EU Funding Portal: ${unread.length} open calls have no rule in europe.ts: ${unread.join(", ")}`);
    return found;
  },
  async read(ask, id) {
    const facts = euFacts(JSON.parse(await ask(`${PORTAL}/data/topicDetails/${id.toLowerCase()}.json`)));
    if (!facts) return undefined;
    const { rule, text, programme } = facts, { who, where } = facts.reader;
    const grant = listingFrom(facts, "", {
      id: `eu-${id.toLowerCase()}`, organization: `EU ${programme}`, description: text.slice(0, 600),
      application_link: `${PORTAL}/portal/screen/opportunities/topic-details/${id}`, source: "https://ec.europa.eu",
    });
    if (!grant) return undefined;
    grant.tags = ["Europe", "EU", ...(where.some((place) => /Africa/.test(place)) && !rule.research ? ["Africa"] : [])];
    grant.eligibility = [...grant.eligibility, `For ${who.map((kind) => REASONS.forWho[kind]).join(", ")}`, `Open in: ${where.join(", ")}${rule.not ? `. Not in: ${rule.not.join(", ")}` : ""}`];
    grant.fit = { ...grant.fit, ...(rule.not && { not_where: rule.not }), ...(rule.team && { team: rule.team }), ...(rule.lead && { lead: rule.lead }) };
    return grant;
  },
};

const openFile: Open = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(10 * 60_000) });
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
  return res.body;
};

const askSite: Ask = async (url, body) => {
  const signal = AbortSignal.timeout(30_000);
  const res = await fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal } : { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
};

export class GovernmentGrants {
  private readonly file: JsonFile<Record<string, SiteList>>;
  private readonly lists: Record<string, SiteList>;
  private reading: Promise<void> | undefined;

  constructor(folder?: string, private readonly ask: Ask = askSite, private readonly pause = PAUSE, private readonly open: Open = openFile) {
    this.file = new JsonFile<Record<string, SiteList>>(folder, "government.json", () => this.lists);
    this.lists = this.file.start ?? {};
  }

  /** Reads the lists now, and again each day while the server runs. */
  start(): void {
    void this.read();
    setInterval(() => void this.read(), HOUR).unref();
  }

  /** Reads each list that is due. One that fails keeps what it had. */
  read(): Promise<void> {
    return (this.reading ??= this.readDue().finally(() => { this.reading = undefined; }));
  }

  private async readDue(): Promise<void> {
    for (const site of [US, UK, EU]) {
      const had = this.lists[site.name];
      if (had && Date.now() - had.at < READ_EVERY) continue;
      try {
        const now = await this.readSite(site, had);
        this.lists[site.name] = now;
        this.file.save();
        console.error(`${site.name}: ${Object.keys(now.grants).length} open grants, ${Object.values(now.grants).filter((g) => g.grant).length} kept`);
      } catch (error) {
        console.error(`${site.name} could not be read:`, error instanceof Error ? error.message : error);
      }
    }
  }

  private async readSite(site: Site, had: SiteList | undefined): Promise<SiteList> {
    const found = await site.list(this.ask, this.open);
    if (!found.size) throw new Error("its list is empty");
    const grants: SiteList["grants"] = {}, due: [string, string][] = [];
    for (const [id, key] of found) {
      const old = had?.grants[id];
      if (old?.key === key && Date.now() - old.at < READ_AGAIN) grants[id] = old;
      else due.push([id, key]);
    }
    let failed = 0;
    const total = due.length;
    // Three at a time, with a pause, to be gentle with the site.
    await Promise.all([1, 2, 3].map(async () => {
      for (let next; (next = due.pop()); ) {
        const [id, key] = next;
        try {
          grants[id] = { key, at: Date.now(), grant: await site.read(this.ask, id) };
        } catch {
          failed++; // it is read again next time
        }
        await new Promise((r) => setTimeout(r, this.pause));
      }
    }));
    if (failed > 20 && failed > total / 2) throw new Error(`${failed} of ${total} grants failed`);
    return { at: Date.now(), grants };
  }

  /** The day of the oldest list. */
  get date(): string | undefined {
    const read = this.fresh().map((list) => list.at);
    return read.length ? day(Math.min(...read)) : undefined;
  }

  private fresh(): SiteList[] {
    return Object.values(this.lists).filter((list) => Date.now() - list.at < TOO_OLD);
  }

  /** Every kept grant that is still open and that `own` does not have. */
  besides(own: Opportunity[]): Opportunity[] {
    const have = new Set(own.map((o) => o.application_link)), now = day();
    return this.fresh().flatMap((list) => Object.values(list.grants)).flatMap(({ grant }) => (grant && grant.deadline! >= now && !have.has(grant.application_link) ? [grant] : []));
  }
}
