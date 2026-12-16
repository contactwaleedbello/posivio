import { writeFileSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Opportunity } from "./types.js";
import { linkLabel } from "./types.js";
import { slugify } from "./data.js";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toICSDate(dateStr: string): string {
  return dateStr.replace(/-/g, "");
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function stampNow(): string {
  const d = new Date();
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

function icsEscape(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export interface CalendarResult {
  icsPath: string; // empty string if the .ics file could not be written
  icsError: string | null;
  googleLink: string;
  reminders: number[];
  deadline: string | null;
}

export function buildCalendarEvent(opp: Opportunity, reminderDays: number[] = [14, 7, 2]): CalendarResult {
  const title = `Apply: ${opp.title}`;
  const details = [
    opp.title,
    `Organization: ${opp.organization}`,
    `Type: ${opp.type}`,
    opp.eligibility?.length ? `Eligibility: ${opp.eligibility.join("; ")}` : null,
    `${linkLabel(opp)}: ${opp.application_link}`,
    opp.funding_amount ? `Funding: ${opp.funding_amount}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  let icsPath = "";
  let icsError: string | null = null;
  let googleLink = "";

  if (opp.deadline) {
    const dt = toICSDate(opp.deadline);
    const dtEnd = toICSDate(addDays(opp.deadline, 1));
    const alarms = reminderDays
      .map(
        (d) =>
          [
            "BEGIN:VALARM",
            "ACTION:DISPLAY",
            `DESCRIPTION:Reminder: ${icsEscape(opp.title)} deadline is ${opp.deadline}`,
            `TRIGGER:-P${d}D`,
            "END:VALARM",
          ].join("\r\n"),
      )
      .join("\r\n");

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Posivio//EN",
      "BEGIN:VEVENT",
      `UID:${slugify(opp.id)}@posivio`,
      `DTSTAMP:${stampNow()}`,
      `DTSTART;VALUE=DATE:${dt}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${icsEscape(title)}`,
      `DESCRIPTION:${icsEscape(details)}`,
      alarms,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const outDir = path.join(os.homedir(), "Downloads");
    const slug = slugify(opp.id || opp.title);
    try {
      mkdirSync(outDir, { recursive: true });
      const icsFile = path.join(outDir, `${slug}-deadline.ics`);
      writeFileSync(icsFile, ics, "utf-8");
      icsPath = icsFile;
    } catch (err) {
      icsError = err instanceof Error ? err.message : String(err);
    }

    googleLink =
      "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      `&text=${encodeURIComponent(title)}` +
      `&dates=${dt}/${dtEnd}` +
      `&details=${encodeURIComponent(details)}`;
  }

  return { icsPath, icsError, googleLink, reminders: reminderDays, deadline: opp.deadline };
}
