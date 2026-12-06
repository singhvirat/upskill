// Loads the fleet collections into MongoDB: 500 vessels, 1M voyages, 200k jobs. Takes 1-3 minutes.
// Usage: npm run seed:mongo
const { MongoClient } = require("mongodb");
const cfg = require("./config");

const DAY = 864e5;
const types = ["Bulk Carrier", "Tanker", "Container", "LNG", "General Cargo"];
const flags = ["PA", "LR", "MH", "SG", "IN"];
const ports = ["Mumbai", "Singapore", "Rotterdam", "Houston", "Shanghai"];
const comps = ["Main Engine", "Aux Engine", "Purifier", "Boiler", "Steering Gear"];
const sts = ["OPEN", "IN_PROGRESS", "DONE", "DONE"];
const rnd = (n) => Math.floor(Math.random() * n);

(async () => {
  const client = new MongoClient(cfg.mongoUrl, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
  } catch (e) {
    console.error("Could not connect to MongoDB at " + cfg.mongoUrl + ":", e.message);
    console.error("Is it running? brew services start mongodb-community");
    process.exit(1);
  }
  const db = client.db(cfg.mongoDb);
  try {
    for (const c of ["vessels", "voyages", "jobs"]) await db.collection(c).drop().catch(() => {});

    const vessels = [];
    for (let i = 1; i <= 500; i++) {
      vessels.push({
        _id: i, name: "MV Vessel " + i, imo: String(9000000 + i), type: types[i % 5], flag: flags[i % 5], builtYear: 1995 + (i % 30),
        specs: { dwt: 20000 + i * 150, gt: 12000 + i * 90 },
        certificates: [
          { name: "Safety Construction", expires: new Date(Date.now() + ((i % 400) - 30) * DAY) },
          { name: "IOPP", expires: new Date(Date.now() + (i % 700) * DAY) }
        ]
      });
    }
    await db.collection("vessels").insertMany(vessels);
    console.log("vessels: 500");

    const insertInBatches = async (name, total, make) => {
      let batch = [];
      for (let i = 0; i < total; i++) {
        batch.push(make(i));
        if (batch.length === 10000) { await db.collection(name).insertMany(batch, { ordered: false }); batch = []; process.stdout.write("\r" + name + ": " + (i + 1).toLocaleString()); }
      }
      if (batch.length) await db.collection(name).insertMany(batch, { ordered: false });
      console.log("\r" + name + ": " + total.toLocaleString() + "   ");
    };
    await insertInBatches("voyages", 1000000, () => {
      const dep = new Date(Date.UTC(2022, 0, 1) + Math.random() * 1400 * DAY);
      return { vesselId: 1 + rnd(500), from: ports[rnd(5)], to: ports[rnd(5)], departedAt: dep, arrivedAt: new Date(dep.getTime() + (2 + Math.random() * 20) * DAY), distanceNm: Math.round((300 + Math.random() * 9000) * 10) / 10 };
    });
    await insertInBatches("jobs", 200000, () => ({
      vesselId: 1 + rnd(500), component: comps[rnd(5)], status: sts[rnd(4)],
      dueDate: new Date(Date.UTC(2023, 0, 1) + rnd(1100) * DAY), costUsd: Math.round(Math.random() * 2000000) / 100
    }));
    console.log("Ready. Collections: vessels, voyages, jobs (no extra indexes yet, add them in the experiments).");
  } catch (e) {
    console.error("Seeding failed:", e.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
})();
