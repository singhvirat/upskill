// Upskill: all courses + the Fleet DB Lab in one local app.
// Usage (in the upskill folder):  npm install   (once)   then   npm start
// Opens http://localhost:4321 in your browser. Ctrl+C to stop.
const http = require("http");
const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");
const cfg = require("./lab/config");
const { handleApi } = require("./lab/server");

const ROOT = __dirname;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml" };
// Only these folders are served; everything else (src, node_modules, your backups) stays private.
const ROUTES = {
  "/": "index.html",
  "/db-mastery/": "db-mastery/index.html",
  "/claude-code-academy/": "claude-code-academy/index.html",
  "/system-design/": "system-design/index.html",
  "/secure-dev/": "secure-dev/index.html",
  "/git-azure-devops/": "git-azure-devops/index.html",
  "/angular-depth/": "angular-depth/index.html",
  "/node-backend/": "node-backend/index.html",
  "/mobile-advanced/": "mobile-advanced/index.html",
  "/tech-lead/": "tech-lead/index.html",
  "/ai-product/": "ai-product/index.html",
  "/maritime-primer/": "maritime-primer/index.html",
  "/fundamentals/": "fundamentals/index.html",
  "/cloud-azure/": "cloud-azure/index.html",
  "/report/": "report/index.html",
  "/lab/": "lab/public/index.html",
  "/search-index.js": "search-index.js",
  "/vendor/alasql.min.js": "vendor/alasql.min.js"
};

function serveFile(res, rel) {
  const file = path.join(ROOT, rel);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found: " + rel); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(data);
  });
}

// Progress of the ai-starter project (scores only), for the AI course's practitioner certificate.
function starterStatus(res) {
  let body;
  try { delete require.cache[require.resolve("./ai-starter/scripts/certificate")]; body = require("./ai-starter/scripts/certificate").status(); }
  catch (e) { body = { parts: null, done: false, code: null }; }
  res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-cache" });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/api/starter-status") return starterStatus(res);
  if (await handleApi(req, res)) return;
  let url = decodeURIComponent(req.url.split("?")[0]);
  if (req.method !== "GET") { res.writeHead(405); return res.end(); }
  if (url === "/index.html") url = "/";
  // /db-mastery  →  /db-mastery/  (so relative links like ../vendor work)
  if (ROUTES[url + "/"]) { res.writeHead(301, { Location: url + "/" }); return res.end(); }
  if (url.endsWith("/index.html") && ROUTES[url.slice(0, -10)]) url = url.slice(0, -10);
  if (ROUTES[url]) return serveFile(res, ROUTES[url]);
  res.writeHead(404, { "Content-Type": "text/plain" }); res.end("Not found");
});

server.on("error", (e) => {
  if (e.code === "EADDRINUSE") console.error("Port " + cfg.port + " is already in use. Is the app already running? Or start on another port: LAB_PORT=4322 npm start");
  else console.error(e);
  process.exit(1);
});
server.listen(cfg.port, "127.0.0.1", () => {
  const url = "http://localhost:" + cfg.port;
  console.log("\n  Upskill is running:  " + url + "\n  Courses work right away. The DB Lab also needs PostgreSQL/MongoDB (see the home page).\n  Press Ctrl+C to stop.\n");
  if (!process.env.NO_OPEN) {
    const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "start \"\"" : "xdg-open";
    exec(cmd + " " + url, () => {});
  }
});
