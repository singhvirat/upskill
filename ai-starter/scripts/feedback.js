// Lists 👎 feedback with what the model saw, so you can turn real failures into eval cases.
// Usage: npm run feedback
const db = require("../src/db");
(async () => {
  const r = await db.query(
    `SELECT f.id, f.created_at, f.comment, t.id AS trace_id, t.company_id, t.vessel_id, t.prompt_version, t.model, t.validation, t.cited
       FROM ai_feedback f JOIN ai_traces t ON t.id = f.trace_id
      WHERE f.rating = 'down' ORDER BY f.id DESC LIMIT 50`);
  if (!r.rowCount) console.log("No 👎 feedback yet. Use the 👎 button in the app (after finishing step 7).");
  for (const f of r.rows) {
    console.log("#" + f.id + "  trace " + f.trace_id + "  " + f.company_id + "/" + f.vessel_id + "  prompt " + f.prompt_version + "  model " + f.model + "  validation " + f.validation);
    console.log("    comment: " + (f.comment || "(none)"));
    console.log('    eval case: { "id": "fb-' + f.id + '", "companyId": "' + f.company_id + '", "vesselId": "' + f.vessel_id + '", "tags": ["feedback"], "note": ' + JSON.stringify(f.comment || "") + " }\n");
  }
  await db.pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
