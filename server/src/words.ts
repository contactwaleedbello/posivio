// What the connector says, in the sentences approved for it and for the website, under the same numbers.
// They are copied here because the server runs without project/. http-test.mjs checks that every copy is exact.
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
} as const;

export function say(id: keyof typeof WORDS, values: Record<string, string | number> = {}): string {
  return WORDS[id].replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
}
