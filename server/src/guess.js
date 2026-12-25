// Suggests answers to the first three questions from the words of a CV or a website. The person says whether they are right.
// It runs in the visitor's browser for a CV, and on our server for a website. server/src/guess.js is an exact copy, and server/site-test.mjs checks it.
// It never guesses a person's sex or age, and it leaves out what the words do not make clear.

// Place | phone code | web ending | cities. A city is here only if its name points to one country.
const PLACES = `
Algeria|213|dz|Algiers, Oran, Constantine, Annaba
Angola|244|ao|Luanda, Huambo, Lubango, Benguela
Benin|229|bj|Cotonou, Porto-Novo, Parakou, Abomey-Calavi
Botswana|267|bw|Gaborone, Francistown, Maun
Burkina Faso|226|bf|Ouagadougou, Bobo-Dioulasso, Koudougou
Burundi|257|bi|Bujumbura, Gitega
Cameroon|237|cm|Yaoundé, Yaounde, Douala, Bamenda, Buea, Garoua
Cape Verde|238|cv|Praia, Mindelo
Central African Republic|236|cf|Bangui
Chad|235|td|N'Djamena, Ndjamena, Moundou
Comoros|269|km|Moroni
Côte d'Ivoire|225|ci|Abidjan, Yamoussoukro, Bouaké, Bouake
Democratic Republic of the Congo|243|cd|Kinshasa, Lubumbashi, Goma, Bukavu, Kisangani, Mbuji-Mayi
Djibouti|253|dj|
Egypt|20|eg|Cairo, Giza, Mansoura, Assiut, Aswan, Tanta
Equatorial Guinea|240|gq|Malabo
Eritrea|291|er|Asmara
Eswatini|268|sz|Mbabane, Manzini
Ethiopia|251|et|Addis Ababa, Mekelle, Hawassa, Bahir Dar, Dire Dawa, Jimma, Gondar
Gabon|241|ga|Libreville, Port-Gentil
Gambia|220|gm|Banjul, Serrekunda, Brikama
Ghana|233|gh|Accra, Kumasi, Tamale, Takoradi, Cape Coast, Sunyani, Koforidua
Guinea|224|gn|Conakry, Kankan
Guinea-Bissau|245|gw|
Kenya|254|ke|Nairobi, Mombasa, Kisumu, Nakuru, Eldoret, Thika, Machakos, Kakamega, Kiambu
Lesotho|266|ls|Maseru
Liberia|231|lr|Monrovia, Gbarnga
Libya|218|ly|Benghazi, Misrata
Madagascar|261|mg|Antananarivo, Toamasina
Malawi|265|mw|Lilongwe, Blantyre, Mzuzu, Zomba
Mali|223|ml|Bamako, Sikasso, Timbuktu
Mauritania|222|mr|Nouakchott
Mauritius|230|mu|Port Louis, Curepipe
Morocco|212|ma|Rabat, Casablanca, Marrakech, Marrakesh, Tangier, Agadir
Mozambique|258|mz|Maputo, Nampula, Matola
Namibia|264|na|Windhoek, Swakopmund, Walvis Bay
Niger|227|ne|Niamey, Zinder, Maradi
Nigeria|234|ng|Lagos, Abuja, Kano, Ibadan, Port Harcourt, Enugu, Kaduna, Jos, Ilorin, Benin City, Maiduguri, Calabar, Abeokuta, Owerri, Uyo, Akure, Sokoto, Ile-Ife
Republic of the Congo|242|cg|Brazzaville, Pointe-Noire
Rwanda|250|rw|Kigali, Butare, Musanze
São Tomé and Príncipe|239|st|
Senegal|221|sn|Dakar, Thiès, Ziguinchor
Seychelles|248|sc|
Sierra Leone|232|sl|Freetown, Makeni, Kenema
Somalia|252|so|Mogadishu, Hargeisa, Garowe, Kismayo
South Africa|27|za|Johannesburg, Cape Town, Durban, Pretoria, Gqeberha, Bloemfontein, Soweto, Stellenbosch, Polokwane, Gauteng, KwaZulu-Natal
South Sudan|211|ss|Juba, Malakal
Sudan|249|sd|Khartoum, Omdurman, Port Sudan
Tanzania|255|tz|Dar es Salaam, Dodoma, Arusha, Mwanza, Zanzibar, Morogoro, Mbeya
Togo|228|tg|Lomé, Lome, Sokodé
Tunisia|216|tn|Tunis, Sfax, Sousse
Uganda|256|ug|Kampala, Gulu, Mbarara, Jinja, Entebbe, Mbale, Wakiso
Zambia|260|zm|Lusaka, Kitwe, Ndola
Zimbabwe|263|zw|Harare, Bulawayo, Mutare, Gweru
Antigua and Barbuda|1268|ag|
Argentina|54|ar|Buenos Aires, Rosario
Bahamas|1242|bs|Nassau
Barbados|1246|bb|Bridgetown
Belize|501|bz|Belmopan
Bolivia|591|bo|La Paz, Cochabamba, Santa Cruz de la Sierra
Brazil|55|br|São Paulo, Sao Paulo, Rio de Janeiro, Brasília, Brasilia, Belo Horizonte, Recife, Curitiba, Porto Alegre, Fortaleza
Chile|56|cl|Santiago de Chile, Valparaíso
Colombia|57||Bogotá, Bogota, Medellín, Medellin, Barranquilla
Costa Rica|506|cr|
Cuba|53|cu|Havana
Dominica|1767|dm|Roseau
Dominican Republic|1809 1829 1849|do|Santo Domingo
Ecuador|593|ec|Quito, Guayaquil
El Salvador|503|sv|
Grenada|1473|gd|
Guatemala|502|gt|Quetzaltenango
Guyana|592|gy|
Haiti|509|ht|Port-au-Prince, Cap-Haïtien
Honduras|504|hn|Tegucigalpa, San Pedro Sula
Jamaica|1876 1658|jm|Montego Bay, Spanish Town
Mexico|52|mx|Mexico City, Guadalajara, Monterrey, Tijuana, Oaxaca
Nicaragua|505|ni|Managua
Panama|507|pa|
Paraguay|595|py|Asunción, Asuncion
Peru|51|pe|Lima, Arequipa, Cusco
Saint Kitts and Nevis|1869|kn|Basseterre
Saint Lucia|1758|lc|Castries
Saint Vincent and the Grenadines|1784|vc|Kingstown
Suriname|597|sr|Paramaribo
Trinidad and Tobago|1868|tt|Port of Spain
Uruguay|598|uy|Montevideo
Venezuela|58|ve|Caracas, Maracaibo
Afghanistan|93|af|Kabul, Herat, Kandahar, Mazar-i-Sharif
Albania|355|al|Tirana
Andorra|376|ad|
Armenia|374|am|Yerevan
Australia|61|au|Sydney, Melbourne, Brisbane, Canberra, Adelaide, New South Wales, Queensland
Austria|43|at|Vienna, Graz, Salzburg, Innsbruck
Azerbaijan|994|az|Baku
Bahrain|973|bh|Manama
Bangladesh|880|bd|Dhaka, Chittagong, Chattogram, Sylhet, Khulna, Rajshahi
Belarus|375|by|Minsk
Belgium|32|be|Brussels, Antwerp, Ghent, Leuven
Bhutan|975|bt|Thimphu
Bosnia and Herzegovina|387|ba|Sarajevo, Mostar, Banja Luka
Brunei|673|bn|Bandar Seri Begawan
Bulgaria|359|bg|Plovdiv, Varna
Cambodia|855|kh|Phnom Penh, Siem Reap
Canada||ca|Toronto, Vancouver, Montreal, Montréal, Ottawa, Calgary, Edmonton, Winnipeg, Ontario, Quebec, British Columbia, Alberta, Nova Scotia
China|86|cn|Beijing, Shanghai, Shenzhen, Guangzhou, Wuhan, Chengdu, Nanjing, Hangzhou
Croatia|385|hr|Zagreb, Split-Dalmatia, Dubrovnik
Cyprus|357|cy|Nicosia, Limassol
Czechia|420|cz|Prague, Brno, Ostrava
Denmark|45|dk|Copenhagen, Aarhus, Odense
Estonia|372|ee|Tallinn, Tartu
Fiji|679|fj|Suva
Finland|358|fi|Helsinki, Espoo, Tampere, Turku
France|33|fr|Paris, Lyon, Marseille, Toulouse, Bordeaux, Strasbourg, Nantes, Montpellier, Lille
Georgia|995|ge|Tbilisi, Batumi, Kutaisi
Germany|49|de|Berlin, Munich, Hamburg, Frankfurt, Cologne, Stuttgart, Leipzig, Heidelberg, Düsseldorf, Bonn
Greece|30|gr|Athens, Thessaloniki, Piraeus
Hong Kong|852|hk|Kowloon
Hungary|36|hu|Budapest, Debrecen
Iceland|354|is|Reykjavik
India|91|in|Delhi, Mumbai, Bengaluru, Bangalore, Chennai, Kolkata, Pune, Ahmedabad, Jaipur, Lucknow, Kerala, Tamil Nadu, Maharashtra, Karnataka
Indonesia|62|id|Jakarta, Surabaya, Bandung, Yogyakarta, Medan, Bali
Iran|98|ir|Tehran, Isfahan, Mashhad, Shiraz
Iraq|964|iq|Baghdad, Erbil, Basra, Mosul
Ireland|353|ie|Dublin, Galway
Israel|972|il|Tel Aviv, Haifa
Italy|39|it|Rome, Milan, Turin, Florence, Bologna, Naples, Padua
Japan|81|jp|Tokyo, Osaka, Kyoto, Nagoya, Fukuoka, Sapporo
Jordan|962|jo|Amman, Irbid, Zarqa
Kazakhstan|77 76|kz|Almaty, Astana
Kiribati|686|ki|
Kosovo|383|xk|Pristina, Prishtina, Prizren
Kuwait|965|kw|
Kyrgyzstan|996|kg|Bishkek
Laos|856||Vientiane, Luang Prabang
Latvia|371|lv|Riga
Lebanon|961|lb|Beirut
Liechtenstein|423||Vaduz
Lithuania|370|lt|Vilnius, Kaunas
Luxembourg|352|lu|
Malaysia|60|my|Kuala Lumpur, Penang, Selangor, Johor Bahru, Kota Kinabalu
Maldives|960|mv|Malé
Malta|356|mt|Valletta, Msida
Marshall Islands|692|mh|Majuro
Micronesia|691||Pohnpei
Moldova|373|md|Chisinau, Chișinău
Monaco|377|mc|
Mongolia|976|mn|Ulaanbaatar
Montenegro|382||Podgorica
Myanmar|95|mm|Yangon, Mandalay, Naypyidaw
Nauru|674||
Nepal|977|np|Kathmandu, Pokhara, Biratnagar
Netherlands|31|nl|Amsterdam, Rotterdam, The Hague, Utrecht, Eindhoven, Groningen, Wageningen, Leiden
New Zealand|64|nz|Auckland, Christchurch, Dunedin
North Korea|850|kp|Pyongyang
North Macedonia|389|mk|Skopje
Norway|47|no|Oslo, Bergen, Trondheim, Tromsø
Oman|968|om|Muscat
Pakistan|92|pk|Karachi, Lahore, Islamabad, Rawalpindi, Peshawar, Faisalabad, Multan, Quetta
Palau|680||
Palestine|970|ps|Ramallah, Gaza, Hebron, Nablus
Papua New Guinea|675|pg|Port Moresby
Philippines|63|ph|Manila, Quezon City, Cebu, Davao
Poland|48|pl|Warsaw, Kraków, Krakow, Wrocław, Poznań, Gdańsk
Portugal|351|pt|Lisbon, Porto, Coimbra, Braga
Qatar|974|qa|Doha
Romania|40|ro|Bucharest, Cluj-Napoca, Timișoara
Russia|79 78 74|ru|Moscow, Saint Petersburg, Novosibirsk
Samoa|685||Apia
San Marino|378|sm|
Saudi Arabia|966|sa|Riyadh, Jeddah, Dammam, Dhahran
Serbia|381|rs|Belgrade, Novi Sad
Singapore|65|sg|
Slovakia|421|sk|Bratislava, Košice
Slovenia|386|si|Ljubljana, Maribor
Solomon Islands|677|sb|Honiara
South Korea|82|kr|Seoul, Busan, Daejeon
Spain|34|es|Madrid, Barcelona, Seville, Bilbao
Sri Lanka|94|lk|Colombo, Kandy, Jaffna
Sweden|46|se|Stockholm, Gothenburg, Uppsala, Malmö, Lund
Switzerland|41|ch|Geneva, Zurich, Zürich, Basel, Bern, Lausanne
Syria|963|sy|Damascus, Aleppo, Homs
Taiwan|886|tw|Taipei, Kaohsiung
Tajikistan|992|tj|Dushanbe
Thailand|66|th|Bangkok, Chiang Mai
Timor-Leste|670|tl|Dili
Tonga|676||Nuku'alofa
Türkiye|90|tr|Istanbul, İstanbul, Ankara, Izmir, İzmir
Turkmenistan|993|tm|Ashgabat
Tuvalu|688||Funafuti
Ukraine|380|ua|Kyiv, Kiev, Kharkiv, Lviv, Odesa
United Arab Emirates|971|ae|Dubai, Abu Dhabi, Sharjah
United States||us|New York, Los Angeles, Chicago, Houston, San Francisco, Seattle, Boston, Philadelphia, Atlanta, Washington DC, California, Texas, Massachusetts, Ohio, Michigan, Illinois, Pennsylvania, New Jersey
Uzbekistan|998|uz|Tashkent, Samarkand
Vanuatu|678|vu|Port Vila
Vatican City|||
Vietnam|84|vn|Hanoi, Ho Chi Minh, Da Nang
Yemen|967|ye|Sana'a, Sanaa, Taiz
England|||London, Manchester, Leeds, Liverpool, Sheffield, Bristol, Nottingham, Leicester, Newcastle upon Tyne, Southampton, Brighton, Oxford, Coventry
Scotland||scot|Edinburgh, Glasgow, Aberdeen, Dundee, Inverness, Stirling
Wales||wales cymru|Cardiff, Swansea, Aberystwyth, Wrexham
Northern Ireland|||Belfast, Derry, Londonderry, Lisburn
`.trim().split("\n").map((line) => { const [place, dial, ends, cities] = line.split("|"); return { place, dial: dial.split(" ").filter(Boolean), ends: ends.split(" ").filter(Boolean), cities: cities.split(", ").filter(Boolean) }; });

/** The names above, for the test. */
export const places = PLACES.map((p) => p.place);

// Names that are also first names, words or parts of another name. Only a phone number, web address or city counts for these.
const NOT_BY_NAME = new Set(["Georgia", "Jordan", "Chad", "Niger", "Guinea", "Dominica"]);
const ALSO = { "Ivory Coast": "Côte d'Ivoire", "Cote d'Ivoire": "Côte d'Ivoire", "DR Congo": "Democratic Republic of the Congo", DRC: "Democratic Republic of the Congo", "Congo-Brazzaville": "Republic of the Congo", "The Gambia": "Gambia", Swaziland: "Eswatini", "Cabo Verde": "Cape Verde", USA: "United States", "U.S.A.": "United States", UAE: "United Arab Emirates", Turkey: "Türkiye", "Viet Nam": "Vietnam", "Czech Republic": "Czechia", Burma: "Myanmar", "East Timor": "Timor-Leste", "Papua New Guinea": "Papua New Guinea", "Guinea-Bissau": "Guinea-Bissau", "Equatorial Guinea": "Equatorial Guinea", "Republic of Niger": "Niger", "Republic of Chad": "Chad", "Republic of Guinea": "Guinea" };

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const word = (names) => new RegExp(`(?<![\\p{L}\\p{N}-])(?:${[...names].sort((a, b) => b.length - a.length).map(escape).join("|")})(?![\\p{L}\\p{N}])`, "gu");
const NAMED = new Map([...PLACES.filter((p) => !NOT_BY_NAME.has(p.place)).map((p) => [p.place, p.place]), ...Object.entries(ALSO), ...PLACES.flatMap((p) => p.cities.map((c) => [c, p.place]))]);
// "University of London" and "Georgia" the state say little about where someone is now, so a longer name is read first and dropped.
const PASSING = "University of London, London School of Economics, London Business School, Oxford University Press, Cambridge University Press, New Mexico, New England, Bank of England, American University in Cairo, Boston Consulting Group, Paris Agreement, Kyoto Protocol, Geneva Convention, Chicago Manual".split(", ");
const NAMES = word([...NAMED.keys(), ...PASSING]);
const DIALS = new Map(PLACES.flatMap((p) => p.dial.map((d) => [d, p.place])));

// The letters that begin a UK postcode, for the three nations that are not England.
const POSTCODE = { Scotland: /^(?:AB|DD|DG|EH|FK|G|HS|IV|KA|KW|KY|ML|PA|PH|TD|ZE)$/, Wales: /^(?:CF|LD|LL|NP|SA)$/, "Northern Ireland": /^BT$/ };

/** Every sign of a place in a text: how strong the sign is, and where it leads. */
function signs(text) {
  const found = [];
  for (const [name] of text.matchAll(NAMES)) if (NAMED.has(name)) found.push([NAMED.get(name), 1]);
  for (const [, number] of text.matchAll(/(?:\+|\b00)\s?\(?(\d[\d\s().-]{7,18}\d)/g)) {
    const digits = number.replace(/\D/g, ""), code = [4, 3, 2, 1].map((n) => digits.slice(0, n)).find((d) => DIALS.has(d));
    if (code) found.push([DIALS.get(code), 3]);
  }
  for (const [, area] of text.matchAll(/\b([A-Z]{1,2})\d[A-Z\d]?\s?\d[A-Z]{2}\b/g)) found.push([Object.keys(POSTCODE).find((n) => POSTCODE[n].test(area)) ?? "England", 3]);
  for (const _ of text.matchAll(/,\s?(?:A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])\s\d{5}\b/g)) found.push(["United States", 3]);
  return found;
}
/** The place that most signs point to, if no other comes near it. */
function strongest(found, least) {
  const sum = new Map(); for (const [place, n] of found) sum.set(place, (sum.get(place) ?? 0) + n);
  const [first, second] = [...sum].sort((a, b) => b[1] - a[1]);
  return first && first[1] >= least && first[1] >= 2 * (second?.[1] ?? 0) ? first[0] : "";
}

// ---------------------------------------------------------------- What it is about
// The words are the starts of words. "Education" itself is not one, because every CV has that heading.
const TOPICS = {
  education: "teach(?:er|ing|es)|classroom|pupils|curricul|literacy|primary school|secondary school|girls' education|tutor|pedagog|early childhood|school(?:s|children)\\b|e-?learning",
  business: "entrepreneur|start-?ups?\\b|smes?\\b|founder|small business|market access|supply chain|microfinance|fintech|e-?commerce|sales\\b|retail|exports?\\b|investors?\\b",
  community: "communit|neighbou?rhood|volunteer|homeless|social care|social work|residents|cohesion|grassroots|livelihood",
  climate: "climate|environment|net zero|renewable|solar|carbon|emission|forest|biodivers|conservation|wildlife|recycl|sustainab|ecolog|clean energy|marine",
  health: "health|medic(?:al|ine)|disease|clinic|hospital|patient|nurs(?:e|ing)|cancer|malaria|hiv\\b|epidemi|pharmac|maternal|nutrition|vaccin",
  arts: "artists?\\b|artwork|visual arts?|the arts\\b|museum|heritage|theat(?:re|er)|film|music|gallery|galleries|exhibition|poet|novel|dance|sculpt|painting|curator|photograph",
  media: "journalis|newsroom|reporters?\\b|broadcast|editor\\b|podcast|investigative|radio\\b|newspaper",
  science: "scien(?:ce|tist|tific)|laborator|genom|physic(?:s|ist)|chemis|biolog|engineer|software|machine learning|artificial intelligence|data scien|robot|quantum|programming|developer|python",
  food: "farm|agricult|agri-?|agronom|crop|livestock|poultry|fisher|aquacultur|food security|food system|irrigat|smallholder",
  rights: "human rights|women's rights|children's rights|justice|peace|democra|gender|refugee|displace|equality|advocacy|civic|legal aid|anti-?corruption|lawyer|governance",
};
const FINDERS = Object.entries(TOPICS).map(([topic, words]) => [topic, new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})`, "giu")]);
// Set phrases that name a degree, a skill or a team, not what the work is for.
const NOISE = /\b(?:bachelor|master|doctor|faculty|college|school)s?(?:'s)? of (?:science|arts|engineering|medicine|education|business)\b|\barts? and sciences?\b|\b(?:work|working|learning|team|office|fast-paced|business|dynamic) environments?\b|\bsocial media\b|\bmedia (?:kit|pack|release|enquir\w+|inquir\w+)\b|\bbusiness (?:administration|analy\w+|hours|cards?)\b|\bhealth (?:and|&) safety\b|\bcommunity (?:guidelines|forum)\b|\bprivacy policy\b|\b(?:corporate|data|good|project) governance\b|\bgender\s*:/gi;

function topicsOf(text, least) {
  const clean = text.replace(NOISE, " "), found = FINDERS.map(([topic, r]) => [topic, clean.match(r)?.length ?? 0]).filter(([, n]) => n >= least).sort((a, b) => b[1] - a[1]);
  return found.filter(([, n]) => n * 3 >= found[0][1]).slice(0, 3).map(([topic]) => topic);
}

// ---------------------------------------------------------------- Who it is
const PRESENT = /(?:present|current(?:ly)?|to date|ongoing|till date|until now|now)\b/i;
const STUDENT = /\b(?:undergraduate|graduate|postgraduate|master'?s|doctoral|ph\.?d\.?|m\.?sc\.?|b\.?sc\.?|b\.?a\.?|m\.?a\.?|mba|llb|law|medical|university|final[- ]year|(?:first|second|third|fourth)[- ]year)\s+(?:[a-z]+\s){0,2}?(?:student|candidate)\b|\bexpected (?:graduation|completion)?[^\n]{0,20}\b20\d\d\b|\b20\d\d \(expected\)|\bcurrently (?:studying|pursuing|enrolled|reading for)\b/i;
const DEGREE = /\b(?:b\.?sc|b\.?a|m\.?sc|m\.?a|mba|ph\.?d|llb|bachelor|master|doctor of|degree|diploma|undergraduate)\b/i;
const RESEARCHER = /\b(?:post-?doc(?:toral)?|research (?:fellow|associate|scientist|officer|assistant professor)|principal investigator|senior lecturer|lecturer|professor)\b/i;
// The headings of a CV, in English, French, Spanish and Portuguese.
const HEADINGS = /^[^\p{L}\n]{0,6}(?:(?:work|professional|employment|relevant|academic|career|teaching|research) (?:experience|history|background|appointments|summary|objective|profile|interests)|experience|employment|education|qualifications|publications|profile|summary|objective|skills|projects|exhibitions|personal statement|volunteering|volunteer experience|languages|awards|certifications|interests|hobbies|exp[ée]riences?(?: professionnelles?)?|formation|experiencia(?: laboral| profesional)?|educaci[óo]n|formaci[óo]n|experi[êe]ncia(?: profissional)?|forma[çc][ãa]o|references|referees)(?!\p{L})/iu, TITLE = /^[^\p{L}\n]{0,6}(?:curriculum vitae|r[ée]sum[ée]|cv)(?!\p{L})/iu;

function personIn(text, lines) {
  const now = lines.filter((l) => PRESENT.test(l)).join("\n"), top = text.slice(0, 700);
  if (STUDENT.test(top) || lines.some((l) => PRESENT.test(l) && DEGREE.test(l) && !RESEARCHER.test(l) && !/\b(?:manager|officer|director|teacher|coordinator|engineer|founder|consultant|administrator|lecturer)\b/i.test(l))) return "student";
  if (RESEARCHER.test(top) || RESEARCHER.test(now)) return "researcher";
  return STUDENT.test(text) ? "student" : "person";
}

const COUNTS = {
  nonprofit: /\bregistered charity\b|\bcharity (?:no|number|commission)\b|\bnon-?profit\b|\bnot[- ]for[- ]profit\b|\bnon-?governmental\b|\bngos?\b|\b501\s?\(c\)|\bcharitable\b|\bdonat(?:e|ion|ions)\b|\bbeneficiar(?:y|ies)\b|\bvolunteer with us\b|\bcommunity[- ]based organi[sz]ation\b|\bcommunity interest company\b|\bour (?:mission|donors|volunteers)\b|\bfoundation\b/gi,
  business: /\b(?:ltd|inc|llc|gmbh|plc|pty|limited liability)\b|\bour (?:clients|customers|products|services|prices)\b|\bpricing\b|\bbook a (?:demo|call)\b|\badd to (?:cart|basket)\b|\bshop now\b|\bfree (?:trial|quote|delivery|shipping)\b|\bcheckout\b|\bget a quote\b|\bcustomers\b/gi,
  public: /\b(?:city|county|borough|district|parish|municipal|town) council\b|\bministry of\b|\bgovernment (?:agency|department)\b|\bmunicipality\b|\bcouncil tax\b/gi,
};
function groupIn(text, host) {
  if (/(?:^|\.)(?:gov|gouv|gob|go|gub)(?:\.[a-z]{2})?$/.test(host)) return "public";
  if (/(?:^|\.)(?:edu|ac)(?:\.[a-z]{2})?$/.test(host)) return "researcher";
  const [first, second] = Object.entries(COUNTS).map(([who, r]) => [who, text.match(r)?.length ?? 0]).sort((a, b) => b[1] - a[1]);
  return first[1] >= 2 && first[1] >= 2 * second[1] ? first[0] : "";
}

/**
 * What a text says about its writer: { who, place, topics }. An empty part means that it is not clear.
 * `host` is the website's name. Without one, the text is a file: a CV, or a paper about an organisation.
 */
export function guess(all, host = "") {
  const text = all.slice(0, 60_000).replace(/[\u00a0\u2000-\u200b\u202f]/g, " ").replace(/[\u2018\u2019]/g, "'"), lines = text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => (/^(?:\p{L} ){3,}\p{L}$/u.test(l) ? l.replace(/ /g, "") : l)); // "S K I L L S" is a heading too
  const isCv = !host && (lines.some((l) => TITLE.test(l)) || lines.filter((l) => HEADINGS.test(l)).length > 1);
  const aboutMe = isCv || (host && /\b(?:i am an?|i'm an?|my (?:work|portfolio|cv|research|name is)|hire me)\b/i.test(text.slice(0, 3000)) && !/\b(?:our (?:team|clients|mission)|donate)\b/i.test(text));
  const who = aboutMe ? personIn(text, lines) : groupIn(text, host);

  // Where someone was born, or where a referee lives, is not where they are.
  const about = lines.findIndex((l) => /^[^\p{L}]{0,6}(?:references|referees)(?!\p{L})/iu.test(l)), useful = lines.slice(0, isCv && about > 0 ? about : undefined).filter((l) => !/\b(?:nationality|citizen(?:ship)?|place of birth|born in|country of origin|languages?)\b/i.test(l));
  const starts = isCv ? useful.findIndex((l) => HEADINGS.test(l)) : -1, top = useful.slice(0, starts > 0 ? starts : undefined).join("\n").slice(0, 400); // the lines with a name and an address
  const end = PLACES.find((p) => p.ends.some((e) => host.endsWith(`.${e}`)) && !["io", "ai", "co", "me", "tv", "ly", "to", "cc", "ws", "ac", "sh", "gg", "is", "it", "in", "st", "so", "am", "fm", "la", "ml", "ga", "cf", "gq", "tk", "nu"].includes(host.split(".").pop()));
  const now = useful.filter((l) => PRESENT.test(l) && /\b(?:19|20)\d\d\b/.test(l)).join("\n");
  const place = host ? end?.place ?? strongest(signs(text), 2) : strongest(signs(top), 1) || strongest(signs(now), 1) || strongest(signs(useful.join("\n")), 3);
  return { who, place, topics: topicsOf(text, 2) };
}
