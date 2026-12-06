// SOLUTION · part 2 steps 2–4: tenant-filtered hybrid search, grounded prompt, citation check.
const db = require("../src/db");
const model = require("../src/model");
const { embed, cosine } = require("../src/embed");

const PROMPT_VERSION = "rag-v2";
const citedIds = (text) => [...new Set([...String(text).matchAll(/\[([A-Z]{2,4}-[A-Z0-9-]+(?:#\d+)?)\]/g)].map((m) => m[1]))];

async function retrieve(companyId, question, k = 3) {
  // STEP 3: the tenant filter is part of every query
  const [qv] = await embed([question], "query");
  const all = await db.query("SELECT id, company_id, doc_id, heading, text, embedding FROM procedure_chunks WHERE company_id = $1", [companyId]);
  const vector = all.rows.map((c) => ({ c, score: cosine(qv, c.embedding) })).sort((a, b) => b.score - a.score).slice(0, 8).map((x) => x.c);

  // STEP 2: keyword search (any of the words), ranked by Postgres full-text relevance
  const kw = await db.query(
    `SELECT c.id FROM procedure_chunks c,
            to_tsquery('english', replace(plainto_tsquery('english', $2)::text, ' & ', ' | ')) q
      WHERE c.company_id = $1 AND to_tsvector('english', c.text) @@ q
      ORDER BY ts_rank(to_tsvector('english', c.text), q) DESC LIMIT 8`, [companyId, question]);

  // Merge with reciprocal rank fusion: items ranked well by either search rise to the top
  // Exact codes (SMS-F-12, NAV-07) are where keyword search shines, so trust it more for those questions.
  const kwWeight = /[A-Z]{2,}-[A-Z0-9-]*\d/.test(question) ? 2 : 1;
  const score = new Map();
  vector.forEach((c, i) => score.set(c.id, (score.get(c.id) || 0) + 1 / (60 + i)));
  kw.rows.forEach((row, i) => score.set(row.id, (score.get(row.id) || 0) + kwWeight / (60 + i)));
  const byId = new Map(all.rows.map((c) => [c.id, c]));
  return [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([id, s]) => {
    const c = byId.get(id);
    return { id: c.id, companyId: c.company_id, docId: c.doc_id, heading: c.heading, text: c.text, score: s };
  });
}

const RULES = `<rules>
- Answer only from the <sources>. Quote the procedure's actual requirement (numbers, intervals, limits).
- If the answer is not in the sources, reply exactly: "I couldn't find this in the procedures."
- Cite the source id in square brackets after the answer, like [NAV-07#3]. Only cite ids from <sources>.
- Two or three sentences at most.
</rules>`;

async function ask({ companyId, question }) {
  const sources = await retrieve(companyId, question);
  const prompt = RULES + "\n<sources>\n" + sources.map((s) => '<source id="' + s.id + '">' + s.text + "</source>").join("\n") +
    "\n</sources>\n<question>" + question + "</question>";
  const out = await model.complete({ system: "You answer questions about a ship management company's procedures for its staff.", prompt, maxTokens: 300 });

  // STEP 4: never show a citation to something we didn't send
  const allowed = new Set(sources.map((s) => s.id));
  const answer = out.text.replace(/\[([A-Z]{2,4}-[A-Z0-9-]+(?:#\d+)?)\]/g, (m, id) => (allowed.has(id) ? m : "")).trim();
  return { answer, sources, cited: citedIds(answer), promptVersion: PROMPT_VERSION };
}

module.exports = { ask, retrieve, PROMPT_VERSION };
