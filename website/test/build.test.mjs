// Builds the site from changed copies of the listings. A broken file must stop the build with a clear reason,
// and an unusual listing must be shown honestly. Run with `npm test`. It needs no browser. check.cjs tests the finished site.
import { strict as assert } from "node:assert";
import { execFile } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

const repo = fileURLToPath(new URL("../../", import.meta.url)), json = (file) => JSON.parse(readFileSync(join(repo, file), "utf8"));
const words = Object.fromEntries(["project/product/experience.json", "project/design/system/copy.json", "project/product/added-words.json"].flatMap((file) => json(file).copy.map((c) => [c.id, c.text])));
const say = (id, values = {}) => words[id].replace(/\{(\w+)\}/g, (_, name) => values[name]);
const plain = (html) => html.replace(/<(style|script)[\s\S]*?<\/\1>/g, " ").replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ");

async function build(change, use) {
  const dir = mkdtempSync(join(tmpdir(), "posivio-site-"));
  try {
    for (const part of ["data", "server/src", "project/product", "project/design/system", "website"]) cpSync(join(repo, part), join(dir, part), { recursive: true, verbatimSymlinks: true, filter: (f) => !/website\/(out|\.next)$/.test(f) });
    const file = join(dir, "data/opportunities.json"), data = JSON.parse(readFileSync(file, "utf8")), text = change(data, dir);
    writeFileSync(file, typeof text === "string" ? text : JSON.stringify(data));
    const result = await new Promise((done) => execFile("npm", ["run", "build"], { cwd: join(dir, "website"), maxBuffer: 1e8 }, (error, out, err) => done({ failed: !!error, log: out + err })));
    return use({ ...result, read: (page) => readFileSync(join(dir, "website/out", page, "index.html"), "utf8"), has: (page) => existsSync(join(dir, "website/out", page)) });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

describe("the build", { concurrency: 3 }, () => {
  for (const [what, change, reason] of [
    ["cannot be read", () => '{"opportunities": [', /opportunities\.json cannot be read/],
    ["has no listings", (d) => { d.opportunities = []; }, /has no listings/],
    ["has no date", (d) => { d.updated_at = "soon"; }, /has no date in updated_at/],
    ["has a listing with no title", (d) => { d.opportunities[3].title = " "; }, /with no title/],
    ["has an unsafe link", (d) => { d.opportunities[3].application_link = "javascript:alert(1)"; }, /a link that is not a web address/],
    ["has an id that is not safe in an address", (d) => { d.opportunities[3].id = "../up"; }, /an id that cannot be used/],
    ["has the same id twice", (d) => { d.opportunities[3].id = d.opportunities[4].id; }, /two listings with the id/],
    ["has a type nobody has named", (d) => { d.opportunities[3].type = "prize"; }, /a type the site does not know/],
    ["comes with no countable tools", (d, dir) => { writeFileSync(join(dir, "server/src/read-tools.ts"), ""); }, /toolCount could not be counted/],
  ]) test(`stops with a clear reason when the data ${what}`, () => build(change, (r) => { assert.ok(r.failed, "the build passed"); assert.match(r.log, reason); }));

  test("shows unusual listings honestly", () => {
    const later = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10), today = new Date().toISOString().slice(0, 10);
    const review = { reviewer: "A", date: today, source: "https://example.org/", fields: ["funding_amount", "deadline", "eligibility"] };
    const extra = {
      checked: { review }, "odd-check": { review: { ...review, source: "x" } }, rolling: { deadline: null, rolling: true }, damaged: { deadline: "soon", funding_amount: { a: 1 } },
      "closed-early": { status: "closed" }, unclear: { scope: "unknown", organization: "" }, region: { scope: "unknown", region: "Two regions" }, total: { funding_amount: "~$9,000 in total (estimated)" },
      codes: { title: 'Odd &ndash; <img src=x onerror="hit()"> &amp; co', description: `Kept. [Read More] The post ${"A long title ".repeat(20)}first appeared on Example Feed.` }, private: { added_by: "local-mcp-user" },
    };
    return build((d) => {
      const blank = { ...d.opportunities[0], tips: [], theme: [], eligibility: [], tags: [], description: "Example.", country: null, region: null, scope: "global", status: "active", added_by: null, deadline: later, funding_amount: "£5", rolling: false };
      delete blank.review; delete blank.official_check;
      d.opportunities.push(...Object.entries(extra).map(([id, more]) => ({ ...blank, id: `x-${id}`, title: `Example ${id}`, ...more })));
    }, (r) => {
      assert.ok(!r.failed, r.log.slice(-900));
      const record = (id) => plain(r.read(`opportunity/x-${id}`)), browse = r.read("browse"), row = (id) => plain(browse.split("<tr ").find((x) => x.includes(`href="/opportunity/x-${id}/"`)).replace(/^[^>]*>/, ""));
      const day = new Date(today).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).replace("Sept", "Sep");
      for (const [id, inRow, inRecord = inRow] of [
        ["checked", [say("K-158", { checkedDate: day })], [say("K-19", { checkedDate: day }).split(". ")[0]]], ["odd-check", [words["K-16"]]], ["rolling", [words["K-154"], words["K-155"]], [words["K-154"], words["K-180"]]], ["damaged", [words["K-156"]]],
        ["closed-early", [words["K-175"]], [words["K-173"], words["K-175"]]], ["unclear", [words["N-01"], words["K-157"]]], ["region", ["Two regions"]], ["total", [words["N-02"]]], ["codes", ['Odd – <img src=x onerror="hit()"> & co', "Kept."]],
      ]) { for (const want of inRow) assert.ok(row(id).includes(want), `the ${id} row lacks "${want}": ${row(id)}`); for (const want of inRecord) assert.ok(record(id).includes(want), `the ${id} page lacks "${want}"`); }
      assert.ok(!row("total").includes(words["K-146"]) && row("closed-early").includes(words["K-146"]), "only an estimated total has its own caption");
      assert.ok(!row("region").includes(words["N-01"]), "a listing that names its region has a clear scope");
      for (const text of [row("codes"), record("codes")]) assert.ok(!/Read More|Example Feed/.test(text), "a collection source is named");
      const total = json("data/opportunities.json").opportunities.length + Object.keys(extra).length - 1; // every new listing but the private one
      assert.ok(plain(r.read("")).includes(`It already knows ${total} opportunities.`), "the homepage must count the listings");
      assert.ok(!browse.includes("<img src=x"), "a title was read as code");
      assert.ok(!browse.includes("Example private") && !r.has("opportunity/x-private"), "a private listing was published");
    });
  });
});

test("the site and the connector agree on what a person has checked", async () => {
  process.chdir(join(repo, "website"));
  const { checkOf } = await import("../lib/register.js"), { hasReviewerEvidence } = await import("../../server/src/review.ts");
  const good = { reviewer: "A", date: "2026-12-20", source: "https://example.org/", fields: ["funding_amount", "deadline", "eligibility"] };
  assert.equal(checkOf({ review: good }).by, "person");
  for (const review of [{}, good, { ...good, reviewer: " " }, { ...good, reviewer: 7 }, { ...good, date: "2026-02-31" }, { ...good, date: "20 Dec" }, { ...good, source: "x" }, { ...good, source: "ftp://a.b" }, { ...good, source: "https://u:p@a.b" }, { ...good, source: undefined }, { ...good, fields: ["deadline"] }, { ...good, fields: "deadline" }])
    assert.equal(checkOf({ review }).by === "person", hasReviewerEvidence(review), JSON.stringify(review));
});
