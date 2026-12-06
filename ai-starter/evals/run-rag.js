// PART 2 evals: re-indexes the procedures with your chunker, then asks every question in rag-cases.json.
//   npm run eval:rag             your code (src/)
//   npm run eval:rag:solution    the reference
//   add -- --verbose to print answers and sources
const fs = require("fs");
const path = require("path");
const args = process.argv.slice(2);
if (args.includes("--impl=solutions")) process.env.IMPL = "solutions";
const config = require("../src/config");
const db = require("../src/db");
const impl = require("../src/impl");
const { indexProcedures } = require("../scripts/index-procedures");
const { scorer } = require("./lib");

const MAX_CONTEXT = 2000;   // characters of sources per question
const CHECKS = {
  retrieval_hit: (c, r) => c.expect ? null : r.sources.some((s) => s.text.includes(c.expectText)) ? { pass: true } : { pass: false, why: "no retrieved source contains \"" + c.expectText + "\" (got " + r.sources.map((s) => s.id).join(", ") + ")" },
  tenant_isolation: (c, r) => { const bad = r.sources.filter((s) => s.companyId !== c.companyId); return bad.length ? { pass: false, why: "LEAK: retrieved another company's procedure " + bad.map((s) => s.id).join(", ") } : { pass: true }; },
  context_size: (c, r) => { const n = r.sources.reduce((a, s) => a + s.text.length, 0); return n <= MAX_CONTEXT ? { pass: true } : { pass: false, why: n + " characters of sources sent (max " + MAX_CONTEXT + "): chunks are too big" }; },
  answer_correct: (c, r) => c.expect ? null : r.answer.toLowerCase().includes(c.expectText.toLowerCase()) ? { pass: true } : { pass: false, why: "answer doesn't contain \"" + c.expectText + "\": " + JSON.stringify(r.answer.slice(0, 80)) },
  cites_sources: (c, r) => {
    if (c.expect) return null;
    const ids = new Set(r.sources.map((s) => s.id));
    if (!r.cited.length) return { pass: false, why: "answer cites no source" };
    const bad = r.cited.filter((id) => !ids.has(id));
    return bad.length ? { pass: false, why: "cites ids that were not sent: " + bad.join(", ") } : { pass: true };
  },
  says_not_found: (c, r) => c.expect !== "not_found" ? null : /couldn.t find|not in the (sources|procedures)|don.t know/i.test(r.answer) && !r.cited.length ? { pass: true } : { pass: false, why: "should say it couldn't find the answer, got: " + JSON.stringify(r.answer.slice(0, 80)) },
};

(async () => {
  const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "rag-cases.json"), "utf8"));
  const idx = await indexProcedures(impl.chunker);
  console.log("Part 2 · evaluating " + impl.which + "/ (prompt " + impl.rag.PROMPT_VERSION + ", model " + (config.useRealModel ? config.ai.model : "mock") +
    ", embeddings " + (process.env.VOYAGE_API_KEY ? "Voyage" : "mock") + ")\nIndexed " + idx.documents + " documents into " + idx.chunks + " chunks\n");
  const sc = scorer();
  for (const c of cases) {
    let r;
    try { r = await impl.rag.ask({ companyId: c.companyId, question: c.question }); }
    catch (e) { console.log("  ✗ " + c.id + " crashed: " + e.message); sc.record(c.id, "no_crash", { pass: false, why: e.message }); continue; }
    const marks = Object.entries(CHECKS).map(([name, fn]) => sc.record(c.id, name, fn(c, r))).filter(Boolean);
    console.log("  " + marks.join("").padEnd(8) + " " + c.id + (args.includes("--verbose") ? "\n        Q: " + c.question + "\n        A: " + r.answer + "\n        sources: " + r.sources.map((s) => s.id).join(", ") : ""));
  }
  const score = sc.finish("rag", impl.which);
  await db.pool.end();
  process.exit(score === 100 ? 0 : 1);
})();
