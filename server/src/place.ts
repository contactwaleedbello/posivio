import { PLACES } from "./fit.js";

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/&/g, " and ").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/^the /, "");

const UK = "United Kingdom";
const NATIONS = PLACES.filter((p) => p.groups.includes(UK));
const known = new Map<string, { place: string; groups: string[] }>(PLACES.map((p) => [plain(p.place), p]));
// Someone in the United Kingdom may be in any of its nations. The answer names the nation a listing is for.
known.set(plain(UK), { place: UK, groups: ["Commonwealth", ...NATIONS.map((p) => p.place)] });

const ALSO: Record<string, string> = {
  "United States": "us, usa, u s, u s a, america, united states of america",
  [UK]: "uk, u k, gb, great britain, britain",
  "Democratic Republic of the Congo": "drc, dr congo, congo kinshasa, congo drc, democratic republic of congo",
  "Republic of the Congo": "congo brazzaville, congo republic, republic of congo",
  "Côte d'Ivoire": "ivory coast", "Cape Verde": "cabo verde", "Czechia": "czech republic", "Eswatini": "swaziland", "Gambia": "republic of the gambia",
  "Hong Kong": "hong kong sar, hong kong sar china", "Laos": "lao pdr", "Micronesia": "federated states of micronesia", "Moldova": "republic of moldova",
  "Myanmar": "burma, myanmar burma", "Netherlands": "holland", "North Macedonia": "macedonia", "Palestine": "palestinian territories, state of palestine",
  "Russia": "russian federation", "São Tomé and Príncipe": "sao tome", "South Korea": "korea, republic of korea", "Syria": "syrian arab republic",
  "Tanzania": "united republic of tanzania", "Timor-Leste": "east timor", "Türkiye": "turkey", "United Arab Emirates": "uae, u a e", "Vatican City": "vatican, holy see", "Vietnam": "viet nam",
};
for (const [place, names] of Object.entries(ALSO)) for (const name of names.split(", ")) known.set(name, known.get(plain(place))!);

/** A place as people write it: "Kenya", "the UK", "Ivory Coast", or a two-letter code. Undefined when it is not one we know. */
export function findPlace(text: string): { place: string; groups: string[] } | undefined {
  const found = known.get(plain(text));
  if (found || !/^[a-z]{2}$/i.test(text.trim())) return found;
  try { return known.get(plain(new Intl.DisplayNames("en", { type: "region" }).of(text.trim().toUpperCase()) ?? "")); } catch { return undefined; }
}
