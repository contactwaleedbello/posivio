// Reads a search the way a person means it: what kind of funding, who it's for, where, and what it's about.
// The Search page runs it in the visitor's browser, and the connector on the server. server/src/find.js is an exact copy, and server/find-test.mjs checks it.
//   listing: what match.js needs, and { name, text, about, own }  name and text come from asWords. about: the ideas its full text holds.
//   where:   { places: [{ place, groups }], groups: { name: [places] }, you }  you: the answers someone has kept, or nothing.
import { rate } from "./match.js";

/** Small letters, no accents, and one space around each word. */
export const asWords = (text) => ` ${text.toLowerCase().normalize("NFD").replace(/[\p{M}'’]/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
// The space before is part of the match. A look-behind would stop the whole page in Safari before 16.4.
const whole = (words) => new RegExp(` (?:${words})(?= )`, "g");

// Each kind: its types, the words people type for it, the words that mark one in a listing of another type, and who most often asks for it.
const KINDS = [
  [["internship"], "interns?|internships?|traineeships?|(?:work )?placements?", "interns?|internships?|traineeships?", ["student", "person"]],
  [["fellowship"], "scholarships?|bursar(?:y|ies)|study abroad|tuition", "scholarships?|bursar(?:y|ies)", ["student"]],
  [["fellowship"], "fellowships?|fellows?", "fellowships?", ["person", "student"]],
  [["seminar"], "seminars?|webinars?", "seminars?|webinars?"], [["event"], "events?|summits?|conferences?", "events?|summits?|conferences?"],
  [["seminar", "event", "other"], "trainings?|courses?|workshops?|bootcamps?", "trainings?|courses?|workshops?|bootcamps?"],
  [["grant", "other"], "grants?|funds?|funding|funders?|money|financ(?:e|ing)|donors?|donations?", "grants?|funds?|funding"],
].map(([types, typed, words, lean]) => ({ types, typed: whole(typed), words: whole(words), lean: lean ?? ["nonprofit", "person"] }));

const WHO = [
  ["nonprofit", "ngos?|npos?|non ?profits?(?: organi[sz]ations?)?|not for profits?|charit(?:y|ies)|csos?|cbos?|civil society(?: organi[sz]ations?| groups?)?|(?:community|grassroots|womens|youth) (?:groups?|organi[sz]ations?)|organi[sz]ations?"],
  ["business", "start ?ups?|(?:small )?business(?:es)?|compan(?:y|ies)|m?smes?|entrepreneurs?|founders?|social enterprises?"],
  ["student", "students?"], ["researcher", "researchers?|academics?|scientists?|universities"],
  ["public", "councils?|local (?:governments?|authorit(?:y|ies))|municipalit(?:y|ies)|public bod(?:y|ies)"],
  ["person", "individuals?|professionals?|freelancers?"],
].map(([who, words]) => ({ who, words: whole(words) }));

// Each idea: its name, the words that a listing uses for it, other words that people type, its topic in the questions, and the ideas closest to it.
const IDEAS = [
  ["online violence", "tfgbv|technology facilitated (?:gender based )?violence(?: against women(?: and girls)?)?|(?:online|digital|cyber) ?(?:gender based )?(?:violence|abuse|harassment|bullying)|image based abuse", "tf ?gbv|tf ?vawg?|ogbv|(?:online|digital) (?:s?gbv|vawg?)", "", ["gender violence", "digital rights", "women"]],
  ["gender violence", "s?gbv|vawg?|gender based violence|violence against (?:women|girls|children)(?: and (?:girls|children))?|(?:domestic|economic) (?:violence|abuse)|(?:child )?sexual (?:violence|abuse|assault|exploitation|harassment)|intimate partner violence|femicide|fgm|female genital \\w+|child marriage|human trafficking", "gender violence|rape|anti trafficking", "", ["women", "online violence"]],
  ["digital rights", "(?:digital|internet|online) (?:rights|safety|security|freedoms?|privacy|protection)|cyber ?security|(?:dis|mis)information", "", "", ["online violence", "rights"]],
  ["core costs", "core (?:funding|support|costs)|unrestricted|flexible (?:funding|support|grants?|small grants?|core support)|operating (?:grants?|costs|support)|general support", "(?:unrestricted|flexible) funds?", "", ["capacity"]],
  ["capacity", "capacity (?:building|strengthening|development)|institutional strengthening|organi[sz]ational development", "", "", ["core costs"]],
  ["reproductive health", "srhr?|(?:sexual and )?reproductive (?:health(?: and rights)?|rights)|sexual health|family planning|contracepti\\w+|matern\\w+|menstrua\\w+|midwi\\w+", "", "", ["health", "women"]],
  ["mental health", "mental (?:health|illness)|mhpss|psychosocial|suicide|depression|trauma", "", "", ["health"]],
  ["hiv", "hiv(?: aids)?|aids", "", "", ["health"]],
  ["disability", "disab\\w+|deaf\\w*|blind\\w*|autis\\w+|special needs", "pwds?|people with disabilities|persons with disabilities", "", ["rights"]],
  ["lgbt", "lgbt\\w*|queer|transgender|sexual orientation|homophob\\w+", "gay|lesbian|trans", "", ["rights"]],
  ["refugees", "refugees?|(?:internally )?displace\\w+|migrants?|migration|asylum(?: seekers?)?|idps?", "", "", ["humanitarian", "rights"]],
  ["humanitarian", "humanitarian|emergenc\\w+|disasters?(?: relief)?|crisis|rapid response|urgent \\w+", "relief|urgent", "", ["refugees", "peace"]],
  ["peace", "peace ?(?:building|keeping|making)|peace\\w*|conflicts?|extremism", "", "", ["rights"]],
  ["water", "water|sanitation|hygiene", "wash", "", ["health", "climate"]],
  ["energy", "energy|solar|renewables?|electric\\w*|hydrogen", "", "", ["climate"]],
  ["ai", "ai|artificial intelligence|machine learning", "", "", ["technology"]],
  ["women", "wom[ae]ns?|girls?|gender|femini\\w+|females?|mothers?", "ladies|gender (?:equality|justice)|womens rights", "", ["gender violence", "rights"]],
  ["children", "child(?:ren|hood)?|orphans?|early years", "kids?", "", ["youth", "education"]],
  ["youth", "youths?|young|under 35s?|adolescen\\w+|teen\\w*", "", "", ["children", "leadership"]],
  ["phd", "phds?|dphil|doctora\\w+", "", "", ["masters"]], ["postdoc", "post ?doc\\w*", "", "", ["phd"]],
  ["masters", "masters?|msc|mba|postgraduate|graduate (?:degrees?|stud(?:y|ies)|programmes?|programs?)", "", "", ["phd"]],
  ["undergraduate", "undergraduates?|bachelors?", "", "", ["masters"]],
  ["health", "health\\w*|medic\\w+|disease|hospitals?|patients?|clinic\\w*", "", "health", []],
  ["climate", "climate\\w*|environment\\w*|conservation|biodivers\\w+|nature|carbon|forest\\w*|wildlife", "climate (?:change|action|justice)|green", "climate", ["energy"]],
  ["education", "educat\\w+|schools?|teach\\w+|literacy|learning", "", "education", []],
  ["food", "agri\\w+|farm\\w*|foods?|nutrition|crops?|livestock|fisher\\w+", "food security", "food", []],
  ["rights", "human rights(?: defenders?)?|rights|justice|democra\\w+|governance|accountability|civic(?: space)?|equality", "advocacy|activis\\w+", "rights", ["peace"]],
  ["arts", "arts?|artists?|cultur\\w+|heritage|creativ\\w+", "", "arts", []],
  ["media", "media|journalis\\w+|newsrooms?|reporters?", "", "media", []],
  ["technology", "technolog\\w+|innovat\\w+|digital|software|engineer\\w+", "tech|stem|science", "science", ["ai"]],
  ["livelihoods", "entrepreneurship|livelihoods?|economic empowerment|employment|small business\\w*|microfinance|jobs?", "income generation", "business", []],
  ["community", "communit\\w+|poverty|volunteer\\w*|housing", "community development", "community", []],
  ["leadership", "leader\\w*", "", "leadership", []],
  ["research", "research", "", "", ["technology"]],
].map(([name, words, typed, topic, near]) => ({ name, topic, near, words: whole(words), typed: whole(typed ? `${typed}|${words}` : words) }));
// The longest words are read first, so "climate justice" is not read as "justice".
const ideaNamed = (name) => IDEAS.find((idea) => idea.name === name);
const holds = (words, text) => { words.lastIndex = 0; return words.test(text); };
/**
 * The ideas that a text holds. The server sends them with each grant, in place of the text.
 * @returns {string[]}
 */
export const ideasIn = (text) => { const words = asWords(text); return IDEAS.filter((idea) => holds(idea.words, words)).map((idea) => idea.name); };

// Other names for a place, and the people from it when that isn't a simple ending.
const ALIASES = { "united kingdom": "uk|britain|british|great britain", "united states": "usa|america|american|americans", "democratic republic of the congo": "drc|dr congo|congolese", "republic of the congo": "congo|congo brazzaville", "cote divoire": "ivory coast|ivorian", turkiye: "turkey|turkish", ghana: "ghanaians?", togo: "togolese", niger: "nigeriens?", "burkina faso": "burkinabes?", madagascar: "malagasy", mauritius: "mauritians?", botswana: "batswana", lesotho: "basotho", scotland: "scottish", wales: "welsh", france: "french", germany: "germans?", ireland: "irish", spain: "spanish", morocco: "moroccans?", mozambique: "mozambicans?", philippines: "filipin[oa]s?", "european union": "eu|europe|europeans?", "latin america and the caribbean": "latin america|caribbean", africa: "(?:east|west|central|north|northern|eastern|western)(?:ern)? africans?|africans?", "sub saharan africa": "sub saharan africans?", "southern africa": "southern africans?", eswatini: "swaziland", gambia: "the gambia", netherlands: "dutch|holland", "cape verde": "cabo verde" };
const SMALL = whole("a|an|and|any|all|are|as|at|based|be|best|by|can|currently?|do|does|find|for|from|fully|funded|get|give|have|help|how|i|im|in|into|is|it|latest|list|looking|me|my|near|need|new|now|of|on|open|opening|opportunit(?:y|ies)|or|our|please|programs?|programmes?|projects?|search|show|someone|support|that|the|their|there|they|this|to|upcoming|up|us|want|we|what|which|who|with|work|working|year|you|your|apply|applying|applications?|available|eligible|calls?|proposals?|202\\d");

/** What someone asks for. Each part is taken out as it is read, and `rest` holds the words that are left. */
export const understand = (query, { places, groups }) => {
  let text = asWords(query);
  const take = (words, fits = () => true) => { let took = false; text = text.replace(words, (found) => { if (!fits(found.trim())) return found; took = true; return " , "; }).replace(/ +/g, " "); return took; };
  const all = [...Object.keys(groups), ...places.map((p) => p.place)].map((place) => [place, asWords(place).trim()]).sort((a, b) => b[1].length - a[1].length);
  // "US" is a country, and "us" is mostly not.
  if (/\bU\.?S\.?\b/.test(query) || / (?:in|from) (?:the )?us /.test(text)) text = text.replace(/ us /, " usa ");
  const before = text, place = all.find(([, name]) => take(whole(`(?:the )?${name}(?:(?:n|an|ian|ese|i)s?)?${ALIASES[name] ? `|${ALIASES[name]}` : ""}`)))?.[0] ?? "";
  // A name such as "women's organisations" says both who and what.
  const about = IDEAS.filter((idea) => /^(?:women|youth)$/.test(idea.name) && holds(whole(idea.name === "women" ? "womens (?:groups?|organi[sz]ations?)" : "youth (?:groups?|organi[sz]ations?)"), text));
  // Ideas of several words come before single words, so "core funding" is not read as "funding". "Small business" says who is asking.
  for (const idea of IDEAS) if (idea.name !== "livelihoods" && take(idea.typed, (found) => found.includes(" ")) && !about.includes(idea)) about.push(idea);
  const who = WHO.find(({ words }) => take(words))?.who ?? "";
  const kind = KINDS.find(({ typed }) => take(typed));
  for (const { typed } of KINDS) if (kind) take(typed); // "funding grants" asks for one kind
  for (const idea of IDEAS) if (take(idea.typed) && !about.includes(idea)) about.push(idea);
  const there = !!place && new RegExp(` (?:in|at)(?: the)? (?:${asWords(place).trim()}${ALIASES[asWords(place).trim()] ? `|${ALIASES[asWords(place).trim()]}` : ""}) `).test(before); // "in the UK", not "for British"
  const rest = text.replace(/,/g, " ").replace(/ +/g, " ").replace(SMALL, "").split(" ").filter(Boolean);
  return { kind, who, place, there, about, rest, phrase: asWords(query).trimEnd() };
};

// Each word must begin a word in the listing, so "ngo" does not find "ongoing". "Films" also finds "film".
const has = (text, w) => text.includes(` ${w}`) || (w.length > 3 && w.endsWith("s") && text.includes(` ${w.slice(0, -1)} `));

const FEW = 5, PAGE = 10;
/**
 * The listings that fit a search, the best first. `sure` is false when none has all of it, and these are only the closest.
 * `list` has the open ones, or the closed ones when nothing is open. `all` has both. The last `near` of each don't have all of it, but come close.
 */
export const lookUp = (listings, query, where, today) => {
  const ask = understand(query, where), money = !ask.kind || ask.kind.types[0] === "grant", { kind, who, place, there, about, rest, phrase } = ask, EVERY = ["women", "under-35"];
  const inside = where.groups[place], home = where.places.find((p) => p.place === place), names = place && whole(`${asWords(place).trim()}\\w*${ALIASES[asWords(place).trim()] ? `|${ALIASES[asWords(place).trim()]}` : ""}`);
  const said = about.map((idea) => (idea.name === "women" ? "women" : idea.name === "youth" ? "under-35" : "")), researching = who === "researcher" || about.some((idea) => ["research", "phd", "postdoc"].includes(idea.name));
  const many = phrase.trim().includes(" ") && phrase.length > 6, kept = where.you ?? {};

  // How well a listing is about one idea: 3 in its name, 2 as its main topic, 1 in its text.
  const level = (l, { name, words, topic }) => {
    const off = topic && l.topics.length && !l.topics.includes(topic); // "Animal health" is about food and farming
    if (holds(words, l.name)) return off ? 1 : 3;
    if (name === "women" && l.only.includes("women")) return 3;
    if (topic && l.topics.length) return l.topics[0] === topic ? 2 : l.topics.includes(topic) ? 1.5 : 0; // a funder's name, such as "Department of Health", is not what a grant is about
    return l.about.includes(name) || holds(words, l.text) ? 1 : 0;
  };
  /** null when it is not open to people there. A group of countries also finds what is open in one of them. */
  const placed = (l) => {
    const named = holds(names, l.name) ? 2 : holds(names, l.text) ? 1 : 0;
    if (l.not.includes(place)) return null;
    if (!l.where.length) return named ? named - 1 : null;
    if (inside) { const n = l.where.includes(place) ? 3 : l.where.some((p) => inside.includes(p) || (where.groups[p] ?? []).some((q) => inside.includes(q))) ? 2 : l.where.includes("Worldwide") ? 1 : 0; return n ? n + (named === 2 ? 2 : 0) : named ? -3 : null; }
    if (l.where.includes(place)) return 4;
    return [...home.groups, "Worldwide"].some((p) => l.where.includes(p)) && !home.groups.some((p) => l.not.includes(p)) ? 1 + named : named ? -3 : null;
  };

  const found = [];
  for (const l of listings) {
    // A funder's or a programme's own name always counts.
    const exact = many && l.name.includes(phrase);
    let score = exact ? 40 : 0, hits = 0, near = 0;
    const named = !kind || kind.types.includes(l.type) || holds(kind.words, l.name), right = named || (!money && holds(kind.words, l.text));
    if (kind && kind.types.includes(l.type)) score += 2; else if (!money) score -= named ? 0 : 4; // it only mentions scholarships
    const spot = place ? placed(l) : 0;
    if (!exact && spot === null) continue;
    score += 1.5 * (spot ?? 0);
    if (l.work && l.work !== place && !inside?.includes(l.work)) score -= 4; // the work is somewhere else
    if (there && kind?.lean[0] !== "nonprofit" && !holds(names, l.name) && !holds(names, l.text)) score -= 3; // "scholarships in the UK" asks where to study
    const asks = (as) => rate(l, { who: as, place: "", groups: [], topics: [], want: "", only: EVERY }, today);
    // Someone who says nothing about themselves is most likely with a nonprofit, or on their own.
    const mine = who ? [who] : kept.who ? [kept.who] : kind?.lean ?? ["nonprofit", "person"], rated = mine.map(asks).filter(Boolean).sort((a, b) => b.score - a.score)[0];
    if (!exact && who && !rated && !(who === "business" && l.topics.includes("business"))) continue;
    score += rated ? rated.score - 3 * l.only.length : -5;
    if (l.research) score += researching ? 4 : -5;
    l.only.forEach((rule) => { if (said.includes(rule)) score += 3; });
    if (!place) {
      // Without a place, what people in Africa can apply for comes first, then the rest. Kept answers say it better.
      const here = kept.place ? [kept.place, ...(where.places.find((p) => p.place === kept.place)?.groups ?? [])] : null, africa = where.groups.Africa;
      if (here ? here.some((p) => l.where.includes(p)) : l.where.some((p) => /Africa/.test(p) || africa.includes(p))) score += 3;
      else if (l.where.includes("Worldwide")) score += 2; else if (l.where.length) score -= 5;
      if (here?.some((p) => l.not.includes(p))) score -= 4;
    }
    if (l.own) score += 1.5;
    if (l.soon && !l.end) score -= 3; // nobody can start on it yet
    for (const idea of about) {
      const n = level(l, idea);
      if (n) { hits++; score += 2 * n; } else near = Math.max(near, ...idea.near.map((name, i) => (level(l, ideaNamed(name)) ? 0.9 - 0.2 * i : 0)));
    }
    for (const w of rest) { const n = has(l.name, w) ? 3 : has(l.text, w) ? 1 : 0; if (n) hits++; score += 2 * n; }
    const full = exact || (right && hits === about.length + rest.length);
    found.push({ l, score, exact, full, close: money ? hits + near + (right ? 0.05 : 0) : named ? hits + near + 0.8 : Math.min(hits + near, 0.8) }); // with no scholarship on a subject, other scholarships are close. Any grant is not
  }
  const asked = about.length + rest.length, sure = found.filter((m) => m.full), open = sure.filter((m) => !m.l.closed);
  // The closest also hold what is near to near, such as a women's fund for someone who asks about online violence.
  const closest = () => {
    const others = found.filter((m) => !m.full && !m.l.closed), best = Math.max(0, ...others.map((m) => m.close)), some = best >= 0.4 || (!asked && best) ? others.filter((m) => m.close >= Math.max(0.4, best - (money ? 0.45 : 1))) : [];
    for (const m of some) m.score += 10 * m.close;
    return some;
  };
  // One funder with ten grants should not fill the page.
  const better = (a, b) => b.score - a.score || (a.l.end || "9999").localeCompare(b.l.end || "9999"), seen = {};
  const sorted = (some) => {
    for (const m of some.sort(better)) { const n = seen[m.l.funder] = (seen[m.l.funder] ?? 0) + 1; if (m.l.funder) m.score -= Math.min(n - 1, 4); }
    return some.sort(better).map((m) => m.l);
  };
  const all = sorted(sure.length ? sure : closest()), list = open.length ? all.filter((l) => !l.closed) : all;
  // Few listings name a narrow subject. The closest follow them, up to a page, so that one new listing never hides the rest.
  const few = open.length > 0 && open.length < FEW && about.length > 0 && !rest.length && !open.some((m) => m.exact), near = few ? sorted(closest()).slice(0, PAGE - open.length) : [];
  return { list: [...list, ...near], all: [...all, ...near], near: near.length, sure: sure.length > 0, open: open.length, ask };
};
