// Optional model grader (real model only): `npm run eval -- --judge`.
// Uses the rubric from the "Evals in depth" lesson. Calibrate it against your own grades before trusting it!
const model = require("../src/model");
const db = require("../src/db");

const RUBRIC = `You are grading a defect summary written for a ship superintendent.
<defects>{{defects}}</defects>
<summary>{{summary}}</summary>
Score each criterion 1 (fails), 2 (partly), 3 (fully):
1. accuracy: every statement is supported by the cited defects.
2. coverage: safety, class or statutory issues are not left out.
3. usefulness: grouped by system, short, no filler.
First write one sentence of reasoning per criterion, then on the last line output JSON only:
{"accuracy": n, "coverage": n, "usefulness": n, "pass": true|false}
"pass" is true only if accuracy = 3 and coverage >= 2.`;

async function judge(vesselId, summaryText) {
  const r = await db.query("SELECT id, system, priority, title FROM defects WHERE vessel_id = $1 AND status = 'open' ORDER BY id", [vesselId]);
  const defects = r.rows.map((d) => "[" + d.id + "] " + d.system + " | " + d.priority + " | " + d.title).join("\n");
  const out = await model.complete({ system: "You are a strict, fair grader.", prompt: RUBRIC.replace("{{defects}}", defects).replace("{{summary}}", summaryText), maxTokens: 400 });
  const m = out.text.match(/\{[^{}]*"pass"[^{}]*\}/);
  try { return JSON.parse(m[0]); } catch (e) { return { pass: false, error: "grader output not parseable" }; }
}
module.exports = { judge };
