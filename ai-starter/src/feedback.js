// STEP 7: save 👍/👎 feedback for a summary, linked to its trace.
// Insert into ai_feedback (trace_id, rating 'up'|'down', comment). Make sure the trace belongs
// to the same company as the user (look it up in ai_traces) before saving.
async function save({ companyId, traceId, rating, comment }) {
  const e = new Error("Feedback isn't implemented yet (step 7 in the README)"); e.status = 501; throw e;
}
module.exports = { save };
