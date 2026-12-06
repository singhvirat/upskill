// One shared connection pool. PGUSER / PGPASSWORD / PGPORT are read by the pg library itself.
const { Pool } = require("pg");
const config = require("./config");

const pool = new Pool({ host: config.db.host, database: config.db.database, max: 5 });
module.exports = { pool, query: (text, params) => pool.query(text, params) };
