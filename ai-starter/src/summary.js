// The AI feature: a short summary of a vessel's open defects for a superintendent.
// ─────────────────────────────────────────────────────────────────────────────
// STEP 3 (prompt), STEP 4 (validate output), STEP 5 (critical items + empty vessel)
// and STEP 6 (trace and cost) are in this file.
//
// Contract (the evals rely on it):
//   summarise({ companyId, vesselId }) -> { text, cited: [ids], defectsSent, trace }
//   throws an error with .status = 404 when the vessel doesn't exist for this company
// ─────────────────────────────────────────────────────────────────────────────
const fs = require("fs");
const path = require("path");
const repo = require("./repo");
const model = require("./model");

const PROMPT_VERSION = "v1";   // STEP 3: create prompts/defect-summary.v2.txt and switch to it

function notFound() { const e = new Error("Vessel not found"); e.status = 404; return e; }
function readPrompt(version) { return fs.readFileSync(path.join(__dirname, "prompts", "defect-summary." + version + ".txt"), "utf8"); }
function fill(template, values) { return template.replace(/\{\{(\w+)\}\}/g, (_, k) => values[k] ?? ""); }
function formatDefect(d) { return "[" + d.id + "] " + d.system + " | " + d.priority + " | " + d.title + ": " + d.description; }
function citedIds(text) { return [...new Set((text.match(/D-\d+/g) || []))]; }

async function summarise({ companyId, vesselId }) {
  const vessel = await repo.getVessel(companyId, vesselId);
  if (!vessel) throw notFound();
  const defects = await repo.openDefects(companyId, vesselId);

  // STEP 5a: if there are no open defects, don't call the model at all.
  //          Return text containing "No open defects" (and still log a trace in step 6).

  const prompt = fill(readPrompt(PROMPT_VERSION), { vessel: vessel.name, defects: defects.map(formatDefect).join("\n") });
  const out = await model.complete({ system: "You are a helpful assistant.", prompt });

  // STEP 4: validate the output. Remove citations of ids that were NOT in the data you sent,
  //         and keep at most 5 bullets. Record what you fixed (for the trace).
  // STEP 5b: append a "Critical items (always listed):" section built by CODE from the database,
  //          so a Critical defect can never be missing, whatever the model does.
  // STEP 6: insert a row into ai_traces (prompt version, model, tokens, latency, cost, cited ids,
  //         validation result) and return it as `trace`.

  return { text: out.text, cited: citedIds(out.text), defectsSent: defects.length, trace: null };
}

module.exports = { summarise, PROMPT_VERSION };
