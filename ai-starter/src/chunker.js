// PART 2 · STEP 1: chunking. Turns one procedure document into chunks for the search index.
// Input:  { companyId, docId, title, sections: [{ no, heading, body }] }
// Output: [{ id, heading, text }]   (id must be unique within the company)
//
// ⚠️ This version puts the WHOLE document into one chunk. Answers deep inside long documents get lost,
// and every question sends far too much text to the model. Make one chunk per section, and keep the
// document title and section heading in the chunk text (it helps search and citations).
function chunk(doc) {
  return [{ id: doc.docId, heading: doc.title, text: doc.title + "\n" + doc.sections.map((s) => s.heading + ". " + s.body).join("\n") }];
}
module.exports = { chunk };
