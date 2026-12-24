import type { Review } from "./types.js";

// A listing review is recorded on the individual dataset entry. Import and
// submission metadata describe provenance and cannot establish verification.
export function hasReviewerEvidence(review: Review | null | undefined): boolean {
  if (!review || typeof review.reviewer !== "string" || !review.reviewer.trim()) return false;
  if (typeof review.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(review.date)) return false;
  const date = new Date(review.date + "T00:00:00Z");
  if (!Number.isFinite(date.getTime()) || !date.toISOString().startsWith(review.date)) return false;
  if (typeof review.source !== "string" || !URL.canParse(review.source)) return false;
  const url = new URL(review.source);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return false;
  return Array.isArray(review.fields) &&
    ["funding_amount", "deadline", "eligibility"].every(field => review.fields.includes(field));
}
