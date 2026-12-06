// Shared helpers for the eval runners: scoring, printing and saving results.
const fs = require("fs");
const path = require("path");

function scorer() {
  const totals = {}, failures = [];
  return {
    record(caseId, name, r) {
      if (!r) return null;
      totals[name] = totals[name] || { pass: 0, total: 0 };
      totals[name].total++;
      if (r.pass) totals[name].pass++; else failures.push(caseId + " · " + name + ": " + r.why);
      return r.pass ? "✓" : "✗";
    },
    finish(part, impl) {
      let pass = 0, total = 0;
      console.log("\nBy check:");
      for (const [name, s] of Object.entries(totals)) { pass += s.pass; total += s.total; console.log("  " + (s.pass === s.total ? "✓" : "✗") + " " + name.padEnd(30) + s.pass + "/" + s.total); }
      if (failures.length) { console.log("\nFailures:"); failures.forEach((f) => console.log("  - " + f)); }
      const score = total ? Math.round(100 * pass / total) : 0;
      console.log("\nSCORE: " + score + "%  (" + pass + "/" + total + " checks)\n");
      const dir = path.join(__dirname, "results");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, part + "-" + impl + ".json"), JSON.stringify({ part, impl, at: new Date().toISOString(), score, totals, failures }, null, 2));
      return score;
    },
  };
}
module.exports = { scorer };
