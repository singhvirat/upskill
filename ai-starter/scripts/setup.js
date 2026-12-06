// Creates the fleet_ai database (if needed), the tables, and realistic fake data.
// Safe to run again: it drops and recreates the tables. Usage: npm run setup
const { Client } = require("pg");
const config = require("../src/config");
const { seedExtra } = require("./seed-extra");

const SCHEMA = `
DROP TABLE IF EXISTS agent_audit, outbox_emails, requisitions, crew_certificates, pms_jobs, procedure_chunks, procedure_sections, ai_feedback, ai_traces, defects, vessels, companies;
CREATE TABLE companies (id text PRIMARY KEY, name text NOT NULL);
CREATE TABLE vessels (
  id text PRIMARY KEY, company_id text NOT NULL REFERENCES companies(id),
  name text NOT NULL, type text NOT NULL);
CREATE TABLE defects (
  id text PRIMARY KEY, vessel_id text NOT NULL REFERENCES vessels(id),
  system text NOT NULL, priority text NOT NULL CHECK (priority IN ('Critical','High','Medium','Low')),
  status text NOT NULL CHECK (status IN ('open','closed')),
  title text NOT NULL, description text NOT NULL, reported_on date NOT NULL);
CREATE INDEX ON defects (vessel_id, status);
CREATE TABLE ai_traces (
  id bigserial PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(),
  feature text NOT NULL, prompt_version text, model text,
  company_id text, vessel_id text, defects_sent int,
  input_tokens int, output_tokens int, latency_ms int, cost_usd numeric(10,5),
  cited text[], validation text);
CREATE TABLE ai_feedback (
  id bigserial PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(),
  trace_id bigint REFERENCES ai_traces(id), rating text NOT NULL CHECK (rating IN ('up','down')), comment text);
`;

const TEMPLATES = {
  "Main engine": [["Exhaust temperature high on cylinder {n}", "Exhaust gas temperature on unit {n} is 35-45°C above average at normal load. Fuel pump and injector to be checked."],
    ["Scavenge air box drain blocked", "Drain from scavenge air box found blocked during routine check. Risk of oil accumulation and scavenge fire."],
    ["Jacket cooling water leak", "Small leak at jacket cooling water outlet of unit {n}. Topping up expansion tank daily."]],
  "Auxiliary engines": [["Generator {n} low lube oil pressure alarm", "Repeated low lube oil pressure alarm on generator {n} at full load. Filter changed, alarm persists."],
    ["Generator {n} overdue overhaul", "Top overhaul of generator {n} overdue by 600 running hours awaiting spares."]],
  "Navigation": [["ECDIS {n} intermittent freeze", "ECDIS {n} freezes for 10-20 seconds roughly once per watch. Back-up ECDIS in use."],
    ["Radar {n} heading marker misaligned", "Heading marker on radar {n} offset by approx. 2 degrees. Alignment to be corrected by service engineer."],
    ["Gyro compass error above limits", "Gyro error found 3 degrees on azimuth check. Under observation, magnetic compass cross-checked hourly."]],
  "Safety equipment": [["Lifeboat {n} on-load release hook defective", "On-load release hook of lifeboat {n} failed operational test. Boat not to be used for drills until repaired."],
    ["Fire detector loop {n} fault", "Fault indicated on fire detection loop {n} (accommodation deck {n}). Detectors being tested one by one."],
    ["Immersion suits overdue inspection", "Annual inspection of immersion suits overdue by 3 weeks."]],
  "Deck machinery": [["Mooring winch {n} brake slipping", "Brake of mooring winch {n} slipping below rated holding load during test."],
    ["Windlass hydraulic oil leak", "Hydraulic oil leak at windlass motor flange. Oil tray fitted, absorbent in use."]],
  "Cargo system": [["Cargo pump {n} mechanical seal leaking", "Mechanical seal of cargo pump {n} leaking during operation."],
    ["Hatch cover {n} rubber packing damaged", "Rubber packing on hatch cover {n} damaged over 1.5 m. Weathertightness at risk."]],
  "Hull": [["Corrosion on main deck plating", "Heavy corrosion with pitting on main deck near frame {n}0. Thickness gauging to be arranged."],
    ["Ballast tank {n} coating breakdown", "Coating breakdown approx. 15% in ballast tank {n} found during inspection."]],
  "Electrical": [["Main switchboard insulation low", "Insulation resistance on 440 V main switchboard reading 0.8 MΩ. Earth fault being traced."],
    ["Emergency generator auto-start failure", "Emergency generator failed to auto-start during weekly test; started manually."]],
  "Accommodation": [["Galley exhaust fan noisy", "Galley exhaust fan bearing noisy. Replacement bearing requested."],
    ["Air conditioning compressor {n} tripping", "AC compressor {n} tripping on high pressure in hot weather."]]
};
// Some defects are inherently safety/class critical regardless of where they appear
const CRITICAL_TITLES = /on-load release|auto-start failure|Gyro compass|scavenge/i;
const PRIORITIES = ["High", "Medium", "Medium", "Low", "High", "Medium", "Low"];

// deterministic pseudo-random numbers, so everyone gets the same data
let seed = 42;
const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(rnd() * a.length)];

const COMPANIES = [["c1", "Blue Anchor Shipping"], ["c2", "Northwind Tankers"]];
const VESSELS = [
  // id, company, name, type, number of defects, special
  ["v1", "c1", "MV Blue Horizon", "Bulk carrier", 24, ""],
  ["v2", "c1", "MV Blue Meridian", "Bulk carrier", 95, "many"],
  ["v3", "c1", "MV Blue Coral", "Container ship", 0, "empty"],
  ["v4", "c1", "MV Blue Lagoon", "Bulk carrier", 9, "critical-only"],
  ["v5", "c1", "MV Blue Tern", "General cargo", 14, ""],
  ["v6", "c2", "MT Northwind Spirit", "Product tanker", 31, ""],
  ["v7", "c2", "MT Northwind Grace", "Crude tanker", 18, ""],
  ["v8", "c2", "MT Northwind Aurora", "Chemical tanker", 6, "closed-mostly"]
];

function makeDefects() {
  const out = []; let id = 1001;
  for (const [vid, , , , count, special] of VESSELS) {
    const systems = Object.keys(TEMPLATES);
    for (let i = 0; i < count; i++) {
      let system = pick(systems), tpl = pick(TEMPLATES[system]);
      if (special === "critical-only") { system = i % 3 === 0 ? "Safety equipment" : i % 3 === 1 ? "Electrical" : "Main engine"; tpl = TEMPLATES[system].find((t) => CRITICAL_TITLES.test(t[0])) || TEMPLATES[system][0]; }
      const n = 1 + Math.floor(rnd() * 4);
      const title = tpl[0].replace(/\{n\}/g, n), description = tpl[1].replace(/\{n\}/g, n);
      const priority = special === "critical-only" || CRITICAL_TITLES.test(title) ? "Critical" : pick(PRIORITIES);
      const closed = special === "closed-mostly" ? i < 5 : rnd() < 0.22;
      const d = new Date(Date.UTC(2026, 10, 30)); d.setUTCDate(d.getUTCDate() - Math.floor(rnd() * 120));
      out.push(["D-" + id++, vid, system, priority, closed ? "closed" : "open", title, description, d.toISOString().slice(0, 10)]);
    }
  }
  return out;
}

async function main() {
  // 1. create the database if it doesn't exist
  const admin = new Client({ host: config.db.host, database: "postgres" });
  await admin.connect();
  const exists = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [config.db.database]);
  if (!exists.rowCount) { await admin.query('CREATE DATABASE "' + config.db.database.replace(/"/g, "") + '"'); console.log("Created database " + config.db.database); }
  await admin.end();

  // 2. tables and data
  const db = new Client({ host: config.db.host, database: config.db.database });
  await db.connect();
  await db.query(SCHEMA);
  for (const c of COMPANIES) await db.query("INSERT INTO companies VALUES ($1,$2)", c);
  for (const v of VESSELS) await db.query("INSERT INTO vessels VALUES ($1,$2,$3,$4)", v.slice(0, 4));
  const defects = makeDefects();
  for (const d of defects) await db.query("INSERT INTO defects VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", d);
  const extra = await seedExtra(db);
  const open = defects.filter((d) => d[4] === "open").length + 1;
  console.log("Loaded " + COMPANIES.length + " companies, " + VESSELS.length + " vessels, " + (defects.length + 1) + " defects (" + open + " open), " +
    extra.procedures + " procedure sections, " + extra.jobs + " maintenance jobs, " + extra.certs + " crew certificates. Next: npm run eval");
  await db.end();
}

main().catch((e) => {
  console.error("Setup failed: " + e.message);
  if (/ECONNREFUSED/.test(e.message)) console.error("Is PostgreSQL running?  brew services start postgresql@16");
  if (/role .* does not exist|password/i.test(e.message)) console.error("Set PGUSER / PGPASSWORD in .env (see .env.example)");
  process.exit(1);
});
