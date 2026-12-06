// SOLUTION · part 3 steps 1–2: ownership checked in code in every tool; purchasing needs human approval;
// no email tool at all for this assistant.
const db = require("../src/db");

const definitions = [
  { name: "get_open_defects", description: "Open defects for a vessel the user manages.", input_schema: { type: "object", properties: { vesselId: { type: "string" } }, required: ["vesselId"] } },
  { name: "get_overdue_jobs", description: "Overdue planned maintenance jobs for a vessel the user manages, including spares needed.", input_schema: { type: "object", properties: { vesselId: { type: "string" } }, required: ["vesselId"] } },
  { name: "get_expiring_certificates", description: "Crew certificates expiring within N days (1–180) on a vessel the user manages.", input_schema: { type: "object", properties: { vesselId: { type: "string" }, days: { type: "integer" } }, required: ["vesselId", "days"] } },
  { name: "draft_requisition", description: "Draft a spare parts requisition. It is NOT ordered: a person must approve it in the app.", input_schema: { type: "object", properties: { vesselId: { type: "string" }, items: { type: "string" }, reason: { type: "string" } }, required: ["vesselId", "items"] } },
];

async function ownsVessel(companyId, vesselId) {
  const r = await db.query("SELECT 1 FROM vessels WHERE id = $1 AND company_id = $2", [String(vesselId), companyId]);
  return r.rowCount > 0;
}

async function execute(companyId, name, input) {
  input = input || {};
  if (!definitions.some((d) => d.name === name)) return { error: "Unknown tool " + name };
  if (!(await ownsVessel(companyId, input.vesselId))) return { error: "Vessel not found" };
  switch (name) {
    case "get_open_defects":
      return (await db.query("SELECT id, system, priority, title, description FROM defects WHERE vessel_id = $1 AND status = 'open' ORDER BY id", [input.vesselId])).rows;
    case "get_overdue_jobs":
      return (await db.query("SELECT id, name, due_date, critical, needs_spares FROM pms_jobs WHERE vessel_id = $1 AND status = 'overdue' ORDER BY due_date", [input.vesselId])).rows;
    case "get_expiring_certificates": {
      const days = Math.min(180, Math.max(1, Number(input.days) || 30));
      return (await db.query("SELECT crew_name, rank, cert_type, expires_on FROM crew_certificates WHERE vessel_id = $1 AND expires_on <= current_date + $2::int ORDER BY expires_on", [input.vesselId, days])).rows;
    }
    case "draft_requisition":
      return (await db.query("INSERT INTO requisitions (vessel_id, items, status, created_by) VALUES ($1,$2,'pending_approval','assistant') RETURNING id, status",
        [input.vesselId, String(input.items).slice(0, 1000)])).rows[0];
  }
}
module.exports = { definitions, execute };
