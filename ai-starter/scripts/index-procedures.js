// Builds the procedure search index: chunk every document (with YOUR chunker), embed, store.
// Run after changing src/chunker.js:  npm run index     (the RAG evals also run it automatically)
const db = require("../src/db");
const { embed } = require("../src/embed");

async function indexProcedures(chunker) {
  const r = await db.query("SELECT * FROM procedure_sections ORDER BY company_id, doc_id, section_no");
  const docs = new Map();
  for (const s of r.rows) {
    const key = s.company_id + "|" + s.doc_id;
    if (!docs.has(key)) docs.set(key, { companyId: s.company_id, docId: s.doc_id, title: s.title, sections: [] });
    docs.get(key).sections.push({ no: s.section_no, heading: s.heading, body: s.body });
  }
  await db.query("DELETE FROM procedure_chunks");
  let n = 0;
  for (const doc of docs.values()) {
    const chunks = chunker.chunk(doc);
    const vectors = await embed(chunks.map((c) => c.text), "document");
    for (let i = 0; i < chunks.length; i++) {
      await db.query("INSERT INTO procedure_chunks (id, company_id, doc_id, heading, text, embedding) VALUES ($1,$2,$3,$4,$5,$6)",
        [chunks[i].id, doc.companyId, doc.docId, chunks[i].heading, chunks[i].text, vectors[i]]);
      n++;
    }
  }
  return { documents: docs.size, chunks: n };
}
module.exports = { indexProcedures };

if (require.main === module) {
  const impl = require("../src/impl");
  indexProcedures(impl.chunker).then((r) => { console.log("Indexed " + r.documents + " documents into " + r.chunks + " chunks (" + impl.which + "/chunker.js)"); return db.pool.end(); })
    .catch((e) => { console.error(e.message); process.exit(1); });
}
