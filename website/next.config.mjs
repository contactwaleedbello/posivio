import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");

// The number of tools is counted from the server's own code, so the pages cannot disagree with it.
const tools = (file) => {
  const n = readFileSync(join(repo, "server/src", file), "utf8").match(/^\s*server\.registerTool\(/gm)?.length ?? 0;
  if (!n) throw new Error(`No tools found in server/src/${file}, so the pages cannot say how many there are.`);
  return n;
};
const hosted = tools("read-tools.ts");

/** @type {import('next').NextConfig} */
export default {
  output: "export",
  trailingSlash: true,
  // The words, the listings and the design system live outside website/.
  turbopack: { root: repo },
  env: { TOOL_COUNT: String(hosted), LOCAL_TOOL_COUNT: String(hosted + tools("index.ts")) },
};
