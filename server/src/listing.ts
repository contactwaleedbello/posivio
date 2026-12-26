import { fitOf } from "./fit.js";
import { hasReviewerEvidence, isDay, officialCheckDate } from "./review.js";
import { isPublicListing, isSoon, type Opportunity } from "./types.js";

/** What matching and searching compare. The website works out the same facts for its own cards. */
export const forMatching = (o: Opportunity) => ({
  ...fitOf(o), type: o.type, region: (o.country && o.region) || undefined, funder: o.organization || undefined, end: isDay(o.deadline) ? o.deadline : undefined, soon: isSoon(o),
  checked: (o.review ? hasReviewerEvidence(o.review) : !!officialCheckDate(o.official_check)) || !isPublicListing(o),
});
