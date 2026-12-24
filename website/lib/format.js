// Pure helpers safe for both server and client components (no Node imports).

export const REPO_URL = "https://github.com/contactwaleedbello/posivio";
export const RELEASES_URL = `${REPO_URL}/releases/latest`;
export const HOSTED_MCP_URL = "https://posivio.fly.dev/mcp";

export const SCOPE_ORDER = { global: 0, africa: 1, thematic: 2, country: 3, unknown: 4 };
export const TYPE_LABELS = {
  grant: "Grant",
  fellowship: "Fellowship",
  seminar: "Seminar",
  event: "Event",
  other: "Other",
};
export const SCOPE_LABELS = {
  global: "Global",
  africa: "Africa",
  thematic: "Thematic",
  country: "Country",
  unknown: "Scope unknown",
};

export function isSourceListing(o) {
  return o.added_by === "collector" && /\/feed(?:\.xml|\/)?$/i.test(o.source || "");
}

export function linkLabel(o) {
  return isSourceListing(o) ? "Source listing (application portal unverified)" : "Application information";
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function deadlineLabel(o) {
  if (o.deadline) return formatDate(o.deadline);
  return o.rolling ? "Rolling" : "Unknown — check the listing";
}

export function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function daysUntil(iso) {
  if (!iso) return null;
  const target = new Date(`${iso}T00:00:00Z`).getTime();
  const now = new Date(`${todayISO()}T00:00:00Z`).getTime();
  return Math.round((target - now) / 86_400_000);
}

/** open | soon (<=30 days) | closed | unknown | rolling */
export function deadlineState(o) {
  if (o.rolling) return "rolling";
  if (!o.deadline) return "unknown";
  const days = daysUntil(o.deadline);
  if (days < 0) return "closed";
  if (days <= 30) return "soon";
  return "open";
}

export function deadlineStateLabel(state, o) {
  switch (state) {
    case "closed":
      return "Deadline passed";
    case "soon": {
      const days = daysUntil(o.deadline);
      if (days === 0) return "Closes today";
      return `Closes in ${days} day${days === 1 ? "" : "s"}`;
    }
    case "rolling":
      return "Rolling";
    case "unknown":
      return "Deadline unknown";
    default:
      return "Open";
  }
}

export function scopeLabel(o) {
  const base = SCOPE_LABELS[o.scope] ?? o.scope;
  if (o.scope === "country" && o.country) return `${base} · ${o.country}`;
  if (o.scope === "unknown" && o.region) return o.region;
  if (o.scope === "africa" && o.region) return `${base} · ${o.region}`;
  return base;
}

export function googleCalendarUrl(o) {
  if (!o.deadline) return null;
  const start = o.deadline.replaceAll("-", "");
  const d = new Date(`${o.deadline}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  const end = d.toISOString().slice(0, 10).replaceAll("-", "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Apply: ${o.title}`,
    dates: `${start}/${end}`,
    details: [
      o.title,
      `Organization: ${o.organization}`,
      `Type: ${o.type}`,
      `Eligibility: ${(o.eligibility || []).join("; ")}`,
      `Application information: ${o.application_link}`,
      o.funding_amount ? `Funding: ${o.funding_amount}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
