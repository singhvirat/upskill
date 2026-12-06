// Fleet DB Lab: a tiny local web app to run SQL and MongoDB queries with real EXPLAIN plans.
// Usually started through the all-in-one app (npm start in the upskill folder).
// It listens on 127.0.0.1 only, so nobody else on your network can reach it.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");
const { MongoClient } = require("mongodb");
const cfg = require("./config");

const pool = new Pool(Object.assign({ max: 4 }, cfg.pg));
let mongo = null;
async function mongoDb() {
  if (!mongo) { mongo = new MongoClient(cfg.mongoUrl, { serverSelectionTimeoutMS: 4000 }); await mongo.connect(); }
  return mongo.db(cfg.mongoDb);
}
const MAX_ROWS = 500;

async function runSql({ sql, explain, keep }) {
  const text = String(sql || "").trim().replace(/;\s*$/, "");
  if (!text) throw new Error("Type a query first.");
  if (explain && /;\s*\S/.test(text)) throw new Error("EXPLAIN works on one statement at a time.");
  const client = await pool.connect();
  const t0 = process.hrtime.bigint();
  // VACUUM and CREATE INDEX CONCURRENTLY can't run inside a transaction: run them on their own (always kept).
  if (/^(vacuum|create\s+(unique\s+)?index\s+concurrently)\b/i.test(text) && !/;\s*\S/.test(text)) {
    try {
      const r = await client.query(text);
      return { results: [{ command: r.command, rowCount: r.rowCount, fields: [], rows: [] }], ms: Number(process.hrtime.bigint() - t0) / 1e6, kept: true };
    } finally { client.release(); }
  }
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL statement_timeout = '60s'");
    let out;
    if (explain) {
      const r = await client.query("EXPLAIN (ANALYZE, BUFFERS) " + text);
      out = { plan: r.rows.map((x) => x["QUERY PLAN"]).join("\n") };
    } else {
      const r = await client.query(text);
      const list = Array.isArray(r) ? r : [r];
      out = { results: list.map((x) => ({ command: x.command, rowCount: x.rowCount, fields: (x.fields || []).map((f) => f.name), rows: (x.rows || []).slice(0, MAX_ROWS), truncated: (x.rows || []).length > MAX_ROWS })) };
    }
    await client.query(keep ? "COMMIT" : "ROLLBACK");
    out.ms = Number(process.hrtime.bigint() - t0) / 1e6;
    out.kept = !!keep;
    return out;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

// MongoDB: evaluates shell-style code like db.jobs.find({...}).sort({...}).limit(5)
function cursorProxy(makeCursor) {
  const steps = [];
  const p = {
    __cursor: true,
    sort: (s) => { steps.push(["sort", s]); return p; },
    limit: (n) => { steps.push(["limit", n]); return p; },
    skip: (n) => { steps.push(["skip", n]); return p; },
    project: (x) => { steps.push(["project", x]); return p; },
    explain: (v) => { steps.push(["explain", v || "executionStats"]); return p; },
    build: () => { let c = makeCursor(); let ex = null; for (const [k, v] of steps) { if (k === "explain") ex = v; else c = c[k](v); } return { c, ex, limited: steps.some((x) => x[0] === "limit") }; }
  };
  return p;
}
function dbProxy(db) {
  return new Proxy({}, {
    get(_, name) {
      if (typeof name !== "string") return undefined;
      const col = db.collection(name);
      return {
        find: (f, proj) => cursorProxy(() => col.find(f || {}, proj ? { projection: proj } : {})),
        aggregate: (pipeline) => cursorProxy(() => col.aggregate(pipeline || [])),
        findOne: (f, proj) => col.findOne(f || {}, proj ? { projection: proj } : {}),
        countDocuments: (f) => col.countDocuments(f || {}),
        insertOne: (d) => col.insertOne(d), insertMany: (d) => col.insertMany(d),
        updateOne: (f, u, o) => col.updateOne(f, u, o), updateMany: (f, u, o) => col.updateMany(f, u, o),
        deleteOne: (f) => col.deleteOne(f), deleteMany: (f) => col.deleteMany(f),
        createIndex: (k, o) => col.createIndex(k, o || {}), dropIndex: (n) => col.dropIndex(n),
        getIndexes: () => col.listIndexes().toArray(),
        stats: () => db.command({ collStats: name })
      };
    }
  });
}
async function runMongo({ code, explain }) {
  const src = String(code || "").trim().replace(/;\s*$/, "");
  if (!/^db\.[A-Za-z_]+\./.test(src)) throw new Error("Start with db.<collection>.<method>(...)");
  const db = await mongoDb();
  const t0 = process.hrtime.bigint();
  // eslint-disable-next-line no-new-func
  let v = new Function("db", "ISODate", "return (" + src + ");")(dbProxy(db), (s) => new Date(s));
  let out;
  if (v && v.__cursor) {
    if (explain) v.explain("executionStats");
    const { c, ex, limited } = v.build();
    if (ex) {
      const e = await c.explain(ex);
      const st = e.executionStats || (e.stages && e.stages[0] && e.stages[0].$cursor && e.stages[0].$cursor.executionStats) || {};
      out = { explain: e, summary: { nReturned: st.nReturned, totalKeysExamined: st.totalKeysExamined, totalDocsExamined: st.totalDocsExamined, executionTimeMillis: st.executionTimeMillis } };
    } else {
      const rows = await (limited ? c : c.limit(MAX_ROWS + 1)).toArray();
      out = { docs: rows.slice(0, MAX_ROWS), truncated: rows.length > MAX_ROWS };
    }
  } else {
    out = { value: await v };
  }
  out.ms = Number(process.hrtime.bigint() - t0) / 1e6;
  return out;
}

// API handler, shared by this standalone server and the all-in-one app (../app.js).
// Returns true if it handled the request.
async function handleApi(req, res) {
  const send = (code, body) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" }); res.end(JSON.stringify(body)); };
  const url = req.url.split("?")[0];
  try {
    if (req.method === "GET" && url === "/api/status") {
      const st = { pg: null, mongo: null };
      try { const r = await pool.query("SELECT (SELECT count(*) FROM voyages) AS voyages"); st.pg = "connected · " + Number(r.rows[0].voyages).toLocaleString() + " voyages"; } catch (e) { st.pg = "not ready: " + e.message; }
      try { const n = await (await mongoDb()).collection("voyages").estimatedDocumentCount(); st.mongo = "connected · " + n.toLocaleString() + " voyages"; } catch (e) { mongo = null; st.mongo = "not ready: " + e.message; }
      send(200, st); return true;
    }
    if (req.method === "POST" && (url === "/api/sql" || url === "/api/mongo")) {
      let body = "";
      for await (const chunk of req) { body += chunk; if (body.length > 1e6) throw new Error("Request too large"); }
      const input = JSON.parse(body || "{}");
      send(200, url === "/api/sql" ? await runSql(input) : await runMongo(input));
      return true;
    }
  } catch (e) {
    send(400, { error: e.message || String(e) });
    return true;
  }
  return false;
}
module.exports = { handleApi };

// Standalone: node lab/server.js (the all-in-one app in ../app.js is the easier way)
if (require.main === module) {
  const server = http.createServer(async (req, res) => {
    if (await handleApi(req, res)) return;
    if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(path.join(__dirname, "public", "index.html"), "utf8"));
    }
    res.writeHead(404, { "Content-Type": "application/json" }); res.end('{"error":"Not found"}');
  });
  server.listen(cfg.port, "127.0.0.1", () => console.log("Fleet DB Lab running: http://localhost:" + cfg.port + "  (Ctrl+C to stop)"));
}
