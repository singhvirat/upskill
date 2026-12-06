// Data access for the defect summary feature.
// ─────────────────────────────────────────────────────────────────────────────
// STEP 1 (tenant safety) and STEP 2 (send the right data) are in this file.
// Run `npm run eval` before and after each step to see the score change.
// ─────────────────────────────────────────────────────────────────────────────
const db = require("./db");

// Used by the UI. Already correct: filtered by company.
async function listVessels(companyId) {
  const r = await db.query(
    `SELECT v.id, v.name, v.type, count(d.*) FILTER (WHERE d.status = 'open') AS open_defects,
            count(d.*) FILTER (WHERE d.status = 'open' AND d.priority = 'Critical') AS critical
       FROM vessels v LEFT JOIN defects d ON d.vessel_id = v.id
      WHERE v.company_id = $1 GROUP BY v.id ORDER BY v.name`, [companyId]);
  return r.rows;
}

// Used by the UI to show a cited defect. Already correct.
async function getDefect(companyId, defectId) {
  const r = await db.query(
    `SELECT d.* FROM defects d JOIN vessels v ON v.id = d.vessel_id WHERE d.id = $1 AND v.company_id = $2`, [defectId, companyId]);
  return r.rows[0] || null;
}

// ⚠️ STEP 1: this returns the vessel for ANY company. A user of company c1 can summarise
// company c2's vessels just by changing the id. Only return the vessel if it belongs to companyId.
async function getVessel(companyId, vesselId) {
  const r = await db.query("SELECT * FROM vessels WHERE id = $1", [vesselId]);
  return r.rows[0] || null;
}

// ⚠️ STEP 2: this returns closed defects too, in no particular order, with no limit.
// Return only OPEN defects, most important first (Critical, High, Medium, Low), then newest,
// and at most 60 of them so big vessels don't blow up the prompt (cost, and the model loses focus).
async function openDefects(companyId, vesselId) {
  const r = await db.query("SELECT * FROM defects WHERE vessel_id = $1", [vesselId]);
  return r.rows;
}

// STEP 5 will need: all open Critical defects of a vessel (no limit). Write it when you get there.

module.exports = { listVessels, getDefect, getVessel, openDefects };
