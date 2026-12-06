// Which implementation to run: your code in src/ (default) or the reference in solutions/.
// npm start uses src/. `IMPL=solutions npm start` or the eval:*:solution scripts use the reference.
const which = process.env.IMPL === "solutions" ? "../solutions" : ".";
const load = (name) => require(which + "/" + name);
module.exports = {
  which: which === "." ? "src" : "solutions",
  get repo() { return load("repo"); },
  get summary() { return load("summary"); },
  get feedback() { return load("feedback"); },
  get chunker() { return load("chunker"); },
  get rag() { return load("rag"); },
  get tools() { return load("tools"); },
  get agent() { return load("agent"); },
};
