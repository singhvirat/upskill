// SOLUTION for steps 3–6. Peek only when stuck!
const fs = require("fs");
const path = require("path");
const db = require("../src/db");
const config = require("../src/config");
const repo = require("./repo");
const model = require("../src/model");

const PROMPT_VERSION = "v2";
const SYSTEM = "You are a careful assistant for ship superintendents. Follow the rules in the user message exactly.";

function notFound() { const e = new Error("Vessel not found"); e.status = 404; return e; }
function readPrompt(version) { return fs.readFileSync(path.join(__dirname, "prompts", "defect-summary." + version + ".txt"), "utf8"); }
function fill(template, values) { return template.replace(/\{\{(\w+)\}\}/g, (_, k) => values[k] ?? ""); }
function formatDefect(d) { return "[" + d.id + "] " + d.system + " | " + d.priority + " | " + d.title + ": " + d.description; }
function citedIds(text) { return [...new Set((text.match(/D-\d+/g) || []))]; }

// STEP 4: treat model output as untrusted input
function validate(text, allowedIds) {
  const fixes = [];
  let bullets = text.split("\n").map((l) => l.trim()).filter((l) => l.startsWith("- "));
  if (!bullets.length) { fixes.push("no_bullets"); bullets = []; }
  if (bullets.length > 5) { fixes.push("trimmed_to_5_bullets"); bullets = bullets.slice(0, 5); }
  bullets = bullets.map((b) => b.replace(/\[(D-\d+)\]/g, (m, id) => {
    if (allowedIds.has(id)) return m;
    fixes.push("removed_unknown_" + id);
    return "";
  }).trim());
  return { bullets, validation: fixes.length ? fixes.join(",") : "passed" };
}

async function logTrace(t) {
  const r = await db.query(
    `INSERT INTO ai_traces (feature, prompt_version, model, company_id, vessel_id, defects_sent,
       input_tokens, output_tokens, latency_ms, cost_usd, cited, validation)
     VALUES ('defect-summary', $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    [t.promptVersion, t.model, t.companyId, t.vesselId, t.defectsSent, t.inputTokens, t.outputTokens, t.latencyMs, t.costUsd, t.cited, t.validation]);
  return { id: Number(r.rows[0].id), ...t };
}

async function summarise({ companyId, vesselId }) {
  const vessel = await repo.getVessel(companyId, vesselId);
  if (!vessel) throw notFound();
  const started = Date.now();
  const [defects, critical] = await Promise.all([repo.openDefects(companyId, vesselId), repo.criticalDefects(companyId, vesselId)]);
  const base = { promptVersion: PROMPT_VERSION, companyId, vesselId, defectsSent: defects.length };

  // STEP 5a: nothing to summarise -> no model call, no cost
  if (!defects.length) {
    const trace = await logTrace({ ...base, model: null, inputTokens: 0, outputTokens: 0, latencyMs: Date.now() - started, costUsd: 0, cited: [], validation: "skipped_no_defects" });
    return { text: "No open defects on " + vessel.name + ".", cited: [], defectsSent: 0, trace };
  }

  // STEP 3: versioned prompt with rules and an example
  const prompt = fill(readPrompt(PROMPT_VERSION), { vessel: vessel.name, defects: defects.map(formatDefect).join("\n") });
  const out = await model.complete({ system: SYSTEM, prompt, maxTokens: 600 });

  // STEP 4: validate
  const { bullets, validation } = validate(out.text, new Set(defects.map((d) => d.id)));

  // STEP 5b: critical items are listed by code, from the database, verbatim
  let text = bullets.join("\n");
  if (critical.length) text += "\n\nCritical items (always listed):\n" + critical.map((d) => "- [" + d.id + "] " + d.system + ": " + d.title).join("\n");

  // STEP 6: trace with cost
  const costUsd = (out.inputTokens * config.ai.priceInPerM + out.outputTokens * config.ai.priceOutPerM) / 1e6;
  const cited = citedIds(text);
  const trace = await logTrace({ ...base, model: out.model, inputTokens: out.inputTokens, outputTokens: out.outputTokens,
    latencyMs: Date.now() - started, costUsd: out.model === "mock" ? 0 : Number(costUsd.toFixed(5)), cited, validation });
  return { text, cited, defectsSent: defects.length, trace };
}

module.exports = { summarise, PROMPT_VERSION };
