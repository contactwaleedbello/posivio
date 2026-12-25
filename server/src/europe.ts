import { createHash } from "node:crypto";
import { topicsIn, plainText, type OfficialFacts, type Who } from "./records.js";
import type { Fit } from "./types.js";

// Open calls from the EU Funding & Tenders Portal. A call's own record rarely says who can apply: it points to a
// rulebook. What each rulebook says is kept below, and a call with no rule here is left out.
// When a new call document comes out, read its section 6 ("Eligibility"), or "Who can apply?" in the Erasmus+
// guide, and add a rule. The server's log names the open calls that have none.
//   Rulebooks: https://ec.europa.eu/info/funding-tenders/opportunities/docs/2021-2027/<programme>/wp-call/<year>/
//   Countries: https://ec.europa.eu/info/funding-tenders/opportunities/docs/2021-2027/<programme>/guidance/list-3rd-country-participation_<programme>_en.pdf
//   Erasmus+:  https://erasmus-plus.ec.europa.eu/erasmus-programme-guide
//   Claude read them all on 25 December 2026. No person has checked the rules.

export const PORTAL = "https://ec.europa.eu/info/funding-tenders/opportunities";
const list = (names: string) => names.split(", ");

const EU = ["European Union"], SAHARA = "Sub-Saharan Africa";
const EEA = [...EU, ...list("Iceland, Liechtenstein, Norway")];
const UK = "United Kingdom";

// Part A of the Erasmus+ Programme Guide 2027. Belarus and Russia cannot take part.
const ERASMUS = [...EEA, ...list("North Macedonia, Serbia, Switzerland, Türkiye"), UK];
const BALKANS = list("Albania, Bosnia and Herzegovina, Kosovo, Montenegro");
const EAST = list("Armenia, Azerbaijan, Georgia, Moldova, Ukraine"), EAST_LEADS = list("Georgia, Moldova, Ukraine");
const SOUTH = list("Algeria, Egypt, Israel, Jordan, Lebanon, Libya, Morocco, Palestine, Syria, Tunisia");
const ASIA = list("Bangladesh, Bhutan, Cambodia, China, North Korea, India, Indonesia, Laos, Malaysia, Maldives, Mongolia, Myanmar, Nepal, Pakistan, Philippines, Sri Lanka, Thailand, Vietnam");
const CENTRAL_ASIA = list("Afghanistan, Kazakhstan, Kyrgyzstan, Tajikistan, Turkmenistan, Uzbekistan");
const MIDDLE_EAST = list("Iran, Iraq, Yemen");
const PACIFIC = list("Fiji, Kiribati, Marshall Islands, Micronesia, Nauru, Palau, Papua New Guinea, Samoa, Solomon Islands, Timor-Leste, Tonga, Tuvalu, Vanuatu");
const LATIN = list("Argentina, Bolivia, Brazil, Chile, Colombia, Costa Rica, Ecuador, El Salvador, Guatemala, Honduras, Mexico, Nicaragua, Panama, Paraguay, Peru, Uruguay, Venezuela");
const CARIBBEAN = list("Antigua and Barbuda, Bahamas, Barbados, Belize, Cuba, Dominica, Dominican Republic, Grenada, Guyana, Haiti, Jamaica, Saint Kitts and Nevis, Saint Lucia, Saint Vincent and the Grenadines, Suriname, Trinidad and Tobago");
const REGIONS: Record<string, string[]> = { "1": BALKANS, "2": EAST, "3": SOUTH, "5a": ASIA, "6": CENTRAL_ASIA, "7a": MIDDLE_EAST, "8a": PACIFIC, "9": [SAHARA], "10": LATIN, "11": CARIBBEAN };

// The lists of participating countries. A country that joins only a part of a programme is named only for that part.
const CERV = [...EU, ...BALKANS, ...list("Moldova, North Macedonia, Serbia, Ukraine")];
const MEDIA = [...EEA, ...list("Albania, Bosnia and Herzegovina, Montenegro, North Macedonia, Serbia, Ukraine")];
const CULTURE = [...MEDIA, ...list("Armenia, Georgia, Kosovo, Moldova, Tunisia")];
const HEALTH = [...EU, ...list("Bosnia and Herzegovina, Iceland, Moldova, Montenegro, North Macedonia, Norway, Serbia, Ukraine")];
const JUSTICE = [...EU, ...list("Albania, Bosnia and Herzegovina, Kosovo, Moldova, Ukraine")]; // without Denmark
const LIFE = [...EU, ...list("Iceland, Moldova, Montenegro, North Macedonia, Ukraine")];

// Annex B of the Horizon Europe General Annexes 2026-2027, with the list of associated countries of 7 October 2026.
const LINKED = [...EU, ...list("Albania, Armenia, Bosnia and Herzegovina, Egypt, Georgia, Iceland, Israel, Kosovo, Moldova, Montenegro, North Macedonia, Norway, Serbia, Switzerland, Tunisia, Türkiye, Ukraine"), UK];
const FUNDED = [...LINKED, "Africa", ...list("Afghanistan, Argentina, Azerbaijan, Bangladesh, Belize, Bhutan, Bolivia, Cambodia, Colombia, Costa Rica, Cuba, Dominica, Dominican Republic, Ecuador, El Salvador, Fiji, Grenada, Guatemala, Guyana, Haiti, Honduras, Indonesia, Iran, Iraq, Jamaica, Jordan, Kazakhstan, Kiribati, Kyrgyzstan, Laos, Lebanon, Malaysia, Maldives, Marshall Islands, Micronesia, Mongolia, Myanmar, Nepal, Nicaragua, North Korea, Pakistan, Palau, Palestine, Papua New Guinea, Paraguay, Peru, Philippines, Saint Lucia, Saint Vincent and the Grenadines, Samoa, Solomon Islands, Sri Lanka, Suriname, Syria, Tajikistan, Thailand, Timor-Leste, Tonga, Turkmenistan, Tuvalu, Uzbekistan, Vanuatu, Venezuela, Vietnam, Yemen")];

interface Rule {
  call: RegExp;
  who: Who[];
  where: string[];
  not?: string[];
  team?: Fit["team"];
  lead?: string[]; // those who may lead, when some may only join: kinds of applicant, places, or both
  note: string; // what the rulebook says about the team, or about who else can apply
  amount?: string; // what one project can get. The records of many programmes leave it at 0
  title?: string; // when the record's own title is a code, or does not say what it is
  research?: true;
}

const university: Who[] = ["researcher"], groups: Who[] = ["nonprofit", "public"], firms: Who[] = ["business"], anyone: Who[] = ["researcher", "nonprofit", "business", "public"];
const ALONE = "One organisation can apply alone.", TWO = "Needs at least 2 organisations from 2 of these countries.", THREE = "Needs at least 3 organisations from 3 of these countries.";
const YOUTH_NOTE = "Needs at least 4 organisations: 1 or more from the EU or a country linked to Erasmus+, and 2 or more from different countries in the partner region. Youth groups and public bodies can lead.";
const VET_NOTE = "Needs at least 4 organisations from 3 countries: 2 of them in the EU or linked to Erasmus+, with 2 or more organisations from the partner region. Only an organisation in the EU or a linked country can lead.";
const VIRTUAL_NOTE = "Needs at least 6 youth groups or universities from 6 countries: 3 in the EU or linked to Erasmus+, and 3 in the partner region. Only one in the EU or a linked country can lead.";
const RESEARCH_TEAM = "Needs at least 3 organisations from 3 countries: 1 in the EU, and 2 more in the EU or a country linked to Horizon Europe. Others can join them.";

const ERC_NOTE = "For one researcher of any nationality, with a host institution in the EU or a country linked to Horizon Europe.";

export const RULES: Rule[] = [
  // Erasmus+: with partners outside Europe
  { call: /^ERASMUS-YOUTH-2027-CB-SSA$/, who: groups, where: [...ERASMUS, SAHARA], team: "abroad", lead: ERASMUS, amount: "Up to €450,000", note: `${YOUTH_NOTE} Organisations in Sub-Saharan Africa can join, but not lead.` },
  { call: /^ERASMUS-YOUTH-2027-CB-SMC$/, who: groups, where: [...ERASMUS, ...SOUTH], team: "abroad", amount: "Up to €300,000", note: YOUTH_NOTE },
  { call: /^ERASMUS-YOUTH-2027-CB-WB$/, who: groups, where: [...ERASMUS, ...BALKANS], team: "abroad", amount: "Up to €300,000", note: YOUTH_NOTE },
  { call: /^ERASMUS-YOUTH-2027-CB-NE$/, who: groups, where: [...ERASMUS, ...EAST], team: "abroad", lead: [...ERASMUS, ...EAST_LEADS], amount: "Up to €300,000", note: `${YOUTH_NOTE} Organisations in Armenia and Azerbaijan can join, but not lead.` },
  ...Object.entries({ WB: BALKANS, NE: EAST, SMC: SOUTH, SSA: [SAHARA], LA: LATIN, CA: CARIBBEAN }).flatMap(([part, places]): Rule[] => [
    { call: new RegExp(`^ERASMUS-EDU-2027-CB-VET-${part}$`), who: anyone, where: [...ERASMUS, ...places], team: "abroad", lead: ERASMUS, amount: "Up to €500,000", note: VET_NOTE },
    ...(places === LATIN || places === CARIBBEAN ? [] : [{ call: new RegExp(`^ERASMUS-EDU-2027-VIRT-EXCH-${part}$`), who: ["researcher", "nonprofit"] as Who[], where: [...ERASMUS, ...places], team: "abroad" as const, lead: ERASMUS, amount: "Up to €500,000", note: VIRTUAL_NOTE }]),
  ]),
  ...Object.entries({ ...REGIONS, CROSS: Object.values(REGIONS).flat() }).map(([region, places]): Rule => ({
    call: region === "CROSS" ? /^ERASMUS-EDU-2027-CBHE-CROSS-REGIONAL$/ : new RegExp(`^ERASMUS-EDU-2027-CBHE-REGION-${region}$`), who: ["researcher", "nonprofit"], where: [...ERASMUS, ...places], team: "abroad", lead: university, amount: "€200,000 to €1,000,000",
    note: "Needs universities from at least 2 countries in the EU or linked to Erasmus+, and from the partner region. Groups active in education, training, youth or jobs can join, but only a university can lead.",
  })),
  { call: /^ERASMUS-SPORT-2027-CB$/, title: "Capacity building in sport: Western Balkans and Neighbourhood East", who: groups, where: [...ERASMUS, ...BALKANS, ...EAST], team: "abroad", lead: [...ERASMUS, ...BALKANS, ...EAST_LEADS], amount: "€100,000 to €200,000", note: "For groups active in sport. A not-for-profit organisation must lead, and one in Armenia or Azerbaijan can only join." },
  { call: /^NDICI-2026-MOBAF$/, who: university, where: [...EU, SAHARA], team: "abroad", lead: [SAHARA], amount: "Up to €1,450,000", note: "Needs 4 to 6 universities from 3 or more countries in Sub-Saharan Africa, and 1 in the EU. A university in Sub-Saharan Africa must lead. Students apply for the scholarships later, to the chosen universities." },
  // Erasmus+: one university, from almost anywhere
  { call: /^ERASMUS-JMO-2027-HEI-TCH-RSCH-MODULE$/, title: "Jean Monnet Modules: a short course on the European Union", who: university, where: ["Worldwide"], not: ["Belarus", "Russia"], amount: "Up to €35,000", note: "One university applies alone. It must teach at least 40 hours a year." },
  { call: /^ERASMUS-JMO-2027-HEI-TCH-RSCH-CHAIR$/, title: "Jean Monnet Chairs: a teaching post on the European Union", who: university, where: ["Worldwide"], not: ["Belarus", "Russia"], amount: "Up to €60,000", note: "One university applies alone, for a permanent member of its staff." },
  { call: /^ERASMUS-JMO-2027-HEI-TCH-RSCH-CoE$/, title: "Jean Monnet Centres of Excellence on the European Union", who: university, where: ["Worldwide"], not: ["Belarus", "Russia"], amount: "Up to €100,000", note: "One university applies alone." },
  { call: /^ERASMUS-EDU-2027-PEX-EMJM-MOB$/, title: "Erasmus Mundus Joint Masters: for universities that run one", who: university, where: ["Worldwide"], not: ["Belarus", "Russia"], team: "abroad", note: "For universities. Students apply for a scholarship to the master's programme itself." },
  // Erasmus+: in Europe
  { call: /^ERASMUS-EDU-2027-PCOOP-ENGO$/, title: "Cooperation partnerships in education, led by a European NGO", who: ["nonprofit"], where: [...ERASMUS, ...BALKANS, ...EAST, ...SOUTH], team: "abroad", lead: ERASMUS, amount: "€120,000 to €400,000", note: "A European NGO active in education, training or youth must lead. It must be at least 2 years old." },
  { call: /^ERASMUS-YOUTH-2027-PCOOP-ENGO$/, title: "Cooperation partnerships for young people, led by a European NGO", who: ["nonprofit"], where: [...ERASMUS, ...BALKANS, ...EAST, ...SOUTH], team: "abroad", lead: ERASMUS, amount: "€120,000 to €400,000", note: "A European NGO active in education, training or youth must lead. It must be at least 2 years old." },
  { call: /^ERASMUS-SPORT-2027-SCP$/, title: "Cooperation partnerships in sport", who: ["nonprofit", "business", "public"], where: [...ERASMUS, ...BALKANS, ...EAST, ...SOUTH], team: "abroad", lead: ERASMUS, amount: "€120,000 to €400,000", note: "An organisation in the EU or a country linked to Erasmus+ must lead. It must be at least 2 years old." },
  { call: /^ERASMUS-SPORT-2027-SSCP$/, title: "Small-scale partnerships in sport", who: ["nonprofit", "business", "public"], where: ERASMUS, team: "abroad", amount: "€30,000 or €60,000", note: TWO },
  { call: /^ERASMUS-SPORT-2027-L?S+NCESE$/, who: groups, where: ERASMUS, team: "abroad", note: "Organisations from several of these countries take part." },
  { call: /^ERASMUS-YOUTH-2027-YOUTH-TOG$/, who: groups, where: ERASMUS, team: "abroad", note: "Needs at least 5 organisations from 5 of these countries." },
  { call: /^ERASMUS-EDU-2027-EMJM-DESIGN$/, who: university, where: ERASMUS, amount: "€60,000", note: "One university applies alone." },
  { call: /^ERASMUS-EDU-2027-PEX-TEACH-ACA$/, title: "Erasmus+ Teacher Academies", who: ["researcher", "public"], where: ERASMUS, team: "abroad", amount: "Up to €1,500,000", note: "Needs at least 9 organisations from 3 of these countries. Each country needs a university that trains teachers, a school authority and a school." },
  { call: /^ERASMUS-EDU-2027-POL-EXP-CB$/, who: anyone, where: ERASMUS, team: "abroad", amount: "Up to €3,000,000", note: "Needs at least 6 organisations from 3 of these countries, and 3 public education authorities." },
  { call: /^ERASMUS-EDU-2027-POL-EXP-T0\d-/, who: anyone, where: ERASMUS, team: "abroad", amount: "Up to €2,500,000", note: "Needs at least 5 organisations from 3 of these countries." },
  { call: /^ERASMUS-EDU-2027-EUR-UNIV$/, who: university, where: [...ERASMUS, ...BALKANS], team: "abroad", note: "Needs at least 3 universities from 3 of these countries." },
  { call: /^ERASMUS-EDU-2026-EUED$/, who: university, where: ERASMUS, team: "abroad", note: "Needs at least 2 universities from 2 of these countries." },
  { call: /^ERASMUS-JMO-2027-OFET-TT$/, who: ["researcher", "public"], where: ERASMUS, amount: "Up to €300,000", note: "One organisation that trains school teachers applies alone." },
  { call: /^ERASMUS-JMO-2027-OFET-LEARNING-EU$/, title: "Jean Monnet Learning EU: for schools", who: ["public"], where: ERASMUS, amount: "Up to €35,000", note: "One school applies alone." },
  { call: /^ERASMUS-JMO-2027-NETWORKS-HEI-EU-/, who: university, where: ERASMUS, team: "abroad", amount: "Up to €1,000,000", note: "Needs at least 12 universities." },
  { call: /^ERASMUS-JMO-2027-NETWORKS-SCHOOLS$/, who: ["public", "researcher"], where: ERASMUS, team: "abroad", amount: "Up to €300,000", note: "Needs at least 6 organisations from 3 of these countries, and 4 of them schools." },
  // Citizens, Equality, Rights and Values
  { call: /^CERV-2027-EQUAL-RACI-DISC$/, who: groups, where: CERV, team: "any", amount: "€150,000 to €750,000", note: "Needs at least 2 organisations, which can be in the same country. A non-profit must lead." },
  { call: /^CERV-2027-EQUAL-LGBTIQ$/, who: groups, where: CERV, team: "any", amount: "€150,000 to €500,000", note: "Needs at least 2 organisations, which can be in the same country. A non-profit must lead." },
  { call: /^CERV-2027-EQUAL-DISA$/, who: groups, where: CERV, team: "abroad", amount: "€3,000,000 to €3,500,000", note: "Needs at least 3 organisations from 3 EU countries. A non-profit must lead." },
  { call: /^CERV-2027-EQUAL-DIVERSITYMGT$/, who: ["nonprofit", "business", "public"], where: CERV, team: "any", amount: "€150,000 to €500,000", note: "Needs at least 4 organisations, which can be in the same country." },
  { call: /^CERV-2027-EQUAL-RESTRICTED$/, who: ["public"], where: CERV, team: "any", amount: "€100,000 to €800,000", note: "For public authorities. Needs at least 2 organisations, which can be in the same country." },
  { call: /^CERV-2027-CITIZENS-TOWN-NT$/, who: ["public"], where: CERV, team: "abroad", amount: "€100,000 or more", note: "For towns and other local authorities. Needs at least 4 from 4 of these countries, and 2 of them in the EU." },
  { call: /^CERV-2026-CITIZENS-REM-/, who: groups, where: CERV, team: "any", amount: "€50,000 to €500,000", note: "Needs at least 2 organisations. A non-profit must lead." },
  { call: /^CERV-2026-CITIZENS-VALUES$/, title: "Union Values: grants to pass on to civil society groups", who: ["nonprofit"], where: EU, amount: "€2,500,000 to €6,000,000", note: "For civil society groups that have given grants to others before. One can apply alone." },
  // Creative Europe
  { call: /^CREA-CULT-2027-LIT$/, who: ["nonprofit", "business"], where: CULTURE, amount: "Up to €300,000", note: "For publishers and others in the book sector. One can apply alone." },
  { call: /^CREA-CULT-2027-EUPPA$/, who: ["nonprofit", "business", "public"], where: CULTURE, team: "abroad", amount: "Up to €1,000,000", note: `For the performing arts. ${TWO}` },
  { call: /^CREA-CROSS-2027-INNOVLAB$/, who: ["nonprofit", "business", "public"], where: [...MEDIA, "Georgia"], note: ALONE },
  { call: /^CREA-CROSS-2027-JOURPART-PLURALISM$/, title: "Journalism partnerships: a wider range of news", who: ["nonprofit", "business"], where: [...MEDIA, "Georgia"], amount: "Up to €2,500,000", note: ALONE },
  { call: /^CREA-CROSS-2027-JOURPART-COLLABORATIONS$/, title: "Journalism partnerships: newsrooms that work together", who: ["nonprofit", "business"], where: [...MEDIA, "Georgia"], team: "abroad", amount: "Up to €2,000,000", note: THREE },
  { call: /^CREA-CROSS-2027-MEDIALITERACY$/, who: ["nonprofit", "business", "public"], where: [...MEDIA, "Georgia"], team: "abroad", amount: "Up to €500,000", note: THREE },
  { call: /^CREA-CROSS-2027-MFP$/, who: ["researcher", "nonprofit"], where: [...MEDIA, "Georgia"], team: "abroad", note: TWO },
  { call: /^CREA-MEDIA-2027-(?:AUDFILMEDU|TRAINING)$/, who: ["nonprofit", "business", "public"], where: [...MEDIA, "Georgia"], note: ALONE },
  { call: /^CREA-MEDIA-2027-FEST$/, who: ["nonprofit", "business", "public"], where: [...MEDIA, "Georgia"], amount: "€19,000 to €150,000", note: ALONE },
  { call: /^CREA-MEDIA-2027-DEVVGIM$/, who: firms, where: MEDIA, amount: "Up to €200,000", note: "For film, TV or games companies owned mostly by people in these countries. One can apply alone." },
  { call: /^CREA-MEDIA-2027-FILMDIST$/, who: firms, where: MEDIA, amount: "Up to €1,000,000", note: "For film, TV or games companies owned mostly by people in these countries. One can apply alone." },
  { call: /^CREA-MEDIA-2027-(?:TVONLINE-\d|FILMOVE|INNOVBUSMOD)$/, who: firms, where: MEDIA, note: "For film, TV or games companies owned mostly by people in these countries. One can apply alone." },
  { call: /^CREA-MEDIA-2027-CODEV$/, who: firms, where: MEDIA, team: "abroad", note: "For independent production companies owned mostly by people in these countries. Needs at least 2 from 2 of these countries." },
  // Health, justice, climate, sport and the EU's own subjects
  { call: /^EU4H-2027-SANTE-OG$/, who: ["nonprofit"], where: HEALTH, note: "For health NGOs that are independent of industry. One applies alone." },
  { call: /^EU4H-2027-SANTE-01-PJ-11$/, who: anyone, where: HEALTH, note: ALONE },
  { call: /^EU4H-2027-SANTE-01-PJ-0?\d+$/, who: anyone, where: HEALTH, team: "abroad", note: "Needs at least 3 organisations from 3 of these countries. Some of these calls need more." },
  { call: /^JUST-2027-JTRA$/, who: groups, where: JUSTICE, not: ["Denmark"], team: "abroad", amount: "€100,000 or more", note: TWO },
  { call: /^LIFE-2027-CET-ENERCOMFACILITY$/, who: ["nonprofit", "business", "public"], where: LIFE, team: "abroad", note: THREE },
  { call: /^IMREG-2026-INFOME$/, title: "Telling people about EU regional funding", who: anyone, where: EU, amount: "About €200,000", note: ALONE },
  { call: /^IMCAP-2027-INFOME$/, title: "Telling people about the EU's farming policy", who: anyone, where: EU, amount: "€100,000 to €350,000", note: "One organisation applies alone." },
  { call: /^PPPA-SPORT-2026-EMERGENCY-YOUTH$/, who: groups, where: EU, note: "An organisation active in sport must lead. One can apply alone." },
  { call: /^EMFAF-2027-PIA-ScientificAdviceFisheries$/i, who: university, where: EU, team: "abroad", amount: "€400,000 to €600,000", note: TWO },
  // Projects must be in the EU, Iceland, Liechtenstein or Norway, so it is shown there only.
  { call: /^INNOVFUND-2026-(?:SME|NZT|AUC)(?:-|$)/, who: firms, where: EEA, note: "The project must be in the EU, Iceland, Liechtenstein or Norway." },
  // Horizon Europe
  { call: /^ERC-2027-COG$/, who: university, where: ["Worldwide"], team: "host", amount: "Up to €2,000,000", note: ERC_NOTE, research: true },
  { call: /^ERC-2027-(?:STG|ADG|PLUS)$/i, who: university, where: ["Worldwide"], team: "host", note: ERC_NOTE, research: true },
  { call: /^HORIZON-MSCA-2027-PF-01-01$/, title: "Marie Skłodowska-Curie Postdoctoral Fellowships", who: university, where: ["Worldwide"], team: "host", note: "For one researcher of any nationality with a PhD, with a host institution in the EU or a country linked to Horizon Europe.", research: true },
  { call: /^HORIZON-MSCA-2027-(?:SE|DN)-01-01$/, who: ["researcher", "nonprofit", "business"], where: FUNDED, not: ["Seychelles"], team: "abroad", note: RESEARCH_TEAM, research: true },
  { call: /^HORIZON-EIC-2027-PATHFINDEROPEN/, title: "EIC Pathfinder Open: early research on new technology", who: ["researcher", "business"], where: LINKED, team: "abroad", note: RESEARCH_TEAM, research: true },
  { call: /^HORIZON-EIC-2027-ACCELERATOR-01$/, title: "EIC Accelerator: for small companies with a new technology", who: firms, where: LINKED, note: "For one small company. One from another country can apply if it moves to the EU or a linked country." },
  { call: /^HORIZON-CL5-2027-02-D3-10$/, who: anyone, where: FUNDED, not: ["Seychelles"], team: "abroad", note: `${RESEARCH_TEAM} At least 2 must be from different African Union countries.`, research: true },
  { call: /^HORIZON-(?:CL[1-6]|HLTH|MISS|NATURE|BRIDGING|NEB)-202[67]-/, who: anyone, where: FUNDED, not: ["Seychelles"], team: "abroad", note: RESEARCH_TEAM, research: true },
];
// Read, and left out: defence, contracts, offices that EU countries choose themselves, and calls for those who already hold another grant or label.
const LEFT_OUT = /^(?:DIGITAL|ED|EDF|EOI|ESC|EUBA|HUMA|JTM|UCPM)-|^HORIZON-(?:EURATOM|EIE|JU|RAISE|WIDERA)-|^HORIZON-EIC-2027-(?:DEFENCE|STEP)|^HORIZON-MSCA-2027-COFUND|^ERC-2027-POC$|^ERASMUS-(?:EDU-2022-ECHE|EDU-2026-NARIC|JMO-2027-NETWORKS-HEI-NON-EU)-|^INNOVFUND-2026-MAR$|^JUST-2027-JCOO/;

export const ruleFor = (call: string) => RULES.find((rule) => rule.call.test(call));
/** Changes when a rule does, so that every call is then read again. */
export const RULES_MARK = createHash("sha256").update(JSON.stringify(RULES.map((rule) => ({ ...rule, call: rule.call.source })))).digest("hex").slice(0, 8);

// ---------------------------------------------------------------- The list of all calls

/**
 * Each call in the portal's list, as text. The list is one file of over 130 MB, and the server has 256 MB,
 * so it is cut up as it arrives. Every call is put in the same piece of memory: read one before asking for the next.
 */
export async function* callsIn(pieces: AsyncIterable<Uint8Array>): AsyncGenerator<Buffer> {
  let depth = 0, quoted = false, escaped = false, held = Buffer.alloc(1 << 18), size = 0;
  const keep = (part: Uint8Array) => {
    if (size + part.length > held.length) { const more = Buffer.alloc(2 * (size + part.length)); held.copy(more, 0, 0, size); held = more; }
    held.set(part, size); size += part.length;
  };
  for await (const piece of pieces) {
    let from = depth > 2 ? 0 : -1;
    for (let i = 0; i < piece.length; i++) {
      const c = piece[i];
      if (escaped) escaped = false;
      else if (quoted) { if (c === 92) escaped = true; else if (c === 34) quoted = false; } // \ and "
      else if (c === 34) quoted = true;
      else if (c === 123 && ++depth === 3) from = i; // {
      else if (c === 125 && --depth === 2) { keep(piece.subarray(from, i + 1)); yield held.subarray(0, size); size = 0; from = -1; } // }
    }
    if (from >= 0) keep(piece.subarray(from));
  }
  if (depth || quoted) throw new Error("the list was cut short");
}

const day = (at: number) => new Date(at).toISOString().slice(0, 10);
/** The next date to apply by. A call in two stages takes nobody new after the first. */
const nextDate = (dates: number[], model: string) => (/two-stage/i.test(model) ? [Math.min(...dates)] : [...dates].sort((a, b) => a - b)).map(day).find((d) => d >= day(Date.now())) ?? null;

/** What changes when a call does, for each open call that has a rule. The others are named, so that someone can read their rulebooks. */
export async function openCalls(pieces: AsyncIterable<Uint8Array>): Promise<{ found: Map<string, string>; unread: string[] }> {
  const found = new Map<string, string>(), unread: string[] = [];
  for await (const text of callsIn(pieces)) {
    if (!text.includes('"Open"')) continue;
    const call = JSON.parse(text.toString()), id = String(call.identifier);
    if (call.type !== 1 || call.status?.abbreviation !== "Open" || !/^[\w.-]+$/.test(id)) continue; // 1 is a grant, 0 is a contract
    if (ruleFor(id)) found.set(id, [RULES_MARK, call.title, ...(call.deadlineDatesLong ?? []).filter((at: number) => at > Date.now())].join("|"));
    else if (!LEFT_OUT.test(id)) unread.push(id);
  }
  return { found, unread };
}

// ---------------------------------------------------------------- One call

// What each programme is about. A long text brushes past many subjects, so these come first.
const ABOUT: [RegExp, string][] = [[/^ERASMUS-(?:EDU|JMO|YOUTH)|^NDICI-2026-MOBAF/, "education"], [/^(?:ERASMUS|PPPA)-SPORT/, "community"], [/^(?:CERV|JUST)/, "rights"], [/^CREA-CROSS-2027-(?:JOURPART|MFP|MEDIA)/, "media"], [/^CREA/, "arts"], [/^EU4H/, "health"], [/^(?:LIFE|INNOVFUND)/, "climate"], [/^IMCAP/, "food"], [/^(?:ERC|HORIZON)/, "science"]];
function topicsOf(call: string, title: string, text: string): string[] {
  const main = ABOUT.filter(([programme]) => programme.test(call)).slice(0, 1).map(([, topic]) => topic), named = topicsIn(title, "");
  // Almost every call speaks of digital tools and new ideas. That does not make it about science.
  return [...new Set([...main, ...named, ...topicsIn(title, text).filter((topic) => topic !== "science")])].slice(0, 3);
}

// Some research calls are open only to some of the countries above, or only to those who hold another grant.
const NARROWER = /limited to (?:legal )?entit|limited to participants|(?:participation|eligib\w+)[^.]{0,80}\blimited to\b|only (?:legal )?entities|entities are eligible to apply|protection of European communication networks/i;
const money = (n: number) => `€${n.toLocaleString("en-US")}`;

/** What a call's record and its rulebook state, or nothing when the record narrows the rule. */
export function euFacts(record: any): (OfficialFacts & { rule: Rule; text: string; programme: string }) | undefined {
  const call = record?.TopicDetails, rule = call && ruleFor(call.identifier);
  if (!rule) return undefined;
  const conditions = plainText(call.conditions), text = plainText(call.description).replace(/^(?:Expected (?:Impact|Outcome)|Objectives?|Scope) ?:\s*/i, "");
  if (rule.call.source.startsWith("^HORIZON") && NARROWER.test(conditions.match(/3\. Other Eligib\w+ Conditions(.*?)4\. Financial/i)?.[1] ?? "")) return undefined;
  const actions: any[] = call.actions ?? [], kinds = actions.flatMap((a) => a.types ?? []).map((t) => String(t.typeOfAction));
  // Only plain research and innovation projects follow the general rule for teams.
  if (/^\^HORIZON-\(/.test(rule.call.source) && !kinds.every((kind) => /^HORIZON-(?:RIA|IA)\b/.test(kind))) return undefined;
  const dates = actions.flatMap((a) => a.deadlineDates ?? []).map(Number), budget = Object.values(call.budgetOverviewJSONItem?.budgetTopicActionMap ?? {}).flat().find((b: any) => String(b.action).startsWith(`${call.identifier} - `)) as any;
  const model = String(budget?.deadlineModel ?? ""), min = Number(budget?.minContribution) || 0, max = Number(budget?.maxContribution) || 0;
  const title = rule.title ?? plainText(call.title).replace(/^Call for proposals (?:to|for) (\w)/i, (_, c) => c.toUpperCase()).replace(/^(?:[A-Z][\w-]*-\S*-\S*—|NEWS -) */, "").replace(/\s*\((?:RIA|IA|DG [A-Z]+)\)(?: - .*)?/g, "").replace(/\.$/, "").trim();
  return {
    title, text, rule, programme: plainText(call.frameworkProgramme?.description).replace(/\s*\([^()]*\)$/, ""),
    deadline: dates.length ? nextDate(dates, model) : null,
    funding: rule.amount ?? (max ? (min && min < max ? `${money(min)} to ${money(max)}` : `Up to ${money(max)}`) : null), // the total for all winners is left out: it is not what one gets
    opened: actions.length ? day(Math.min(...actions.map((a) => Number(a.plannedOpeningDate)))) : null,
    reader: { who: rule.who, where: rule.where, topics: topicsOf(call.identifier, title, text), eligibility: [rule.note], research: rule.research },
  };
}
