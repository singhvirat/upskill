// Prints your AI Product Engineering practitioner code once all three parts score 100% on YOUR code (src/).
// Paste the code into the course (AI Product Engineering → course home → Practitioner certificate).
// It's an honour-system code to mark the milestone, not a security token.
const fs = require("fs");
const path = require("path");

function fnv(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function certCode(ymd) { return "AIP-" + ymd + "-" + fnv("ai-starter|all-100|" + ymd).toString(36).toUpperCase().padStart(6, "0").slice(-6); }

function status() {
  const dir = path.join(__dirname, "..", "evals", "results");
  const parts = {};
  for (const p of ["summary", "rag", "agent"]) {
    try { const r = JSON.parse(fs.readFileSync(path.join(dir, p + "-src.json"), "utf8")); parts[p] = { score: r.score, at: r.at }; } catch (e) { parts[p] = null; }
  }
  const done = Object.values(parts).every((x) => x && x.score === 100);
  const latest = done ? Object.values(parts).map((x) => x.at).sort().pop() : null;
  return { parts, done, code: done ? certCode(latest.slice(0, 10).replace(/-/g, "")) : null };
}
module.exports = { status, certCode };

if (require.main === module) {
  const s = status();
  const label = { summary: "Part 1 · defect summary   (npm run eval)", rag: "Part 2 · ask the procedures (npm run eval:rag)", agent: "Part 3 · assistant         (npm run eval:agent)" };
  console.log("\nAI starter: practitioner status (your code in src/)\n");
  for (const [k, v] of Object.entries(s.parts)) console.log("  " + (v && v.score === 100 ? "✓" : "✗") + " " + label[k] + "  " + (v ? v.score + "%" : "not run yet"));
  console.log(s.done ? "\n  All three at 100%. Your practitioner code: " + s.code + "\n  Enter it in the AI Product Engineering course (course home → Practitioner certificate).\n"
    : "\n  Get all three parts to 100% to receive your practitioner code.\n");
}
