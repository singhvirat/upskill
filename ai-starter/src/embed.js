// Embeddings: turn text into vectors so similar meanings end up close together.
// With VOYAGE_API_KEY set it calls Voyage AI (the embeddings provider Anthropic points to; Anthropic has no
// embedding model of its own). Otherwise it uses a MOCK embedding that runs offline:
//   - a bag of words hashed into 256 numbers, with a small synonym table so "gyro compass" ≈ "heading"
//   - like many real embeddings, it is weak at exact codes: it ignores tokens with digits (e.g. SMS-F-12)
// The mock is good enough to show the ideas; real embeddings understand meaning far better.
const DIM = 256;
const SYN = { compass: "heading", gyro: "heading", off: "error", deviation: "error", degree: "error", wrong: "error",
  tank: "space", ballast: "space", enclosed: "space", hold: "space", void: "space", oxygen: "atmosphere", gas: "atmosphere", air: "atmosphere",
  generator: "power", emergency: "power", tested: "test", testing: "test", often: "interval", weekly: "interval", monthly: "interval", week: "interval", month: "interval", fortnight: "interval", enter: "entry", entering: "entry", interval: "interval", frequency: "interval", every: "interval",
  plastic: "plastic", plastics: "plastic", throw: "discharge", overboard: "discharge", dump: "discharge", sea: "discharge",
  sleep: "rest", rest: "rest", minimum: "minimum", least: "minimum", bunker: "bunkering", fuel: "bunkering" };
const STOP = new Set(["the", "and", "for", "are", "with", "what", "which", "how", "must", "can", "our", "this", "that", "from", "into", "does", "when", "who", "all", "any", "before", "after"]);

function tokens(text) {
  return (String(text).toLowerCase().match(/[a-z0-9][a-z0-9-]*/g) || [])
    .filter((t) => !/\d/.test(t) && t.length >= 3 && !STOP.has(t))
    .map((t) => t.replace(/(ings|ing|ed|es)$/, "").replace(/s$/, ""))
    .map((t) => SYN[t] || t);
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mockEmbed(text) {
  const v = new Array(DIM).fill(0);
  for (const t of tokens(text)) v[hash(t) % DIM] += 1;
  const n = Math.sqrt(v.reduce((a, x) => a + x * x, 0)) || 1;
  return v.map((x) => x / n);
}

async function embed(texts, inputType = "document") {
  if (!process.env.VOYAGE_API_KEY) return texts.map(mockEmbed);
  const res = await fetch("https://api.voyageai.com/v1/embeddings", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.VOYAGE_API_KEY },
    body: JSON.stringify({ input: texts, model: process.env.VOYAGE_MODEL || "voyage-3.5", input_type: inputType }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error("Voyage embeddings failed: HTTP " + res.status);
  return (await res.json()).data.map((d) => d.embedding);
}

function cosine(a, b) { let s = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; } return s / (Math.sqrt(na * nb) || 1); }

module.exports = { embed, cosine, tokens };
