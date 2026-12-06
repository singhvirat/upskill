// Connection settings. Override with environment variables if yours differ.
// PostgreSQL: the pg library reads PGHOST, PGPORT, PGUSER, PGPASSWORD (defaults: localhost, 5432, your OS user).
module.exports = {
  pg: { host: process.env.PGHOST || "localhost", database: process.env.PGDATABASE || "fleet" },
  mongoUrl: process.env.MONGO_URL || "mongodb://127.0.0.1:27017/?directConnection=true",
  mongoDb: process.env.MONGO_DB || "fleet",
  port: Number(process.env.LAB_PORT || 4321)
};
