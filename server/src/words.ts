// What the connector says, in the sentences approved for it and for the website, under the same numbers.
// They are copied here because the server runs without project/. http-test.mjs checks that every copy is exact.
// Words under a "C" number are the connector's own.
export const WORDS = {
  "K-13": "Not stated",
  "K-16": "We could not confirm this entry's check status — confirm on the funder's page.",
  "K-18": "Eligibility is not published in this listing. Check the funder's page for who can apply.",
  "K-19": "Details checked on {checkedDate}. A person compared the deadline, amount and eligibility with the funder's own page. Confirm again before you apply.",
  "K-65": "Deadlines change. Always confirm on the funder's own page before you apply.",
  "K-151": "Closed — this deadline has passed",
  "K-152": "No date in the dataset",
  "K-154": "Rolling — check listing",
  "K-156": "Could not be read — check the listing",
  "K-157": "Organisation not named in this listing",
  "K-162": "Matching listings with passed deadlines: {hidden}",
  "K-175": "Listed as closed in the dataset",
  "K-187": "Not yet checked. A person added this listing by hand, but no check against the funder's page is recorded. Confirm the deadline, amount and eligibility before you apply.",
  "K-188": "Not yet checked. This listing was collected automatically from a public listing. Confirm the deadline, amount and eligibility before you apply.",
  "K-191": "Showing {shown} of {matches} matching listings.",
  "K-192": "No listings match this search. Try fewer words or remove a filter.",
  "K-193": "No listing has the id or title “{requested}”. Use search_opportunities to find the right one.",
  "N-03": "Every listing that matches “{term}” has passed its deadline.",
  "P-20": "Matches the official page. On {checkDate} our system compared the deadline and amount with the official government page. It did not check who can apply, so read that before you apply.",
  "C-01": "Showing {shown} of {matches} open listings that fit {who} in {country}.",
  "C-02": "Few listings fit every answer, so these come close.",
  "C-03": "Also open, but only to women or under-35s, or to groups they lead: {n}. Say if that applies.",
  "C-04": "A listing fits when nothing in it rules the applicant out. Read the funder's full rules before you apply.",
  "C-05": "Posivio looked through the {n} open listings it has. Other funders have more.",
  "C-06": "Posivio does not know the place “{requested}”. Use a country's full name, or England, Scotland, Wales or Northern Ireland.",
  "C-08": "Read from the official page by our system on {readDate}. Nobody at Posivio has checked it. Read who can apply on that page first.",
  "C-09": "Posivio looked through {n} open listings: {own} of its own, and {government} read on {readDate} from Grants.gov (United States), Find a grant (United Kingdom) and the EU Funding Portal (European Union). Other funders have more.",
  "C-10": "Not yet checked by a person. An AI assistant read the funder's own page on {readDate}. Confirm the deadline, amount and eligibility before you apply.",
  "C-11": "No listing has all of “{term}”. These are the closest.",
  "C-13": "Listings that match all of “{term}”: {n}. The others come close.",
  "C-12": "It may not be open yet.",
  "C-14": "It opens on {date}.",
  "C-15": "It opens in {month}.",
  "C-16": "It may be open now. The funder said {month}.",
  "C-07": "None of Posivio's {n} open listings is open to {who} in {country}. Other funders have more.",
} as const;

/** Why a listing fits, in the website's words. match-test.mjs checks that they are the same. */
export const REASONS = {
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
};

/** The request that also searches the web. A person chooses it. It is the same as on the website. */
export const REQUEST = `Find funding I can apply for.

1. If you have Posivio, use its find_matches first. Ask me who is applying and where, if I haven't said.
2. Then search the web for open calls that fit me and that Posivio doesn't have. Read each funder's own page. Leave out any that has closed, or that I can't apply for.
3. List those apart, under "Not checked by Posivio". Give each one's link, deadline, amount and who can apply. Say so when you can't find one of these.

If you can't search the web, tell me.`;

export function say(id: keyof typeof WORDS, values: Record<string, string | number> = {}): string {
  return WORDS[id].replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
}
