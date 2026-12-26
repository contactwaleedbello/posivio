// Who a listing can be for, and where. See CONTRIBUTING.md.
// server/src/fit.js is an exact copy, because the server runs without website/. server/match-test.mjs checks it.
const AFRICA = "Algeria, Angola, Benin, Botswana, Burkina Faso, Burundi, Cameroon, Cape Verde, Central African Republic, Chad, Comoros, Côte d'Ivoire, Democratic Republic of the Congo, Djibouti, Egypt, Equatorial Guinea, Eritrea, Eswatini, Ethiopia, Gabon, Gambia, Ghana, Guinea, Guinea-Bissau, Kenya, Lesotho, Liberia, Libya, Madagascar, Malawi, Mali, Mauritania, Mauritius, Morocco, Mozambique, Namibia, Niger, Nigeria, Republic of the Congo, Rwanda, São Tomé and Príncipe, Senegal, Seychelles, Sierra Leone, Somalia, South Africa, South Sudan, Sudan, Tanzania, Togo, Tunisia, Uganda, Zambia, Zimbabwe";
const LATIN = "Antigua and Barbuda, Argentina, Bahamas, Barbados, Belize, Bolivia, Brazil, Chile, Colombia, Costa Rica, Cuba, Dominica, Dominican Republic, Ecuador, El Salvador, Grenada, Guatemala, Guyana, Haiti, Honduras, Jamaica, Mexico, Nicaragua, Panama, Paraguay, Peru, Saint Kitts and Nevis, Saint Lucia, Saint Vincent and the Grenadines, Suriname, Trinidad and Tobago, Uruguay, Venezuela";
const REST = "Afghanistan, Albania, Andorra, Armenia, Australia, Austria, Azerbaijan, Bahrain, Bangladesh, Belarus, Belgium, Bhutan, Bosnia and Herzegovina, Brunei, Bulgaria, Cambodia, Canada, China, Croatia, Cyprus, Czechia, Denmark, Estonia, Fiji, Finland, France, Georgia, Germany, Greece, Hong Kong, Hungary, Iceland, India, Indonesia, Iran, Iraq, Ireland, Israel, Italy, Japan, Jordan, Kazakhstan, Kiribati, Kosovo, Kuwait, Kyrgyzstan, Laos, Latvia, Lebanon, Liechtenstein, Lithuania, Luxembourg, Malaysia, Maldives, Malta, Marshall Islands, Micronesia, Moldova, Monaco, Mongolia, Montenegro, Myanmar, Nauru, Nepal, Netherlands, New Zealand, North Korea, North Macedonia, Norway, Oman, Pakistan, Palau, Palestine, Papua New Guinea, Philippines, Poland, Portugal, Qatar, Romania, Russia, Samoa, San Marino, Saudi Arabia, Serbia, Singapore, Slovakia, Slovenia, Solomon Islands, South Korea, Spain, Sri Lanka, Sweden, Switzerland, Syria, Taiwan, Tajikistan, Thailand, Timor-Leste, Tonga, Türkiye, Turkmenistan, Tuvalu, Ukraine, United Arab Emirates, United States, Uzbekistan, Vanuatu, Vatican City, Vietnam, Yemen";
const list = (names) => names.split(", ");

const UK = "United Kingdom", NATIONS = ["England", "Scotland", "Wales", "Northern Ireland"];
export const GROUPS = {
  Africa: list(AFRICA),
  "Latin America and the Caribbean": list(LATIN),
  "Sub-Saharan Africa": list(AFRICA).filter((place) => !["Algeria", "Egypt", "Libya", "Morocco", "Tunisia"].includes(place)),
  "Southern Africa": list("Angola, Botswana, Comoros, Democratic Republic of the Congo, Eswatini, Lesotho, Madagascar, Malawi, Mauritius, Mozambique, Namibia, Seychelles, South Africa, Tanzania, Zambia, Zimbabwe"),
  Commonwealth: [...NATIONS, ...list("Antigua and Barbuda, Australia, Bahamas, Bangladesh, Barbados, Belize, Botswana, Brunei, Cameroon, Canada, Cyprus, Dominica, Eswatini, Fiji, Gabon, Gambia, Ghana, Grenada, Guyana, India, Jamaica, Kenya, Kiribati, Lesotho, Malawi, Malaysia, Maldives, Malta, Mauritius, Mozambique, Namibia, Nauru, New Zealand, Nigeria, Pakistan, Papua New Guinea, Rwanda, Saint Kitts and Nevis, Saint Lucia, Saint Vincent and the Grenadines, Samoa, Seychelles, Sierra Leone, Singapore, Solomon Islands, South Africa, Sri Lanka, Tanzania, Togo, Tonga, Trinidad and Tobago, Tuvalu, Uganda, Vanuatu, Zambia")],
  "European Union": list("Austria, Belgium, Bulgaria, Croatia, Cyprus, Czechia, Denmark, Estonia, Finland, France, Germany, Greece, Hungary, Ireland, Italy, Latvia, Lithuania, Luxembourg, Malta, Netherlands, Poland, Portugal, Romania, Slovakia, Slovenia, Spain, Sweden"),
  [UK]: NATIONS,
};

const inside = (place) => Object.keys(GROUPS).filter((g) => GROUPS[g].includes(place));
/** Each country, with the groups it is in. The four nations stand under U, because a grant is often for one of them. */
export const PLACES = [...list(AFRICA), ...list(LATIN), ...list(REST), ...NATIONS]
  .map((place) => ({ place, label: NATIONS.includes(place) ? `${UK}: ${place}` : place, groups: inside(place) }))
  .sort((a, b) => a.label.localeCompare(b.label, "en"));

/** The places that a listing may name. */
export const KNOWN = new Set(["Worldwide", ...Object.keys(GROUPS), ...PLACES.map((p) => p.place)]);

/** The words a listing may use to say who it is for. */
export const FIT = { who: ["person", "student", "researcher", "nonprofit", "business", "public"], where: [...KNOWN], not_where: [...KNOWN], only: ["women", "under-35"], team: ["any", "abroad", "host", "local"] };
export const TOPICS = ["education", "business", "community", "climate", "health", "arts", "media", "science", "food", "rights", "leadership"];

/**
 * Who a listing is for and what it is about, for matching. Where it is open can also follow from its scope.
 * @param {{ fit?: any, scope?: string, country?: string | null, theme?: string[] }} listing
 */
export const fitOf = ({ fit, scope, country, theme }) => ({
  who: fit?.who ?? [], not: fit?.not_where ?? [], only: fit?.only ?? [], topics: (theme ?? []).filter((t) => TOPICS.includes(t)), research: !!fit?.research, team: fit?.team ?? "", lead: fit?.lead ?? [], work: fit?.work ?? "",
  where: fit?.where ?? (scope === "global" ? ["Worldwide"] : scope === "africa" ? ["Africa"] : country && KNOWN.has(country) ? [country] : []),
});
