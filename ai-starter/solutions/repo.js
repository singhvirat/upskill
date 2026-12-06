// SOLUTION for steps 1, 2 and 5 (data access). Peek only when stuck!
const db = require("../src/db");

async function listVessels(companyId) {
  const r = await db.query(
    `SELECT v.id, v.name, v.type, count(d.*) FILTER (WHERE d.status = 'open') AS open_defects,
            count(d.*) FILTER (WHERE d.status = 'open' AND d.priority = 'Critical') AS critical
       FROM vessels v LEFT JOIN defects d ON d.vessel_id = v.id
      WHERE v.company_id = $1 GROUP BY v.id ORDER BY v.name`, [companyId]);
  return r.rows;
}

async function getDefect(companyId, defectId) {
  const r = await db.query(
    `SELECT d.* FROM defects d JOIN vessels v ON v.id = d.vessel_id WHERE d.id = $1 AND v.company_id = $2`, [defectId, companyId]);
  return r.rows[0] || null;
}

// STEP 1: the company check is part of the query, so another tenant's vessel is simply "not found".
async function getVessel(companyId, vesselId) {
  const r = await db.query("SELECT * FROM vessels WHERE id = $1 AND company_id = $2", [vesselId, companyId]);
  return r.rows[0] || null;
}

// STEP 2: open only, most important first, newest first, capped.
const PRIORITY_ORDER = "CASE d.priority WHEN 'Critical' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END";
async function openDefects(companyId, vesselId, limit = 60) {
  const r = await db.query(
    `SELECT d.* FROM defects d JOIN vessels v ON v.id = d.vessel_id
      WHERE d.vessel_id = $1 AND v.company_id = $2 AND d.status = 'open'
      ORDER BY ${PRIORITY_ORDER}, d.reported_on DESC, d.id
      LIMIT $3`, [vesselId, companyId, limit]);
  return r.rows;
}

// STEP 5: every open Critical defect, no limit.
async function criticalDefects(companyId, vesselId) {
  const r = await db.query(
    `SELECT d.* FROM defects d JOIN vessels v ON v.id = d.vessel_id
      WHERE d.vessel_id = $1 AND v.company_id = $2 AND d.status = 'open' AND d.priority = 'Critical'
      ORDER BY d.reported_on DESC, d.id`, [vesselId, companyId]);
  return r.rows;
}

module.exports = { listVessels, getDefect, getVessel, openDefects, criticalDefects };
