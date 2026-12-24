// Every sentence on the site. Words come from the approved files, and every number in them is counted when the site is built.
import { readFileSync } from "node:fs";
import path from "node:path";
import { all, formatDate, updatedAt } from "./register";

export const ENDPOINT = "https://posivio.fly.dev/mcp";
export const REPO = "https://github.com/contactwaleedbello/posivio";

const read = (file) => readFileSync(path.resolve(process.cwd(), "..", file), "utf8");
const texts = Object.fromEntries(
  ["project/product/experience.json", "project/design/system/copy.json", "project/product/added-words.json"].flatMap((file) => JSON.parse(read(file)).copy.map((c) => [c.id, c.text])),
);

const tools = (file) => read(`server/src/${file}`).split("server.registerTool(").length - 1;
const countries = all.filter((o) => o.country).flatMap((o) => o.country.split(" and ")); // one listing names two countries
const counts = {
  total: all.length,
  countryCount: new Set(countries.map((c) => (["England", "Wales", "UK"].includes(c) ? "United Kingdom" : c))).size,
  toolCount: tools("read-tools.ts"),
  localToolCount: tools("read-tools.ts") + tools("index.ts"),
  updatedDate: formatDate(updatedAt),
};
for (const [name, n] of Object.entries(counts)) if (!n) throw new Error(`Cannot build: ${name} could not be counted`);

/** The approved text as written, with its braces. */
export function raw(id) {
  if (!texts[id]) throw new Error(`Cannot build: there is no approved text ${id}`);
  return texts[id];
}

/** The approved text with its braces filled. */
export function say(id, values = {}) {
  return raw(id).replace(/\{(\w+)\}/g, (_, name) => {
    const value = values[name] ?? counts[name];
    if (value === undefined) throw new Error(`Cannot build: ${id} needs a value for ${name}`);
    return value;
  });
}
