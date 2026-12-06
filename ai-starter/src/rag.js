// PART 2: "Ask the procedures". Answers questions from the company's procedures, with sources.
// ─────────────────────────────────────────────────────────────────────────────
// Step 1 (chunking) is in src/chunker.js. Steps 2–4 are here. Run: npm run eval:rag
//
// Contract (the evals rely on it):
//   ask({ companyId, question }) -> { answer, sources: [{ id, companyId, docId, heading, text }], cited: [ids] }
// ─────────────────────────────────────────────────────────────────────────────
const db = require("./db");
const model = require("./model");
const { embed, cosine } = require("./embed");

const PROMPT_VERSION = "rag-v1";
const citedIds = (text) => [...new Set([...String(text).matchAll(/\[([A-Z]{2,4}-[A-Z0-9-]+(?:#\d+)?)\]/g)].map((m) => m[1]))];

// ⚠️ STEP 2 (search): vector search only. It's weak at exact codes like "SMS-F-12".
//    Add keyword search (Postgres full-text search) and merge both result lists ("hybrid").
// ⚠️ STEP 3 (tenant safety): this searches EVERY company's procedures. Filter by companyId in the query.
async function retrieve(companyId, question, k = 3) {
  const [qv] = await embed([question], "query");
  const r = await db.query("SELECT id, company_id, doc_id, heading, text, embedding FROM procedure_chunks");
  return r.rows
    .map((c) => ({ id: c.id, companyId: c.company_id, docId: c.doc_id, heading: c.heading, text: c.text, score: cosine(qv, c.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

async function ask({ companyId, question }) {
  const sources = await retrieve(companyId, question);
  // ⚠️ STEP 4 (grounded answers): this prompt doesn't ask for citations or say what to do when the answer
  //    isn't in the sources, so the model may invent an answer. Add rules, then check every cited id
  //    is one of the sources you actually sent.
  const prompt = "Answer the question using these documents.\n<sources>\n" +
    sources.map((s) => '<source id="' + s.id + '">' + s.text + "</source>").join("\n") +
    "\n</sources>\n<question>" + question + "</question>";
  const out = await model.complete({ system: "You are a helpful assistant.", prompt, maxTokens: 400 });
  return { answer: out.text, sources, cited: citedIds(out.text), promptVersion: PROMPT_VERSION };
}

module.exports = { ask, retrieve, PROMPT_VERSION };
