// Reads settings from environment variables, and from a .env file in this folder if there is one.
const fs = require("fs");
const path = require("path");

const envFile = path.join(__dirname, "..", ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

module.exports = {
  port: Number(process.env.PORT || 4330),
  host: process.env.HOST || "127.0.0.1",          // containers set HOST=0.0.0.0
  db: { host: process.env.PGHOST || "localhost", database: process.env.PGDATABASE || "fleet_ai" },
  ai: {
    apiKey: process.env.ANTHROPIC_API_KEY || "",
    model: process.env.AI_MODEL || "",
    priceInPerM: Number(process.env.AI_PRICE_IN || 3),     // example values: set your model's real price
    priceOutPerM: Number(process.env.AI_PRICE_OUT || 15),
  },
};
module.exports.useRealModel = Boolean(module.exports.ai.apiKey && module.exports.ai.model);
