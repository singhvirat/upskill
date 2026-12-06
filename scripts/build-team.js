// Builds a static copy of the courses for sharing with your team: `npm run build:team` -> team-site/
// It contains ONLY static pages (no Node server, no Fleet DB Lab, no database code), so it is safe to host
// on a free static host (Azure Static Web Apps, GitHub Pages, Netlify...). Each person's progress stays in their own browser.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const out = path.join(root, "team-site");
const COURSES = ["claude-code-academy", "db-mastery", "secure-dev", "system-design", "git-azure-devops", "angular-depth", "node-backend", "mobile-advanced", "tech-lead", "ai-product", /* "maritime-primer", */ "fundamentals", "cloud-azure"];

require(path.join(root, "src", "build.js"));        // make sure the course pages are fresh

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const dir of COURSES.concat(["report"])) {
  fs.mkdirSync(path.join(out, dir));
  fs.copyFileSync(path.join(root, dir, "index.html"), path.join(out, dir, "index.html"));
}
fs.mkdirSync(path.join(out, "vendor"));
fs.copyFileSync(path.join(root, "vendor", "alasql.min.js"), path.join(out, "vendor", "alasql.min.js"));
fs.copyFileSync(path.join(root, "search-index.js"), path.join(out, "search-index.js"));

const home = fs.readFileSync(path.join(root, "index.html"), "utf8");
if (!home.includes("<head>")) throw new Error("index.html has no <head>");
fs.writeFileSync(path.join(out, "index.html"), home.replace("<head>", "<head>\n<script>window.UPSKILL_STATIC = true;</script>"));

// Azure Static Web Apps: basic security headers (ignored by other hosts)
fs.writeFileSync(path.join(out, "staticwebapp.config.json"), JSON.stringify({
  globalHeaders: { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Frame-Options": "DENY" }
}, null, 2) + "\n");

console.log("Team site ready in team-site/ (" + COURSES.length + " courses + report). Upload that folder to a static host.");
