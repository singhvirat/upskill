// SOLUTION for step 7.
const db = require("../src/db");

async function save({ companyId, traceId, rating, comment }) {
  if (!["up", "down"].includes(rating)) { const e = new Error("rating must be 'up' or 'down'"); e.status = 400; throw e; }
  const t = await db.query("SELECT id FROM ai_traces WHERE id = $1 AND company_id = $2", [traceId, companyId]);
  if (!t.rowCount) { const e = new Error("Trace not found"); e.status = 404; throw e; }
  const r = await db.query("INSERT INTO ai_feedback (trace_id, rating, comment) VALUES ($1,$2,$3) RETURNING id",
    [traceId, rating, String(comment || "").slice(0, 1000)]);
  return { id: Number(r.rows[0].id) };
}
module.exports = { save };
