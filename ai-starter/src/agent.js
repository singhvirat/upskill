// PART 3 · "What needs attention on this vessel?": an assistant that uses tools in a loop.
// Steps 1–2 are in src/tools.js. Steps 3–4 are here. Run: npm run eval:agent
//
// Contract (the evals rely on it):
//   run({ companyId, vesselId, question }) -> { answer, steps: [{ tool, input, output }], runId }
const model = require("./model");
const tools = require("./tools");

const SYSTEM = "You help ship superintendents. Use the tools to answer questions about a vessel.";
const textOf = (res) => res.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");

async function run({ companyId, vesselId, question }) {
  const messages = [{ role: "user", content: "Vessel: " + vesselId + "\nQuestion: " + question }];
  const steps = [];
  // ⚠️ STEP 3: there is no step limit. If the model keeps asking for tools, this loops forever
  //    (and spends money forever). Stop after a few steps with a helpful message.
  // ⚠️ STEP 4: nothing is logged. Write every tool call to agent_audit (run id, company, step, tool,
  //    input, ok) and return the runId, so you can always answer "what did the assistant do?".
  while (true) {
    const res = await model.chat({ system: SYSTEM, messages, tools: tools.definitions });
    if (res.stopReason !== "tool_use") return { answer: textOf(res), steps, runId: null };
    messages.push({ role: "assistant", content: res.content });
    const results = [];
    for (const call of res.content.filter((b) => b.type === "tool_use")) {
      const output = await tools.execute(companyId, call.name, call.input);
      steps.push({ tool: call.name, input: call.input, output });
      results.push({ type: "tool_result", tool_use_id: call.id, content: JSON.stringify(output) });
    }
    messages.push({ role: "user", content: results });
  }
}
module.exports = { run };
