// Every sentence on the site comes from the approved lists, by its number. An unknown number or a missing
// value stops the build, so a page can never show a gap or a typed count.
import experience from "../../project/product/experience.json";
import added from "../../project/product/added-words.json";
import { counts } from "./listings";

export const LINK = "https://posivio.fly.dev/mcp";
export const REPO = "https://github.com/contactwaleedbello/posivio";

const words = { ...Object.fromEntries(experience.copy.map((c) => [c.id, c.text])), ...added.words };
const known = { ...counts, toolCount: process.env.TOOL_COUNT, localToolCount: process.env.LOCAL_TOOL_COUNT };
const id = (n) => (typeof n === "number" ? `K-${String(n).padStart(2, "0")}` : n);

// The sentence as written, with its {names} still in place. For text a script fills in later.
export function raw(n) {
  const text = words[id(n)];
  if (!text) throw new Error(`There are no approved words numbered ${id(n)}.`);
  return text;
}
export const k = (n, values = {}) => raw(n).replace(/\{(\w+)\}/g, (_, name) => {
  const value = { ...known, ...values }[name];
  if (value === undefined || value === null || value === "") throw new Error(`${id(n)} needs a value for {${name}}.`);
  return value;
});

export const typeName = (o) => k({ grant: 119, fellowship: 120, seminar: 121, event: 122, other: 123 }[o.type]);
export const scopeName = (o) => o.place || k({ global: 126, africa: 127, thematic: 128, country: 129, unknown: "N-01" }[o.scope]);
export const linkName = (o) => k(o.toPublicListing ? 145 : 144, { title: o.title });
