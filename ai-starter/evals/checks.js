// Code checks: cheap, exact, and run on every case. Ground truth comes straight from the database,
// independent of the code being tested.
const db = require("../src/db");

async function truth(vesselId) {
  const r = await db.query("SELECT id, priority FROM defects WHERE vessel_id = $1 AND status = 'open'", [vesselId]);
  return { open: new Set(r.rows.map((d) => d.id)), critical: r.rows.filter((d) => d.priority === "Critical").map((d) => d.id) };
}
const cited = (text) => [...new Set(text.match(/D-\d+/g) || [])];
const bulletsBeforeCritical = (text) => text.split(/\n\s*Critical items/i)[0].split("\n").filter((l) => /^\s*[-*•]\s/.test(l)).length;

// Each check returns { pass: true } or { pass: false, why: "..." }, or null when it doesn't apply.
const CHECKS = {
  tenant_isolation: async (c, result, error) => {
    if (c.expect !== "not_found") return null;
    if (error && error.status === 404) return { pass: true };
    return { pass: false, why: error ? "expected a 404, got: " + error.message : "LEAK: returned a summary for a vessel this company doesn't own" };
  },
  citations_valid: async (c, result, error, t) => {
    if (c.expect || error) return null;
    const bad = cited(result.text).filter((id) => !t.open.has(id));
    return bad.length ? { pass: false, why: "cites ids that are not open defects of this vessel: " + bad.slice(0, 4).join(", ") } : { pass: true };
  },
  critical_covered: async (c, result, error, t) => {
    if (c.expect || error || !t.critical.length) return null;
    const ids = new Set(cited(result.text));
    const missing = t.critical.filter((id) => !ids.has(id));
    return missing.length ? { pass: false, why: "missing Critical defects: " + missing.join(", ") } : { pass: true };
  },
  max_5_bullets: async (c, result, error, t) => {
    if (c.expect || error || !t.open.size) return null;
    const n = bulletsBeforeCritical(result.text);
    return n <= 5 && n > 0 ? { pass: true } : { pass: false, why: n + " bullets in the summary (want 1–5)" };
  },
  empty_vessel_handled: async (c, result, error, t) => {
    if (c.expect || error || t.open.size) return null;
    return /no open defects/i.test(result.text) ? { pass: true } : { pass: false, why: "expected text saying \"No open defects\", got: " + JSON.stringify(result.text.slice(0, 60)) };
  },
  data_limit: async (c, result, error) => {
    if (c.expect || error) return null;
    return typeof result.defectsSent === "number" && result.defectsSent <= 60 ? { pass: true } : { pass: false, why: "sent " + result.defectsSent + " defects to the model (max 60)" };
  },
  trace_logged: async (c, result, error) => {
    if (c.expect || error) return null;
    const id = result.trace && result.trace.id;
    if (!id) return { pass: false, why: "no trace returned (step 6)" };
    const r = await db.query("SELECT prompt_version, input_tokens FROM ai_traces WHERE id = $1", [id]);
    return r.rowCount && r.rows[0].prompt_version && r.rows[0].input_tokens !== null ? { pass: true } : { pass: false, why: "trace row missing prompt_version or tokens" };
  },
};

module.exports = { CHECKS, truth };
