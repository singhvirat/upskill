// Rebuilds every course folder's index.html (db-mastery, claude-code-academy, system-design, secure-dev,
// git-azure-devops, angular-depth, node-backend, mobile-advanced, tech-lead,
// ai-product, maritime-primer, fundamentals, cloud-azure) from these sources.
// Usage: node src/build.js   (run from the upskill folder)
const fs = require("fs");
const path = require("path");
const src = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");

const css = src("style.css"), engine = src("engine.js"), mongo = src("mongo.js");
const fonts = (title) =>
  '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + title + "</title>\n" +
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
  '<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">';

function page(head, app) {
  if (/<\/script/i.test(app)) throw new Error("App code contains a raw </script tag");
  return "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n" + head + "\n<style id=\"css\">" + css + "</style>\n</head>\n<body>\n<div id=\"root\"></div>\n" +
    "<script id=\"state\" type=\"application/json\">{\"v\":2}</script>\n<script id=\"app\">" + app + "</script>\n</body>\n</html>\n";
}
const wrap = (...parts) => "\n(function () {\n\"use strict\";\n" + parts.join("\n") + "\n})();\n";
const out = (dir, html) => { fs.mkdirSync(path.join(__dirname, "..", dir), { recursive: true }); fs.writeFileSync(path.join(__dirname, "..", dir, "index.html"), html); };

// SQL engine: local copy in ../vendor (works offline), with the CDN as a fallback
const alasql = '\n<script src="../vendor/alasql.min.js"></script>\n<script>window.alasql || document.write(\'<script src="https://cdn.jsdelivr.net/npm/alasql@4.21.0/dist/alasql.min.js"><\\/script>\');</script>';
out("db-mastery", page(fonts("DB Mastery Tracker") + alasql, wrap(mongo, src("db-content.js"), engine)));
out("claude-code-academy", page(fonts("Claude Code Academy"), wrap(src("claude-content.js"), engine)));
out("system-design", page(fonts("System Design Studio"), wrap(src("sd-content.js"), engine)));
out("secure-dev", page(fonts("Secure Dev Academy"), wrap(src("sec-content.js"), engine)));
out("git-azure-devops", page(fonts("Git + Azure DevOps"), wrap(src("git-content.js"), engine)));
out("angular-depth", page(fonts("Angular in Depth"), wrap(src("ng-content.js"), engine)));
out("node-backend", page(fonts("Node.js Backend"), wrap(src("node-content.js"), engine)));
out("mobile-advanced", page(fonts("Android + iOS Advanced"), wrap(src("mob-content.js"), engine)));
out("tech-lead", page(fonts("Tech Lead Track"), wrap(src("lead-content.js"), engine)));
out("ai-product", page(fonts("AI Product Engineering"), wrap(src("ai-content.js"), engine)));
out("maritime-primer", page(fonts("Maritime Domain Primer"), wrap(src("mar-content.js"), engine)));
out("fundamentals", page(fonts("Programming Fundamentals"), wrap(src("fund-content.js"), engine)));
out("cloud-azure", page(fonts("Cloud & DevOps on Azure"), wrap(src("cloud-content.js"), engine)));
console.log("Built 13 courses (index.html in each folder)");
