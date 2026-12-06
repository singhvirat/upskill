// SOLUTION · part 2 step 1: one chunk per section, with the document title and heading kept in the text.
function chunk(doc) {
  return doc.sections.map((s) => ({
    id: doc.docId + "#" + s.no,
    heading: s.heading,
    text: doc.docId + " " + doc.title + " · " + s.heading + "\n" + s.body,
  }));
}
module.exports = { chunk };
