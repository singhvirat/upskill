// Container entry point: create the tables and fake data on first start (if RUN_SETUP_ON_START=true),
// then start the web server. Locally you normally use `npm run setup` and `npm start` instead.
const { Client } = require("pg");
const { execFileSync } = require("child_process");
const path = require("path");
const config = require("../src/config");

(async () => {
  if (process.env.RUN_SETUP_ON_START === "true") {
    let seeded = false;
    try {
      const c = new Client({ host: config.db.host, database: config.db.database });
      await c.connect();
      seeded = (await c.query("SELECT to_regclass('public.companies') IS NOT NULL AS ok")).rows[0].ok;
      await c.end();
    } catch (e) { /* database may not exist yet: setup creates it */ }
    if (!seeded) {
      console.log("First start: loading fake data…");
      execFileSync(process.execPath, [path.join(__dirname, "setup.js")], { stdio: "inherit" });
    }
  }
  require("../src/server");
})().catch((e) => { console.error(e); process.exit(1); });
