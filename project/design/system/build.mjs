// Posivio design system builder. No dependencies.
//   node build.mjs          writes tokens.css and the tables in DESIGN-SYSTEM.md
//   node build.mjs --check  writes nothing; fails if a generated file is stale or a rule is broken
import { readFileSync, writeFileSync } from "node:fs";
const at = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(at(p), "utf8");
const json = (p) => JSON.parse(read(p));
const checkOnly = process.argv.includes("--check");
const problems = [];
const T = json("tokens.json");
const entries = (o) => Object.entries(o).filter(([k]) => !k.startsWith("$"));

// 1. Resolve every role to a foundation colour.
const hexOf = (ref) => {
  const m = /^\{([\w-]+)\.([\w-]+)\}$/.exec(ref);
  const v = m && T.foundation[m[1]]?.[m[2]]?.$value;
  if (!v) problems.push(`role points to a missing colour: ${ref}`);
  return v ?? "#000000";
};
const themes = { light: {}, dark: {} };
for (const [name, r] of entries(T.role)) for (const t of ["light", "dark"]) themes[t][name] = hexOf(r[t]);

// 2. Write tokens.css.
const rem = (px) => `${px / 16}rem`;
const font = (t, size) => `${t.weight} ${rem(size)}/${t.line} var(--${t.family})`;
const varName = (ref) => `--c-${ref.slice(1, -1).replace(".", "-")}`;
const used = new Set(entries(T.role).flatMap(([, r]) => [r.light, r.dark]));
const css = [
  "/* Posivio design tokens. Generated from tokens.json by build.mjs. Do not edit. */",
  ":root {",
  "  color-scheme: light dark;",
  "",
  "  /* foundation colours that have a role */",
  ...entries(T.foundation).flatMap(([f, steps]) => entries(steps).filter(([s]) => used.has(`{${f}.${s}}`)).map(([s, v]) => `  --c-${f}-${s}: ${v.$value};`)),
  "",
  "  /* colour roles, light theme */",
  ...entries(T.role).map(([n, r]) => `  --${n}: var(${varName(r.light)});`),
  // The page-top gradient fades into the page ground, so nothing marks where it ends.
  "  --wash: linear-gradient(to bottom, transparent 35%, var(--bg)), radial-gradient(70% 100% at 12% 0%, var(--wash-1), transparent), radial-gradient(70% 100% at 88% 0%, var(--wash-2), transparent);",
  "  --wash-panel: linear-gradient(100deg, var(--wash-1), var(--wash-2));",
  "  --feature: linear-gradient(120deg, var(--feature-1), var(--feature-2));",
  "",
  "  /* type */",
  ...entries(T.font).map(([n, v]) => `  --${n}: ${v.$value};`),
  ...entries(T.type).map(([n, t]) => `  --type-${n}: ${font(t, t.size)};`),
  ...entries(T.type).filter(([, t]) => t.tracking !== "0").map(([n, t]) => `  --track-${n}: ${t.tracking};`),
  "",
  "  /* space, layout, size and line */",
  ...entries(T.space).map(([n, v]) => `  --space-${n}: ${v}px;`),
  ...entries(T.layout).map(([n, v]) => `  --${n}: ${v.$value};`),
  ...entries(T.radius).map(([n, v]) => `  --radius-${n}: ${v.$value};`),
  ...entries(T.size).map(([n, v]) => `  --size-${n}: ${v.$value};`),
  ...entries(T.line).map(([n, v]) => `  --line-${n}: ${v.$value};`),
  "}",
  "",
  "/* dark theme: follows the reader's device */",
  "@media (prefers-color-scheme: dark) {",
  "  :root {",
  ...entries(T.role).map(([n, r]) => `    --${n}: var(${varName(r.dark)});`),
  "  }",
  "}",
  "",
  `@media (max-width: ${T.breakpoints.wide.$value}) {`,
  "  :root {",
  ...entries(T.type).filter(([, t]) => t.small !== t.size).map(([n, t]) => `    --type-${n}: ${font(t, t.small)};`),
  "  }",
  "}",
  "",
  `@media (max-width: ${T.breakpoints.narrow.$value}) {`,
  "  :root {",
  ...entries(T.layout).filter(([, v]) => v.small).map(([n, v]) => `    --${n}: ${v.small};`),
  "  }",
  "}",
  "",
].join("\n");

// 3. Measure contrast in both themes.
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const floor2 = (n) => (Math.floor(n * 100) / 100).toFixed(2); // never rounded up
const P = json("contrast-pairs.json");
const rows = [];
for (const [kind, min] of [["text", 4.5], ["shape", 3]])
  for (const [fg, grounds] of Object.entries(P[kind])) for (const bg of grounds) {
    if (!(fg in themes.light) || !(bg in themes.light)) { problems.push(`contrast pair names an unknown role: ${fg} on ${bg}`); continue; }
    const [l, d] = ["light", "dark"].map((t) => ratio(themes[t][fg], themes[t][bg]));
    for (const [t, v] of [["light", l], ["dark", d]]) if (v < min) problems.push(`${kind} ${fg} on ${bg} is ${floor2(v)} in ${t}, below ${min}`);
    rows.push(`| ${kind} | \`${fg}\` on \`${bg}\` | ${min} | ${floor2(l)} | ${floor2(d)} |`);
  }
const table = ["| Kind | Pair | Minimum | Light | Dark |", "|---|---|---|---|---|", ...rows].join("\n");

// 4. An approved colour may move only if the owner asked for it and tokens.json lists it.
const approved = read("../studies/ledger-tokens.css");
const block = (from) => approved.slice(from, approved.indexOf("}", from));
const lightSrc = block(approved.indexOf(":root {")), darkSrc = block(approved.indexOf('html[data-theme="dark"]'));
for (const [t, src] of [["light", lightSrc], ["dark", darkSrc]])
  for (const m of src.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6});/g))
    if (m[1] in themes[t]) {
      const same = themes[t][m[1]].toUpperCase() === m[2].toUpperCase(), listed = T.moved[t].includes(m[1]);
      if (!same && !listed) problems.push(`--${m[1]} in ${t} is ${themes[t][m[1]]}, but the approved value is ${m[2]}`);
      if (same && listed) problems.push(`--${m[1]} in ${t} is listed as moved, but still has the approved value`);
    }

// 5. components.css may use only declared tokens, and no loose colours or sizes.
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const comp = strip(read("components.css"));
const declared = new Set([...css.matchAll(/^\s*--([\w-]+):/gm)].map((m) => m[1]));
for (const m of css.matchAll(/--([\w-]+):\s*var\(--([\w-]+)\)/g)) if (m[1] === m[2]) problems.push(`--${m[1]} refers to itself`);
const usedVars = new Set([...(comp + css).matchAll(/var\(--([\w-]+)/g)].map((m) => m[1]));
for (const v of usedVars) if (!declared.has(v)) problems.push(`undeclared token: --${v}`);
for (const v of declared) if (!usedVars.has(v)) problems.push(`token is never used: --${v}`);
for (const m of comp.matchAll(/#[0-9A-Fa-f]{3,8}\b|\brgba?\(|\bhsla?\(/g)) problems.push(`loose colour in components.css: ${m[0]}`);
for (const line of comp.replace(/@media[^{]*/g, "").split("\n")) if (/[^\w-](?!0px|1px)\d*\.?\d+px/.test(line)) problems.push(`loose size in components.css: ${line.trim()}`);
for (const m of comp.matchAll(/(font-size|box-shadow|transition|animation|border-radius)\s*:([^;]*)/g)) if (!(m[1] === "border-radius" && /^(0|50%|inherit|var\(--radius-(small|control|card)\))$/.test(m[2].trim()))) problems.push(`not allowed in components.css: ${m[0].trim()}`);
for (const m of comp.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/var\(--rule-soft\)/.test(m[2]) && /button|input|select|copy-row|\.searchbar(?! )|\.chip|\.tag|\.check|\.marker|\.message/.test(m[1])) problems.push(`rule-soft only decorates, but is used on: ${m[1].trim()}`);
const widths = new Set([...comp.matchAll(/@media \(max-width: (\d+px)\)/g)].map((m) => m[1]));
for (const w of widths) if (![T.breakpoints.wide.$value, T.breakpoints.narrow.$value].includes(w)) problems.push(`unknown breakpoint: ${w}`);

// 6. Contracts: tokens and classes exist, and every approved stage 07 state has an owner.
const C = json("components.json");
const X = json("../../product/experience.json");
const copy = new Set([...X.copy, ...json("proposed-copy.json").copy].map((c) => c.id));
const stateIds = X.interactions.filter((i) => i.id !== "I-09").flatMap((i) => i.states.map((s) => s.id));
const owned = new Set([...C.components.flatMap((c) => c.stage07States ?? []), ...Object.keys(C.statesWithoutAComponent)]);
for (const c of C.components) {
  for (const t of c.tokens) if (!declared.has(t)) problems.push(`${c.id} names an undeclared token: ${t}`);
  for (const k of c.classes) if (!new RegExp(`\\.${k}(?![\\w-])`).test(comp)) problems.push(`${c.id} names a class with no style: .${k}`);
  for (const k of c.copy ?? []) if (!copy.has(k)) problems.push(`${c.id} names unknown copy: ${k}`);
  for (const f of ["purpose", "parts", "states", "accessibility", "smallScreens", "never"]) if (!c[f]) problems.push(`${c.id} has no ${f}`);
}
for (const s of stateIds) if (!owned.has(s)) problems.push(`stage 07 state has no component: ${s}`);
for (const s of owned) if (!stateIds.includes(s)) problems.push(`component names an unknown state: ${s}`);
const contracted = new Set(C.components.flatMap((c) => c.classes));
for (const m of comp.matchAll(/\.([a-z][\w-]*)/g)) if (!contracted.has(m[1])) problems.push(`style has no contract: .${m[1]}`);

// 7. Write, or compare.
const tables = {
  roles: ["| Role | Light | Dark | Use |", "|---|---|---|---|", ...entries(T.role).map(([n, r]) => `| \`${n}\` | ${themes.light[n]} | ${themes.dark[n]} | ${r.use} |`)].join("\n"),
  type: ["| Style | Wide | Small screens | Font | Use |", "|---|---|---|---|---|", ...entries(T.type).map(([n, t]) => `| \`${n}\` | ${t.size} px | ${t.small} px | ${t.family}, ${t.weight} | ${t.use} |`)].join("\n"),
  components: ["| Part | Name | What it is for | What it must never do |", "|---|---|---|---|", ...C.components.map((c) => `| ${c.id} | ${c.name} | ${c.purpose} | ${c.never} |`)].join("\n"),
  contrast: table,
};
let newGuide = read("DESIGN-SYSTEM.md");
for (const [name, body] of Object.entries(tables)) {
  const [a, b] = [`<!-- ${name}:start -->`, `<!-- ${name}:end -->`];
  if (!newGuide.includes(a) || !newGuide.includes(b)) { problems.push(`DESIGN-SYSTEM.md has lost its ${name} markers`); continue; }
  newGuide = newGuide.slice(0, newGuide.indexOf(a) + a.length) + "\n" + body + "\n" + newGuide.slice(newGuide.indexOf(b));
}
for (const [file, now] of [["tokens.css", css], ["DESIGN-SYSTEM.md", newGuide]]) {
  let old = ""; try { old = read(file); } catch {}
  if (checkOnly) { if (old !== now) problems.push(`${file} is out of date: run node build.mjs`); }
  else if (old !== now) writeFileSync(at(file), now);
}
console.log(`${entries(T.role).length} colour roles, ${entries(T.type).length} type styles, ${rows.length} contrast pairs in 2 themes, ${C.components.length} components, ${stateIds.length} stage 07 states`);
[...new Set(problems)].forEach((p) => console.log("PROBLEM", p));
console.log(`${new Set(problems).size} problems`);
process.exitCode = problems.length ? 1 : 0;
