// Creates the fleet tables and loads ~1.2M rows. Takes 30-90 seconds.
// Usage: createdb fleet   (once)   then   npm run seed:pg
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");
const cfg = require("./config");

(async () => {
  const client = new Client(cfg.pg);
  try {
    await client.connect();
  } catch (e) {
    console.error("Could not connect to PostgreSQL database '" + cfg.pg.database + "':", e.message);
    console.error("Is Postgres running (brew services start postgresql@16) and did you run: createdb fleet ?");
    process.exit(1);
  }
  const run = async (file, label) => {
    const t = Date.now();
    process.stdout.write(label + "… ");
    await client.query(fs.readFileSync(path.join(__dirname, "sql", file), "utf8"));
    console.log("done in " + ((Date.now() - t) / 1000).toFixed(1) + " s");
  };
  try {
    await run("schema.sql", "Creating tables");
    await run("load.sql", "Loading 500 vessels, 20k crew, 1M voyages, 200k jobs");
    const { rows } = await client.query("SELECT (SELECT count(*) FROM vessels) AS vessels, (SELECT count(*) FROM voyages) AS voyages, (SELECT count(*) FROM maintenance_jobs) AS jobs");
    console.log("Ready:", rows[0]);
  } catch (e) {
    console.error("Seeding failed:", e.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
})();
