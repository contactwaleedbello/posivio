import type { OfficialCheck, Review } from "./types.js";

export function isDay(day: unknown): day is string {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(day);
}

// The day the collector last found the deadline and amount equal to the official page, or null.
export function officialCheckDate(check: OfficialCheck | null | undefined): string | null {
  return check && isDay(check.date) && Array.isArray(check.fields) &&
    ["deadline", "funding_amount"].every(field => check.fields.includes(field)) ? check.date : null;
}

// A listing review is recorded on the individual dataset entry. Import and
// submission metadata describe provenance and cannot establish verification.
export function hasReviewerEvidence(review: Review | null | undefined): boolean {
  if (!review || typeof review.reviewer !== "string" || !review.reviewer.trim()) return false;
  if (!isDay(review.date)) return false;
  if (typeof review.source !== "string" || !URL.canParse(review.source)) return false;
  const url = new URL(review.source);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return false;
  return Array.isArray(review.fields) &&
    ["funding_amount", "deadline", "eligibility"].every(field => review.fields.includes(field));
}
