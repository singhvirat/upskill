// A tiny web server for the starter project. http://localhost:4330
// Login is FAKE on purpose: the UI sends the company in the x-company-id header so you can
// switch tenants and test isolation. Never do this in a real app; use your real auth.
const http = require("http");
const fs = require("fs");
const path = require("path");
const config = require("./config");
const db = require("./db");
const impl = require("./impl");

const json = (res, status, body) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
const readBody = (req) => new Promise((resolve, reject) => {
  let data = ""; req.on("data", (c) => { data += c; if (data.length > 1e5) req.destroy(); });
  req.on("end", () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(Object.assign(new Error("Invalid JSON"), { status: 400 })); } });
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const companyId = String(req.headers["x-company-id"] || "");
  try {
    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(path.join(__dirname, "..", "public", "index.html")));
    }
    if (req.method === "GET" && url.pathname === "/api/meta")
      return json(res, 200, { model: config.useRealModel ? config.ai.model : "mock", impl: impl.which, promptVersion: impl.summary.PROMPT_VERSION });
    if (req.method === "GET" && url.pathname === "/api/companies")
      return json(res, 200, (await db.query("SELECT id, name FROM companies ORDER BY id")).rows);
    if (!companyId) return json(res, 401, { error: "Pick a company first" });

    if (req.method === "GET" && url.pathname === "/api/vessels") return json(res, 200, await impl.repo.listVessels(companyId));
    let m;
    if (req.method === "GET" && (m = url.pathname.match(/^\/api\/defects\/(D-\d+)$/))) {
      const d = await impl.repo.getDefect(companyId, m[1]);
      return d ? json(res, 200, d) : json(res, 404, { error: "Defect not found" });
    }
    if (req.method === "POST" && (m = url.pathname.match(/^\/api\/vessels\/([\w-]+)\/summary$/)))
      return json(res, 200, await impl.summary.summarise({ companyId, vesselId: m[1] }));
    if (req.method === "POST" && url.pathname === "/api/feedback") {
      const b = await readBody(req);
      return json(res, 200, await impl.feedback.save({ companyId, traceId: Number(b.traceId), rating: b.rating, comment: b.comment }));
    }
    // Part 2: questions about procedures
    if (req.method === "POST" && url.pathname === "/api/ask") {
      const b = await readBody(req);
      return json(res, 200, await impl.rag.ask({ companyId, question: String(b.question || "").slice(0, 500) }));
    }
    // Part 3: the assistant, and the human approval step for anything it drafts
    if (req.method === "POST" && url.pathname === "/api/agent") {
      const b = await readBody(req);
      return json(res, 200, await impl.agent.run({ companyId, vesselId: String(b.vesselId || ""), question: String(b.question || "").slice(0, 500) }));
    }
    if (req.method === "GET" && url.pathname === "/api/requisitions")
      return json(res, 200, (await db.query(`SELECT r.*, v.name AS vessel FROM requisitions r JOIN vessels v ON v.id = r.vessel_id
        WHERE v.company_id = $1 ORDER BY r.id DESC LIMIT 20`, [companyId])).rows);
    if (req.method === "POST" && (m = url.pathname.match(/^\/api\/requisitions\/(\d+)\/(approve|reject)$/))) {
      const r = await db.query(`UPDATE requisitions r SET status = $3 FROM vessels v
        WHERE r.id = $1 AND v.id = r.vessel_id AND v.company_id = $2 AND r.status = 'pending_approval' RETURNING r.id, r.status`,
        [Number(m[1]), companyId, m[2] === "approve" ? "approved" : "rejected"]);
      return r.rowCount ? json(res, 200, r.rows[0]) : json(res, 404, { error: "No pending requisition with that id" });
    }
    if (req.method === "GET" && url.pathname === "/api/traces")
      return json(res, 200, (await db.query("SELECT * FROM ai_traces WHERE company_id = $1 ORDER BY id DESC LIMIT 20", [companyId])).rows);
    json(res, 404, { error: "Not found" });
  } catch (e) {
    if (!e.status) console.error(e);
    json(res, e.status || 500, { error: e.status ? e.message : "Something went wrong (see the terminal)" });
  }
});

// Build the procedure index with the current chunker so "Ask the procedures" works straight away.
require("../scripts/index-procedures").indexProcedures(impl.chunker).catch((e) => console.error("Indexing procedures failed: " + e.message));

server.listen(config.port, config.host, () => {
  console.log("\n  AI starter running: http://localhost:" + config.port +
    "\n  Model: " + (config.useRealModel ? config.ai.model : "mock (set ANTHROPIC_API_KEY + AI_MODEL for a real model)") +
    "\n  Code:  " + impl.which + "/\n");
});
