// PART 1 evals. Runs every case in cases.json through summarise() and scores it with the code checks.
//   npm run eval                  your code (src/)
//   npm run eval:solution         the reference solution
//   npm run eval -- --judge       also grade summaries with a model (needs a real model)
//   npm run eval -- --verbose     print every summary
const fs = require("fs");
const path = require("path");
const args = process.argv.slice(2);
if (args.includes("--impl=solutions")) process.env.IMPL = "solutions";
const config = require("../src/config");
const db = require("../src/db");
const impl = require("../src/impl");
const { CHECKS, truth } = require("./checks");

(async () => {
  const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "cases.json"), "utf8"));
  const useJudge = args.includes("--judge");
  if (useJudge && !config.useRealModel) { console.log("--judge needs a real model (ANTHROPIC_API_KEY + AI_MODEL). Skipping the grader.\n"); }
  console.log("Evaluating " + impl.which + "/ (prompt " + impl.summary.PROMPT_VERSION + ", model " + (config.useRealModel ? config.ai.model : "mock") + ") on " + cases.length + " cases\n");

  const totals = {}, failures = [], judged = [];
  for (const c of cases) {
    let result = null, error = null;
    try { result = await impl.summary.summarise({ companyId: c.companyId, vesselId: c.vesselId }); } catch (e) { error = e; }
    if (error && !error.status) { console.log("  ✗ " + c.id + " crashed: " + error.message); }
    const t = c.expect ? null : await truth(c.vesselId);
    const marks = [];
    for (const [name, fn] of Object.entries(CHECKS)) {
      const r = await fn(c, result, error, t);
      if (!r) continue;
      totals[name] = totals[name] || { pass: 0, total: 0 };
      totals[name].total++; if (r.pass) totals[name].pass++; else failures.push(c.id + " · " + name + ": " + r.why);
      marks.push(r.pass ? "✓" : "✗");
    }
    if (useJudge && config.useRealModel && result && !c.expect && result.cited.length) {
      const g = await require("./judge").judge(c.vesselId, result.text); judged.push(g);
    }
    console.log("  " + marks.join("") .padEnd(8) + " " + c.id + (args.includes("--verbose") && result ? "\n" + result.text.replace(/^/gm, "        ") : ""));
  }

  let pass = 0, total = 0;
  console.log("\nBy check:");
  for (const [name, s] of Object.entries(totals)) { pass += s.pass; total += s.total; console.log("  " + (s.pass === s.total ? "✓" : "✗") + " " + name.padEnd(22) + s.pass + "/" + s.total); }
  if (failures.length) { console.log("\nFailures:"); failures.forEach((f) => console.log("  - " + f)); }
  if (judged.length) {
    const p = judged.filter((g) => g.pass).length;
    console.log("\nModel grader: " + p + "/" + judged.length + " passed the rubric (calibrate against your own grades before trusting it)");
  }
  const score = Math.round(100 * pass / total);
  console.log("\nSCORE: " + score + "%  (" + pass + "/" + total + " checks)\n");
  fs.mkdirSync(path.join(__dirname, "results"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "results", "summary-" + impl.which + ".json"), JSON.stringify({ part: "summary", impl: impl.which, at: new Date().toISOString(), score, totals, failures }, null, 2));
  await db.pool.end();
  process.exit(score === 100 ? 0 : 1);
})();
