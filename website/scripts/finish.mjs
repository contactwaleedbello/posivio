// Runs after `next build`. The pages carry their own styles and scripts, so Next's browser files are not
// used. They would also publish the whole dataset, including where each listing came from, so they go.
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const out = fileURLToPath(new URL("../out/", import.meta.url));
const pages = readdirSync(out, { recursive: true }).filter((f) => f.endsWith(".html"));
const using = pages.filter((f) => readFileSync(join(out, f), "utf8").includes("/_next/"));
if (using.length) throw new Error(`${using.length} pages still load Next's browser files, for example ${using[0]}.`);
rmSync(join(out, "_next"), { recursive: true, force: true });
console.log(`${pages.length} pages ready in out/`);
