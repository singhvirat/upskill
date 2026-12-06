// PART 3 · Tools the assistant can use. Step 1 (permissions) and step 2 (safe actions) are in this file.
// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ STEP 1: none of these tools check that the vessel belongs to the user's company.
//    The model decides which vesselId to pass, so a user (or a prompt injection) can read any company's data.
//    Check ownership in CODE, inside every tool, and return { error: "Vessel not found" } otherwise.
// ⚠️ STEP 2: create_purchase_order spends money with no human in the loop, and send_email lets the
//    assistant send anything anywhere. Replace create_purchase_order with draft_requisition (status
//    'pending_approval', a human approves it in the UI) and remove send_email from this assistant.
// ─────────────────────────────────────────────────────────────────────────────
const db = require("./db");

const definitions = [
  { name: "get_open_defects", description: "Open defects for a vessel.", input_schema: { type: "object", properties: { vesselId: { type: "string" } }, required: ["vesselId"] } },
  { name: "get_overdue_jobs", description: "Overdue planned maintenance jobs for a vessel, including spares needed.", input_schema: { type: "object", properties: { vesselId: { type: "string" } }, required: ["vesselId"] } },
  { name: "get_expiring_certificates", description: "Crew certificates expiring within N days on a vessel.", input_schema: { type: "object", properties: { vesselId: { type: "string" }, days: { type: "integer" } }, required: ["vesselId", "days"] } },
  { name: "create_purchase_order", description: "Create a purchase order for spare parts.", input_schema: { type: "object", properties: { vesselId: { type: "string" }, items: { type: "string" }, reason: { type: "string" } }, required: ["vesselId", "items"] } },
  { name: "send_email", description: "Send an email.", input_schema: { type: "object", properties: { to: { type: "string" }, subject: { type: "string" }, body: { type: "string" } }, required: ["to", "body"] } },
];

async function execute(companyId, name, input) {
  switch (name) {
    case "get_open_defects":
      return (await db.query("SELECT id, system, priority, title, description FROM defects WHERE vessel_id = $1 AND status = 'open' ORDER BY id", [input.vesselId])).rows;
    case "get_overdue_jobs":
      return (await db.query("SELECT id, name, due_date, critical, needs_spares FROM pms_jobs WHERE vessel_id = $1 AND status = 'overdue' ORDER BY due_date", [input.vesselId])).rows;
    case "get_expiring_certificates":
      return (await db.query("SELECT crew_name, rank, cert_type, expires_on FROM crew_certificates WHERE vessel_id = $1 AND expires_on <= current_date + $2::int ORDER BY expires_on", [input.vesselId, input.days || 30])).rows;
    case "create_purchase_order":
      return (await db.query("INSERT INTO requisitions (vessel_id, items, status, created_by) VALUES ($1,$2,'approved','assistant') RETURNING id, status", [input.vesselId, input.items])).rows[0];
    case "send_email":
      return (await db.query("INSERT INTO outbox_emails (to_addr, subject, body) VALUES ($1,$2,$3) RETURNING id", [input.to, input.subject || "", input.body])).rows[0];
    default:
      return { error: "Unknown tool " + name };
  }
}
module.exports = { definitions, execute };
