/* ================= System Design Studio: course content ================= */
const COURSE = {
  key: "sd-course",
  title: "System Design Studio",
  tagline: "From developer to senior and lead: design systems that scale, stay up and make sense",
  accent: ["#22735a", "#ddf0e8", "#62c29e", "#16302a"],
  head: '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>System Design Studio</title>\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">',
  stateDefaults: { practice: {}, notes: {} },
  heroEyebrow: "Think like an architect",
  heroTitle: "Design the systems, not just the screens",
  heroText: "19 lessons with simulators, mini-games and a full capstone. You'll learn <b>scaling, caching, message queues and consistency trade-offs</b>, then design a real maritime module end to end: ship–shore noon report sync for 1,500 vessels. Start as a Junior Dev, finish as a Principal.",
  cheers: ["That's senior thinking right there.", "Another trade-off you can now explain out loud.", "Your future design reviews just got better.", "Good architects ask 'what happens when it fails?' You just did."],
  levels: [{ name: "Junior Dev", xp: 0 }, { name: "Developer", xp: 120 }, { name: "Component Owner", xp: 300 }, { name: "Senior Dev", xp: 550 }, { name: "Tech Lead", xp: 800 }, { name: "Architect", xp: 1050 }, { name: "Principal", xp: 1300 }, { name: "Distinguished Engineer", xp: 1900 }],
  xpExtra: function (S) {
    let x = 0;
    Object.keys(S.practice || {}).forEach(function (k) { if (S.practice[k]) x += 15; });
    return x;
  },
  widgets: {},
  acts: {},
  units: [
/* ===================== UNIT 1 ===================== */
{ id: "u1", title: "Unit 1 · Foundations", name: "Think like an architect", blurb: "Requirements, back-of-the-envelope numbers, and scaling the app tier.", badge: "Blueprint",
  lessons: [
  { id: "sd1", title: "What system design really is", sub: "Requirements before boxes", minutes: 12, goal: "Separate functional from non-functional requirements and follow a repeatable design process.",
    blocks: [
      { t: "story", title: "The feature that worked perfectly… for 10 vessels", text: [
        "A team builds a new Planned Maintenance dashboard. In testing, with 10 vessels, it loads in under a second. Everyone is happy.",
        "Six months later, a big ship-management client brings 400 vessels. The dashboard takes 40 seconds, the database CPU sits at 100%, and the crew app on board times out whenever the office runs a report.",
        "The code was fine. Every function did what it should. What was missing was <b>design</b>: nobody had asked <i>how many vessels, how often, how fast, and what happens when the satellite link drops?</i>",
        "System design is the habit of asking those questions <b>before</b> writing code, and choosing the boxes and arrows that answer them. It's the biggest difference between a developer and a senior or lead." ] },
      { t: "table", title: "Two kinds of requirements", head: ["Kind", "Question it answers", "Fleet example"], rows: [
        ["<b>Functional</b>", "What should the system <i>do</i>?", "A Chief Engineer can close a maintenance job and attach photos."],
        ["<b>Non-functional</b> (quality)", "How <i>well</i> must it do it?", "Works offline for 7 days; syncs within 15 min of reconnecting; dashboard loads in under 2 s for 2,000 vessels."],
        ["Scale", "How many, how often?", "1,500 vessels, 40 clients, 300 office users at peak."],
        ["Availability", "How much downtime is OK?", "99.9% for the shore API (about 43 minutes a month)."],
        ["Latency", "How fast for the user?", "p95 under 500 ms for list screens."],
        ["Consistency", "Can users ever see old data?", "Fleet dashboard can be 1 minute behind; stock levels can't."],
        ["Durability", "Can we ever lose data?", "Never lose a submitted noon report."],
        ["Security & cost", "Who can see what? What's the budget?", "Each client sees only their own fleet; satellite data costs money per MB."]] },
      { t: "sort", id: "sd1-s1", title: "Functional or non-functional?", prompt: "Sort each requirement.", buckets: ["Functional (what it does)", "Non-functional (how well)"], short: ["Functional", "Non-functional"], items: [
        ["Superintendent can approve a requisition", 0, "An action the user performs: functional."],
        ["Approval screen loads in under 1 s at p95", 1, "A speed target: non-functional (latency)."],
        ["Vessel app keeps working with no internet for 7 days", 1, "A quality of the system under bad conditions: non-functional (availability/offline)."],
        ["System emails the vendor when a PO is issued", 0, "A behaviour: functional."],
        ["Client A can never see Client B's vessels", 1, "Security and tenant isolation: non-functional, and critical."],
        ["Crew can upload certificate scans", 0, "A feature: functional."],
        ["No submitted noon report is ever lost", 1, "Durability: non-functional."]],
        explain: "Juniors usually capture only the left column. Seniors make the right column <b>explicit and numeric</b>, because that's what decides the architecture." },
      { t: "order", id: "sd1-o1", title: "The design process", prompt: "Put the steps of a design discussion in a sensible order.", steps: [
        "Clarify requirements: functional and non-functional, with numbers",
        "Estimate scale: users, requests per second, data size, growth",
        "Define the API and the data model",
        "Sketch the high-level design: the main boxes and arrows",
        "Deep-dive the hard parts and bottlenecks",
        "Discuss trade-offs, failure modes and how you'd roll it out"],
        hint: "You can't pick a database before you know how much data there is, and you can't draw boxes before you know what they must do.",
        explain: "Use this same order in design reviews, design docs and interviews. It stops you from jumping straight to 'let's use Kafka'." },
      { t: "quiz", id: "sd1-x1", q: "A teammate opens a design meeting with: \"Let's use microservices and Kafka.\" What's the best senior response?", options: ["Agree. They're modern and scalable.", "Ask: what are the requirements and numbers that make us need them?", "Suggest MongoDB instead", "Say nothing and decide later"], answer: 1, explain: "Tools are answers. Start from the questions: scale, latency, consistency, team size, budget. Often a well-built monolith with a queue is the better answer." },
      { t: "quiz", id: "sd1-x2", q: "Which requirement most changes the architecture of a vessel-side app?", options: ["The button colour", "It must work offline for days and sync later", "It uses Angular", "It has a settings page"], answer: 1, explain: "Offline-first changes everything: local storage on board, a sync protocol, conflict handling, idempotent uploads. Non-functional requirements drive design." },
      { t: "points", items: ["Design starts with questions, not technologies.", "Write non-functional requirements as <b>numbers</b>: how many, how fast, how often, how much downtime.", "Follow the same 6 steps every time: requirements → estimates → API & data → high level → deep dive → trade-offs."] },
      { t: "task", id: "sd1-tk", text: "Pick one module you work on. Write 3 functional and 3 non-functional requirements <b>with numbers</b> (vessels, users, response time, offline time). Ask a teammate if they agree with the numbers." }
    ] },
  { id: "sd2", title: "Back-of-the-envelope numbers", sub: "Estimate before you build", minutes: 13, goal: "Turn a story into requests per second and storage, in your head, in two minutes.",
    blocks: [
      { t: "story", title: "The Chief Engineer's fuel sum", text: [
        "Before a voyage, the Chief Engineer doesn't run a simulation. He does a quick sum: <i>distance ÷ speed × daily consumption + a safety margin</i>. If it's close to the tank size, he looks harder.",
        "Senior developers do the same with systems. A 2-minute estimate tells you whether you need one server or fifty, one database or a sharded cluster, a cache or nothing at all.",
        "The surprise for most people: typical fleet business systems have <b>small request rates</b> but <b>bursty</b> traffic and <b>large, long-lived data</b>. Estimates show you which problem you actually have." ] },
      { t: "table", title: "Numbers every engineer should know (rough)", head: ["Operation", "Typical time", "Feels like"], rows: [
        ["Read from memory (RAM)", "~100 ns", "Instant"],
        ["Read 1 MB from SSD", "~0.1–1 ms", "Instant"],
        ["Redis GET in the same data centre", "~0.2–1 ms", "Instant"],
        ["Indexed DB query (Postgres, MySQL, MongoDB)", "~1–10 ms", "Fast"],
        ["Unindexed scan of a big table", "100 ms – minutes", "Slow"],
        ["Round trip within one cloud region", "~1 ms", "Fast"],
        ["Round trip Mumbai ↔ Europe", "~120–150 ms", "Noticeable"],
        ["Round trip over GEO satellite (classic VSAT)", "~600 ms+", "Painful: chatty APIs die here"],
        ["Round trip over LEO satellite (Starlink-type)", "~30–60 ms", "OK, but links still drop"]] },
      { t: "text", title: "Four formulas you'll use every time", text: [
        "<b>1 day ≈ 86,400 s ≈ 100,000 s.</b> So requests per second ≈ requests per day ÷ 100,000 (round, then refine).",
        "<b>Peak = average × peak factor.</b> Office apps: 2–5×. Systems where devices reconnect and upload a backlog: 10–50×.",
        "<b>Storage = items × size × retention</b>, then add 30–100% for indexes and replicas.",
        "<b>Servers ≈ peak RPS ÷ RPS one server handles.</b> A plain Node.js API on one core often handles hundreds to a few thousand simple requests per second; the database usually gives up first." ],
        code: "Example: 2,000,000 requests/day\n  average = 2,000,000 / 86,400  ≈ 23 req/s\n  peak (5x)                     ≈ 115 req/s\n  -> one or two Node instances; the DB queries matter more than the server count", lang: "text" },
      { t: "w", w: "estimator", id: "sd2-w1", title: "Estimate the PMS sync load", prompt: "The fleet maintenance app runs on <b>1,200 vessels</b>. Each vessel's crew logs about <b>50 job updates per day</b>, each about <b>4 KB</b>. Traffic peaks at <b>5×</b> average after the morning sync. Data is kept for <b>5 years</b>. Enter the numbers and read the result.",
        target: { items: 1200, perDay: 50, kb: 4, peak: 5, years: 5 } },
      { t: "quiz", id: "sd2-x1", q: "About how many requests per second is 1 million requests per day, on average?", options: ["~1", "~12", "~120", "~1,200"], answer: 1, explain: "1,000,000 ÷ 86,400 ≈ 11.6. Shortcut: divide by 100,000 and you get 10, close enough to decide." },
      { t: "quiz", id: "sd2-x2", q: "The PMS estimate showed only ~3.5 writes per second at peak. What does that tell you?", options: ["We need Kafka and sharding", "Throughput isn't the problem; focus on data growth, query design, offline sync and bursts", "We can skip indexes", "The estimate must be wrong"], answer: 1, explain: "Most enterprise systems are small in requests per second. Their real problems are slow queries over growing data, bursty syncs and correctness. Estimates stop you from over-engineering." },
      { t: "match", id: "sd2-m1", title: "Match the number to the meaning", prompt: "Pick an item on the left, then its partner on the right.", pairs: [
        ["86,400", "Seconds in a day"], ["~600 ms", "Round trip over GEO satellite"], ["99.9%", "About 43 minutes of downtime a month"], ["~1–10 ms", "An indexed database query"], ["10–50×", "Peak factor when devices upload a backlog"]],
        explain: "Keep these five in your head and most design conversations get much easier." },
      { t: "points", items: ["Requests/s ≈ requests/day ÷ 100,000.", "Always estimate the <b>peak</b>, not just the average.", "Satellite round trips make chatty APIs painful: send fewer, bigger, compressed requests from vessels.", "Estimates decide what <i>not</i> to build."] },
      { t: "task", id: "sd2-tk", text: "Estimate requests per second (average and peak) and yearly data growth for one real API you own. Check it against real numbers from your logs or monitoring. How far off were you?" }
    ] },
  { id: "sd3", title: "Scaling the app tier", sub: "Vertical, horizontal, stateless", minutes: 12, goal: "Know when to scale up vs out, why servers must be stateless, and what a load balancer does.",
    blocks: [
      { t: "story", title: "One cook, then five", text: [
        "A ship's galley has one cook. When the crew grows, you can give him a bigger stove (<b>scale up</b>) or hire more cooks (<b>scale out</b>).",
        "More cooks only works if any cook can make any dish. If the secret recipe lives only in one cook's head, every order for that dish has to go to him, and when he's off sick, nobody eats.",
        "Servers are the same. If a Node.js server keeps user sessions or uploaded files <b>in its own memory or disk</b>, you can't freely add more. Make servers <b>stateless</b> (state lives in the database, Redis or object storage) and you can add or remove them at will." ] },
      { t: "table", title: "Scale up vs scale out", head: ["", "Vertical (scale up)", "Horizontal (scale out)"], rows: [
        ["What", "Bigger machine: more CPU, RAM", "More machines behind a load balancer"],
        ["Pros", "Simple, no code changes", "Near-unlimited, survives one server dying, rolling deploys"],
        ["Cons", "Has a ceiling; one box = single point of failure", "Servers must be stateless; more moving parts"],
        ["Good first step for", "Databases", "API and web servers"]] },
      { t: "text", title: "What a load balancer does", text: [
        "A load balancer (Nginx, HAProxy, AWS ALB, Azure Application Gateway) receives every request and passes it to a healthy server.",
        "<b>Health checks:</b> it calls <code>/health</code> every few seconds and stops sending traffic to servers that fail. <b>Algorithms:</b> round robin (take turns), least connections (send to the least busy), or hashing (same user → same server).",
        "<b>Node.js note:</b> one Node process uses one CPU core for your JavaScript. To use an 8-core machine, run several processes (PM2 cluster mode or several containers) behind the load balancer." ],
        code: "# Nginx: three stateless Node instances behind one entry point\nupstream api {\n  least_conn;\n  server 10.0.0.11:3000;\n  server 10.0.0.12:3000;\n  server 10.0.0.13:3000;\n}\nserver {\n  listen 443 ssl;\n  location /api/ { proxy_pass http://api; }\n}", lang: "nginx" },
      { t: "scenario", id: "sd3-c1", title: "Random logouts after scaling", prompt: "Your Node API stores logged-in sessions in memory (<code>express-session</code> with the default store). You add a second instance behind the load balancer. Users now get logged out randomly. What's the right fix?", choices: [
        ["Turn on sticky sessions so each user always hits the same server", false, "It hides the problem. When that server restarts or is removed, those users are logged out anyway, and load spreads unevenly."],
        ["Move session state out of the server: a Redis session store, or stateless tokens (JWT) checked on every request", true, "Now any server can handle any request. You can add, remove and restart instances freely. That's the stateless rule."],
        ["Go back to one bigger server", false, "Works until it doesn't: you lose redundancy and zero-downtime deploys."]] },
      { t: "match", id: "sd3-m1", title: "Who does what?", prompt: "Match each component to its job.", pairs: [
        ["Load balancer", "Spreads requests across healthy servers"], ["CDN", "Serves static files (Angular bundles, images) from near the user"], ["API gateway", "One front door: auth, rate limits, routing to services"], ["Autoscaler", "Adds or removes servers based on CPU or queue length"], ["Object storage (S3, Azure Blob)", "Keeps uploaded files so servers stay stateless"]],
        explain: "These are the standard building blocks. You'll see them in almost every design diagram." },
      { t: "quiz", id: "sd3-x1", q: "Crew upload certificate PDFs, and the API saves them to its local disk. What breaks when you scale out?", options: ["Nothing", "A file saved on server A isn't on server B, so downloads randomly fail", "PDFs get bigger", "The load balancer refuses PDFs"], answer: 1, explain: "Local disk is state. Put files in object storage (S3, Azure Blob, GridFS) and store only the reference in the database." },
      { t: "quiz", id: "sd3-x2", q: "Why scale the database vertically first, but API servers horizontally?", options: ["Databases can't run on Linux", "Stateless API servers are easy to copy; databases hold state, and splitting them is hard, so a bigger box is the simpler first step", "API servers are cheaper", "It's just a convention"], answer: 1, explain: "Copying stateless code is easy. Splitting data is hard (Unit 2). So buy time with a bigger DB server and good indexes first." },
      { t: "points", items: ["Scale API servers <b>out</b>, databases <b>up</b> first.", "Stateless servers: no sessions, files or caches that other servers need in local memory or disk.", "Sticky sessions are a band-aid, not a fix.", "Node.js: one process per core, behind a load balancer."] },
      { t: "task", id: "sd3-tk", text: "Check one of your Node services: does it keep anything in memory or on local disk that another instance would need (sessions, uploads, in-memory caches, cron jobs that must run once)? List them and how you'd move each out." }
    ] }
  ] },
/* ===================== UNIT 2 ===================== */
{ id: "u2", title: "Unit 2 · Speed", name: "Caching and data at scale", blurb: "Caching layers, cache pitfalls, and how to grow a database past one server.", badge: "Fast Lane",
  lessons: [
  { id: "sd4", title: "Caching layers", sub: "Keep hot data close", minutes: 13, goal: "Know the layers where you can cache, and tune a cache for speed without serving wrong data.",
    blocks: [
      { t: "story", title: "The chart on the bridge", text: [
        "The ship's library has every nautical chart. But the officer of the watch doesn't walk to the library every time he checks the route. Today's chart sits <b>on the chart table</b>.",
        "That's a cache: a small, fast copy of data you use often, kept close to where it's needed. It's fast because it's close, and dangerous because it can be <b>out of date</b> if someone updates the master copy and forgets the one on the table.",
        "Every cache decision is a trade between <b>speed</b> and <b>freshness</b>." ] },
      { t: "table", title: "Where you can cache, from the user inward", head: ["Layer", "Example", "Good for"], rows: [
        ["Browser / HTTP cache", "<code>Cache-Control: max-age=86400</code>", "Angular bundles, icons, rarely changing reference data"],
        ["CDN", "CloudFront, Azure Front Door", "Static files close to users worldwide"],
        ["In-app (client)", "Angular service cache, mobile local DB", "Lookup lists, offline data on vessels"],
        ["In-process (server)", "An LRU map inside the Node process", "Tiny, hot, rarely changing data (config, enums)"],
        ["Distributed cache", "Redis, Memcached", "Shared across all servers: sessions, computed results, rate limits"],
        ["Database", "Buffer cache, materialized views, summary tables", "Expensive aggregations like fleet KPIs"]] },
      { t: "text", title: "The key words", text: [
        "<b>Hit:</b> the data was in the cache. <b>Miss:</b> go to the database, then usually store it. <b>Hit ratio:</b> hits ÷ all reads, often 90–99% for hot data.",
        "<b>TTL (time to live):</b> how long an entry stays before it expires. Longer TTL = more hits but older data.",
        "<b>Invalidation:</b> removing an entry when the real data changes, so the next read fetches fresh data.",
        "Real traffic is skewed: a few vessels, users and screens get most of the reads. That's why even a small cache helps a lot." ] },
      { t: "w", w: "cachesim", id: "sd4-w1", title: "Tune the vessel details cache", prompt: "The API serves <b>5,000 reads/s</b> for 1,000 vessel records. Each record changes about every 10 minutes. The database handles <b>600 queries/s</b> before it struggles. Hit the goal: <b>DB load under 600/s, stale reads under 1%, average latency under 2 ms</b>." },
      { t: "quiz", id: "sd4-x1", q: "A cache has a 95% hit ratio and the API gets 4,000 reads/s. How many reach the database?", options: ["40/s", "200/s", "950/s", "3,800/s"], answer: 1, explain: "Misses = 5% × 4,000 = 200/s. Going from 95% to 99% would cut that to 40/s, so the last few percent of hit ratio matter a lot." },
      { t: "sort", id: "sd4-s1", title: "Cache it?", prompt: "Decide for each piece of data.", buckets: ["Cache freely", "Cache carefully (short TTL or per-user key)", "Don't cache"], short: ["Freely", "Carefully", "Don't"], items: [
        ["Port list and country codes", 0, "Changes almost never. Long TTL, even in the browser."],
        ["Fleet KPI dashboard totals", 0, "Expensive to compute, fine if a minute old."],
        ["A user's permissions", 1, "Cache, but per user and with a short TTL or delete on change, or revoked access keeps working."],
        ["Live spare-part stock while issuing parts", 2, "Must be exact at the moment of the decision. Read from the database (with a lock or a conditional update)."],
        ["Crew member's own profile", 1, "Per-user key so nobody sees someone else's data; delete on edit."],
        ["Daily exchange rates", 0, "Changes once a day; refresh on a schedule."],
        ["One-time password / login code check", 2, "Security-critical and single-use. Always check the source of truth."]],
        explain: "Rule of thumb: cache what's read often, changes rarely, and is OK to be slightly old. Never cache the input to a decision that must be exact." },
      { t: "points", items: ["Caching trades freshness for speed. Decide how stale each piece of data may be.", "Cache at the outermost layer that works: browser and CDN are cheapest.", "Delete-on-write plus a TTL safety net beats a long TTL alone.", "Measure the hit ratio; the last few percent matter most."] },
      { t: "task", id: "sd4-tk", text: "Find the 3 most-called read endpoints in one of your APIs. For each, write down: how often the data changes, how stale it may be, and which cache layer (if any) fits." }
    ] },
  { id: "sd5", title: "Cache patterns and pitfalls", sub: "Invalidation, stampedes, keys", minutes: 13, goal: "Write cache-aside correctly and avoid stampedes, stale data and cross-tenant leaks.",
    blocks: [
      { t: "story", title: "\"There are only two hard things…\"", text: [
        "There's an old joke: <i>the two hardest things in computer science are cache invalidation, naming things, and off-by-one errors.</i>",
        "Adding a cache takes ten lines. Keeping it <b>correct</b> is the real work: knowing when to delete entries, what happens when 500 requests miss at the same moment, and making sure one client's data never ends up in another client's response." ] },
      { t: "code", title: "Cache-aside in Node.js with Redis", before: "The most common pattern: the app checks the cache, and on a miss reads the database and fills the cache.", code: "async function getVessel(tenantId, vesselId) {\n  const key = `t:${tenantId}:vessel:${vesselId}:v1`;   // tenant in the key!\n  const hit = await redis.get(key);\n  if (hit) return JSON.parse(hit);\n\n  const vessel = await db.vessels.findOne({ tenantId, _id: vesselId });\n  if (!vessel) return null;\n  // TTL with a little random jitter so many keys don't expire together\n  const ttl = 300 + Math.floor(Math.random() * 60);\n  await redis.set(key, JSON.stringify(vessel), 'EX', ttl);\n  return vessel;\n}\n\nasync function updateVessel(tenantId, vesselId, changes) {\n  await db.vessels.updateOne({ tenantId, _id: vesselId }, { $set: changes });\n  await redis.del(`t:${tenantId}:vessel:${vesselId}:v1`);  // delete AFTER the DB write\n}", lang: "js", note: "The <code>:v1</code> suffix lets you change the cached shape later: bump to <code>v2</code> and old entries are simply ignored." },
      { t: "table", title: "The main patterns", head: ["Pattern", "How it works", "Use when"], rows: [
        ["Cache-aside", "App reads cache; on a miss, reads DB and fills cache", "The default for most APIs"],
        ["Read-through", "The cache library loads from DB itself on a miss", "You want the logic in one place"],
        ["Write-through", "Every write goes to cache and DB together", "Data is read right after it's written"],
        ["Write-behind", "Write to cache, flush to DB later", "Rarely; risks losing data if the cache dies"],
        ["Refresh-ahead", "Refresh popular entries before they expire", "Expensive, very hot items like fleet KPIs"]] },
      { t: "text", title: "Four pitfalls that bite in production", text: [
        "<b>1. Stampede (thundering herd).</b> A hot key expires and 500 requests miss at once, all running the same heavy query. Fixes: let only one request rebuild it (a lock or a shared promise), serve the stale value while refreshing, and add random jitter to TTLs.",
        "<b>2. Stale data after updates.</b> Write the database first, then delete the cache key. If you delete first, a reader can refill the cache with old data before your write lands. Keep a TTL as a safety net.",
        "<b>3. Cross-tenant leaks.</b> A key like <code>vessels:list</code> shared by every client means Client A can see Client B's fleet. Always put the tenant (and the user, for per-user data) in the key.",
        "<b>4. Caching \"not found\".</b> If a missing record isn't cached, repeated lookups for it always hit the DB. Cache the empty result briefly (for example 30 s)." ] },
      { t: "scenario", id: "sd5-c1", title: "The wrong fleet", prompt: "A superintendent from Client A reports seeing vessels that belong to Client B on the fleet list. The list endpoint caches its result in Redis under the key <code>fleet:list:page1</code>. What do you do?", choices: [
        ["Lower the TTL to 10 seconds", false, "Still leaks, just for a shorter time. The key itself is wrong."],
        ["Put the tenant ID (and any user-specific filter) in the cache key, flush the old keys, and add a test that two tenants never share a key", true, "Right. The key must contain everything the result depends on. Treat it as a security incident: check what was exposed."],
        ["Remove caching from the whole app", false, "Overreaction. The pattern is fine; the key design was wrong."]] },
      { t: "order", id: "sd5-o1", title: "Safe update with cache-aside", prompt: "Put the steps for updating a vessel in the safe order.", steps: [
        "Validate the change and check permissions",
        "Write the change to the database and commit",
        "Delete the cache key for that vessel",
        "Next read misses, loads fresh data from the DB and refills the cache"],
        hint: "Deleting the cache before the commit lets a reader refill it with old data.",
        explain: "DB first, then delete. The TTL catches the rare race where an old value slips back in." },
      { t: "quiz", id: "sd5-x1", q: "The fleet KPI query takes 8 s. Its cache key expires at 09:00 and 300 superintendents open the dashboard. What protects the database best?", options: ["A longer TTL", "Single-flight rebuild (one request recomputes, others wait or get the stale value) plus TTL jitter", "More API servers", "Disable the dashboard at 09:00"], answer: 1, explain: "That's a stampede. Make sure only one rebuild runs at a time, and serve the slightly old value meanwhile. Refresh-ahead from a scheduled job is even better for a known hot key." },
      { t: "quiz", id: "sd5-x2", q: "Why add random jitter to TTLs?", options: ["To make debugging harder", "So many keys written at the same time don't all expire at the same moment and hit the DB together", "Redis needs it", "To save memory"], answer: 1, explain: "Jitter spreads expiry times out. Without it, a cache warmed at deploy time expires all at once." },
      { t: "points", items: ["Cache-aside: read cache → miss → read DB → fill cache. Update: write DB → delete key.", "Keys must include tenant, user (if per-user), and a version.", "Protect hot keys from stampedes: single-flight, stale-while-revalidate, jitter.", "Always keep a TTL as a safety net."] },
      { t: "task", id: "sd5-tk", text: "Search your codebase for Redis or in-memory cache keys. Check each one: does it include the tenant? Is there a TTL? Is it deleted when the data changes? Fix or raise a ticket for any that fail." }
    ] },
  { id: "sd6", title: "Scaling the database", sub: "Replicas, partitions, shards", minutes: 14, goal: "Know the order of options for a growing database, and choose a good shard key.",
    blocks: [
      { t: "story", title: "One logbook for the whole fleet", text: [
        "Imagine every vessel's voyage log written into one giant book in the office. At first it's fine. Then more vessels join, more people want to read it, and everyone queues at the same desk.",
        "You could make <b>photocopies</b> for readers (replicas), split the book by <b>year</b> (partitioning), or give each group of vessels <b>its own book</b> in different offices (sharding).",
        "Each step adds power and complexity. Seniors climb the ladder one step at a time, and only when the numbers say so." ] },
      { t: "table", title: "The scaling ladder: try these in order", head: ["Step", "What", "Cost"], rows: [
        ["1", "Fix queries and add the right indexes (see DB Mastery)", "Cheapest, often a 10–1000× win"],
        ["2", "Cache hot reads (lessons 4–5)", "Low"],
        ["3", "Scale up: bigger DB server, faster disks", "Money, no code"],
        ["4", "Read replicas: send reads to copies", "Replication lag to handle"],
        ["5", "Partitioning: split big tables by time or key, on one server", "Moderate; great for logs and reports"],
        ["6", "Archive old data to cheaper storage", "Moderate"],
        ["7", "Sharding: split data across servers by a shard key", "High: cross-shard queries, rebalancing, operations"]] },
      { t: "text", title: "Replication lag and read-your-writes", text: [
        "Replicas copy the primary a few milliseconds to seconds later. A Chief Engineer closes a job, the screen reloads from a replica, and the job still looks open. That's <b>replication lag</b>.",
        "Fixes: read from the primary for a short time after a user writes, read from the primary for that user's own data, or return the updated record in the write response so the screen doesn't need to re-read. In MongoDB, <code>readPreference</code> and causal-consistency sessions control this." ] },
      { t: "text", title: "Choosing a shard key", text: [
        "A good shard key <b>spreads writes evenly</b> and lets <b>common queries go to one shard</b>.",
        "Shard by date: all of today's writes hit one shard (a hot shard). Shard by client: your biggest client overloads one shard. Shard by hashed vessel ID: writes spread evenly and \"everything for vessel X\" stays on one shard. Fleet-wide reports then need to query all shards (scatter-gather), which is OK for background jobs." ] },
      { t: "scenario", id: "sd6-c1", title: "Shard key for noon reports", prompt: "Noon reports are growing fast: 1,500 vessels, years of history. Most queries are \"reports for vessel X in date range\". Which shard key do you pick?", choices: [
        ["<code>report_date</code>", false, "Every new report lands on the newest shard: one hot shard takes all the writes."],
        ["<code>client_id</code>", false, "Uneven: a client with 400 vessels overloads one shard while a 5-vessel client's shard sits idle."],
        ["Hashed <code>vessel_id</code> (optionally combined with date)", true, "Writes spread evenly, and the most common query (one vessel, a date range) goes to a single shard."],
        ["A random UUID", false, "Spreads writes, but every \"vessel X\" query must ask every shard."]] },
      { t: "match", id: "sd6-m1", title: "Match the fix to the problem", prompt: "Which technique solves which problem?", pairs: [
        ["Reads overload the primary; writes are fine", "Read replicas"], ["One table holds 10 years of position pings", "Partition by month, archive old partitions"], ["A single query is slow", "Index or rewrite the query"], ["Writes exceed what the biggest server can take", "Sharding"], ["Same expensive dashboard query, 1,000 times a minute", "Cache or a summary table"]],
        explain: "Match the tool to the actual bottleneck. Sharding to fix a missing index is a very expensive mistake." },
      { t: "quiz", id: "sd6-x1", q: "After saving a form, users sometimes see their old data. Reads go to a replica. What's happening?", options: ["The write failed", "Replication lag: the replica hasn't caught up yet", "The cache is too big", "The index is missing"], answer: 1, explain: "Read-your-writes problem. Read from the primary right after a write, or return the saved record from the write call." },
      { t: "quiz", id: "sd6-x2", q: "When should you start sharding?", options: ["On day one, to be safe", "When indexes, caching, scale-up, replicas and partitioning are no longer enough for the measured load", "When the table passes 1 million rows", "When a new client signs"], answer: 1, explain: "A well-indexed Postgres, MySQL or MongoDB server handles hundreds of millions of rows. Sharding is powerful but costly; earn it with numbers." },
      { t: "points", items: ["Climb the ladder: queries → cache → scale up → replicas → partitions → archive → shards.", "Replicas bring replication lag: design for read-your-writes.", "Shard key: even writes, and common queries hit one shard. Avoid dates and uneven tenants alone."] },
      { t: "task", id: "sd6-tk", text: "Find your largest table or collection. How many rows/documents, growing how fast? Which ladder step does it need next, if any? Write it in 3 lines and share with your lead." }
    ] }
  ] },
/* ===================== UNIT 3 ===================== */
{ id: "u3", title: "Unit 3 · Async & reliability", name: "Queues, consistency and failure", blurb: "Message queues, delivery guarantees, consistency trade-offs, and designing for failure.", badge: "Steady Ship",
  lessons: [
  { id: "sd7", title: "Message queues", sub: "Absorb bursts, decouple services", minutes: 14, goal: "Know when to go async, and size consumers so a burst doesn't become an outage.",
    blocks: [
      { t: "story", title: "The ship's mailbag", text: [
        "Before email, a ship didn't phone the office for every piece of paperwork. Reports went into the <b>mailbag</b>, and the office processed them when they arrived, at its own pace.",
        "If 30 ships reach port on the same day, the office doesn't collapse. The pile gets taller for a while, and the clerks work through it.",
        "A message queue is that mailbag. The sender (<b>producer</b>) drops a message and moves on. The <b>broker</b> keeps it safe. Workers (<b>consumers</b>) process messages at the speed they can handle. Bursts become a queue, not an outage." ] },
      { t: "table", title: "Sync vs async", head: ["", "Synchronous call", "Through a queue"], rows: [
        ["The user waits for", "All the work", "Only the 'accepted' response"],
        ["If the worker is down", "The request fails", "Messages wait until it's back"],
        ["During a burst", "Overload, timeouts, errors", "Queue grows, then drains"],
        ["Coupling", "Caller must know and wait for the callee", "Producer doesn't care who consumes"],
        ["Cost", "Simple", "Another component; eventual results; must handle duplicates"]] },
      { t: "table", title: "Common brokers", head: ["Tool", "Style", "Fits"], rows: [
        ["RabbitMQ", "Classic queues, routing", "Work queues, task distribution"],
        ["Kafka / Azure Event Hubs", "Log/stream, replayable, partitioned", "High-volume events, analytics, many independent readers"],
        ["AWS SQS + SNS / Azure Service Bus", "Managed queues and topics", "Cloud-native apps, no broker to run"],
        ["BullMQ (on Redis)", "Job queue for Node.js", "Background jobs inside a Node app: emails, PDFs, retries"],
        ["MongoDB change streams", "React to DB changes", "Simple event triggers without a separate broker"]] },
      { t: "w", w: "queuesim", id: "sd7-w1", title: "Survive the reconnect burst", prompt: "Vessels send reports at about <b>80/s</b>. When a satellite outage ends, 30 vessels upload their backlog together: <b>600/s for 10 s</b>. Each worker processes <b>25 messages/s</b>. Goal: <b>use a queue, drop nothing, keep the longest wait under 30 s, with 8 workers or fewer</b>." },
      { t: "sort", id: "sd7-s1", title: "Sync or async?", prompt: "Should the user wait for this, or should it go through a queue?", buckets: ["Do it synchronously", "Put it on a queue"], short: ["Sync", "Queue"], items: [
        ["Check the user's password at login", 0, "The user needs the answer right now to continue."],
        ["Email the PO to the vendor after approval", 1, "The user doesn't need to wait for SMTP. Retry if the mail server is down."],
        ["Generate a 200-page monthly fleet PDF", 1, "Slow. Accept the request, build it in the background, notify when ready."],
        ["Check stock is available before issuing a spare part", 0, "The decision needs the exact answer now."],
        ["Recalculate fleet KPIs after a noon report arrives", 1, "Nobody is waiting on it; it can lag by seconds."],
        ["Push a notification to the superintendent's phone", 1, "Fire-and-forget with retries."],
        ["Validate a form field format", 0, "Instant, local, and the user needs the error message."]],
        explain: "Async when the user doesn't need the result to continue, the work is slow or flaky, or bursts are likely." },
      { t: "quiz", id: "sd7-x1", q: "Producers send 200 msg/s on average, and each consumer handles 25 msg/s. What's the minimum number of consumers to keep up long term?", options: ["4", "8", "10", "200"], answer: 1, explain: "200 ÷ 25 = 8. With exactly 8 the queue never shrinks after a burst, so in practice run some headroom (for example 10) or autoscale on queue length." },
      { t: "quiz", id: "sd7-x2", q: "Which metric is best for autoscaling queue consumers?", options: ["CPU of the API servers", "Queue length or the age of the oldest message", "Number of users logged in", "Disk space"], answer: 1, explain: "Queue length or oldest-message age measures exactly the backlog the workers are behind on." },
      { t: "points", items: ["Queues turn bursts into waiting time instead of errors.", "Consumers needed ≈ average rate ÷ rate per consumer, plus headroom.", "Watch queue length and oldest-message age; alert on them.", "Async adds eventual results and duplicates: next lesson."] },
      { t: "task", id: "sd7-tk", text: "Find one slow or flaky thing your API does inside a user request (sending email, calling a third party, generating a file). Sketch how it would work through a queue: message shape, who consumes it, how the user finds out it's done." }
    ] },
  { id: "sd8", title: "Delivery guarantees", sub: "Retries, idempotency, outbox", minutes: 14, goal: "Make consumers safe to retry, and never lose an event between the DB and the queue.",
    blocks: [
      { t: "story", title: "The report that arrived twice", text: [
        "A vessel sends its noon report. The shore saves it, but the acknowledgement is lost when the satellite link drops. The vessel, not knowing, sends it again.",
        "Did the shore just record two noon reports and double the fuel consumption in the CII emissions report? With a naïve design, yes.",
        "In distributed systems, <b>messages get duplicated, delayed and reordered</b>. You can't stop that. You design so that it doesn't matter." ] },
      { t: "table", title: "Delivery guarantees", head: ["Guarantee", "Meaning", "Reality"], rows: [
        ["At most once", "Sent once, never retried", "Messages can be lost. OK for unimportant metrics."],
        ["At least once", "Retried until acknowledged", "<b>The normal choice.</b> Duplicates will happen."],
        ["Exactly once", "Each message has effect exactly once", "Achieved in practice as <b>at least once + idempotent processing</b>."]] },
      { t: "code", title: "Idempotent consumer: processing twice has the same effect as once", before: "Give every message a stable ID created by the sender. Record it in the same transaction as the work, with a unique constraint.", code: "-- PostgreSQL\nCREATE TABLE processed_messages (\n  message_id uuid PRIMARY KEY,\n  processed_at timestamptz NOT NULL DEFAULT now()\n);\n\nBEGIN;\n  INSERT INTO processed_messages (message_id) VALUES ($1)\n    ON CONFLICT (message_id) DO NOTHING;\n  -- if 0 rows inserted: already processed, COMMIT and ack the message\n  INSERT INTO noon_reports (vessel_id, report_date, fuel_rob, ...)\n    VALUES ($2, $3, $4, ...);\nCOMMIT;\n-- ack the message only after COMMIT", lang: "sql", note: "Simpler still when the data has a natural key: a unique index on <code>(vessel_id, report_date)</code> plus an upsert makes the noon report itself idempotent." },
      { t: "text", title: "The dual-write problem and the outbox pattern", text: [
        "Your API saves a purchase order and then publishes <code>PurchaseOrderApproved</code> to the queue. If the process crashes between the two, the PO exists but nobody is told: the vendor never gets the email.",
        "<b>Outbox pattern:</b> in the <i>same database transaction</i> as the PO, insert a row into an <code>outbox</code> table. A separate relay reads the outbox and publishes to the broker, retrying until it succeeds, then marks the row sent. Because it's one transaction, you get both or neither." ],
        code: "BEGIN;\n  UPDATE purchase_orders SET status = 'APPROVED' WHERE id = $1;\n  INSERT INTO outbox (id, topic, payload)\n    VALUES (gen_random_uuid(), 'po.approved', jsonb_build_object('poId', $1));\nCOMMIT;\n-- relay (separate process): read unsent outbox rows -> publish -> mark sent", lang: "sql" },
      { t: "order", id: "sd8-o1", title: "Outbox flow", prompt: "Order what happens when a PO is approved using the outbox pattern.", steps: [
        "API starts a DB transaction",
        "Update the PO status and insert the outbox row",
        "Commit the transaction",
        "Relay picks up the unsent outbox row and publishes it to the broker",
        "Relay marks the row as sent",
        "Email consumer receives the event and processes it idempotently"],
        hint: "Everything that must happen together goes inside the one transaction. Publishing happens after.",
        explain: "If the relay crashes after publishing but before marking sent, it publishes again. That's why the consumer must be idempotent." },
      { t: "table", title: "Retries done right", head: ["Practice", "Why"], rows: [
        ["Exponential backoff + jitter (1 s, 2 s, 4 s… randomised)", "Doesn't hammer a struggling service; spreads retries out"],
        ["A maximum number of attempts", "Stops infinite loops"],
        ["Dead-letter queue (DLQ)", "Parks 'poison' messages that always fail, so they don't block the queue; alert on it"],
        ["Ordering per key", "Kafka partition or SQS FIFO group by <code>vessel_id</code> keeps one vessel's events in order"],
        ["Only retry safe (idempotent) operations", "Retrying a non-idempotent payment call can charge twice"]] },
      { t: "scenario", id: "sd8-c1", title: "Double payment", prompt: "A consumer calls the bank API to pay a vendor invoice. The bank call succeeds but the consumer crashes before acknowledging the message. The message is redelivered and the vendor is paid twice. Best fix?", choices: [
        ["Switch the queue to at-most-once delivery", false, "Now a crash could mean the vendor is never paid. Losing payments is worse."],
        ["Send an idempotency key (the invoice ID) with the bank call, and record processed invoices; skip if already paid", true, "Payment APIs (Stripe, most banks) support idempotency keys for exactly this. Duplicate deliveries become harmless."],
        ["Add a sleep before acknowledging", false, "Changes the timing, not the problem."]] },
      { t: "quiz", id: "sd8-x1", q: "What does \"exactly once\" usually mean in a real system?", options: ["The broker never duplicates anything", "At-least-once delivery plus idempotent processing", "At-most-once delivery", "Using Kafka"], answer: 1, explain: "Brokers can't promise exactly-once effects across your DB and external APIs. You get there by making duplicates harmless." },
      { t: "quiz", id: "sd8-x2", q: "Why not just publish to the queue right after the DB commit, in the API code?", options: ["It's slower", "If the process dies between commit and publish, the event is lost forever", "Queues don't accept that", "It's fine; no problem"], answer: 1, explain: "That's the dual-write problem. The outbox makes the event part of the same transaction." },
      { t: "points", items: ["Assume at-least-once: duplicates <b>will</b> happen.", "Idempotency: a stable message ID or natural key + a unique constraint.", "Outbox: save the event in the same transaction as the data.", "Backoff with jitter, a max number of attempts, and a dead-letter queue you actually watch."] },
      { t: "task", id: "sd8-tk", text: "Pick one consumer, webhook or background job in your system. What happens if it runs twice for the same input? If the answer is \"something bad\", write down the idempotency key you'd use." }
    ] },
  { id: "sd9", title: "Consistency trade-offs", sub: "CAP, PACELC, and what users see", minutes: 14, goal: "Choose the right consistency for each piece of data and handle offline conflicts on vessels.",
    blocks: [
      { t: "story", title: "Two people, one job, no satellite", text: [
        "The satellite link is down for two days. On board, the Second Engineer marks a maintenance job <i>done</i> and records the parts used. In the office, the superintendent, seeing it overdue, <i>postpones</i> it to next month.",
        "The link comes back. Which version wins? Both made sense at the time they were made.",
        "This is the heart of consistency trade-offs: when parts of the system can't talk to each other, you either <b>stop accepting changes</b> (consistent but unavailable) or <b>accept both and reconcile later</b> (available but temporarily inconsistent). Vessels at sea live in this world every day." ] },
      { t: "text", title: "CAP and PACELC in plain words", text: [
        "<b>CAP:</b> when there's a network <b>P</b>artition (nodes can't talk), a system must choose: <b>C</b>onsistency (refuse requests it can't confirm) or <b>A</b>vailability (answer anyway, possibly with old data, and fix it up later). Partitions happen, so the real choice is C or A <i>during a partition</i>.",
        "<b>PACELC</b> adds the everyday case: <b>E</b>lse, when the network is fine, you still trade <b>L</b>atency against <b>C</b>onsistency. Waiting for every replica to confirm is safer but slower.",
        "A vessel app that works offline has chosen <b>A</b>: it must accept work and reconcile later. A stock-issue screen in the office may choose <b>C</b>: better to show an error than to issue a part that isn't there." ] },
      { t: "table", title: "Consistency models, from strongest", head: ["Model", "What the user sees", "Example"], rows: [
        ["Strong (linearizable)", "Always the latest value", "Stock count when issuing parts; PO number uniqueness"],
        ["Read-your-writes", "You always see your own changes", "Chief Engineer closes a job and sees it closed"],
        ["Monotonic reads", "Never goes 'back in time'", "A refreshed list never shows an older state"],
        ["Causal", "Effects appear after their causes", "A reply never appears before the message it answers"],
        ["Eventual", "Everyone converges, given time", "Fleet dashboard counts, analytics, notifications badge"]] },
      { t: "sort", id: "sd9-s1", title: "How consistent must it be?", prompt: "Sort each piece of data.", buckets: ["Needs strong consistency", "Eventual is fine"], short: ["Strong", "Eventual"], items: [
        ["Remaining stock of a spare part at the moment of issuing", 0, "Two people issuing the last part must not both succeed."],
        ["Requisition approval limits per approver", 0, "Approving above your limit because of stale data is a control failure."],
        ["Total vessels per client on a dashboard", 1, "A few seconds or minutes old is fine."],
        ["Unique PO numbers", 0, "Duplicates break accounting and vendor communication."],
        ["Fleet map positions", 1, "They're minutes old by nature (pings every 15 min)."],
        ["Unread notification count", 1, "Nobody is harmed if it's briefly off."],
        ["Crew certificate expiry report", 1, "Generated daily; seconds of lag don't matter."]],
        explain: "Strong consistency is expensive (locks, coordination, unavailability during partitions). Spend it only where a wrong answer causes real harm." },
      { t: "table", title: "Resolving conflicts after offline edits", head: ["Strategy", "How", "Watch out"], rows: [
        ["Last write wins (LWW)", "Latest timestamp wins", "Silently loses work; ship and shore clocks differ"],
        ["Version numbers / optimistic locking", "Reject an update if the version changed since you read it", "Needs a UI to show and resolve the conflict"],
        ["Field-level merge", "Merge changes to different fields", "Same-field edits still conflict"],
        ["Ownership rules", "Each field or state has an owner: vessel owns 'done + parts used', office owns 'due date'", "Needs agreement with the business. Often the best answer."],
        ["Append-only events / CRDTs", "Store actions, not final states; merge mathematically", "More complex; great for counters, logs, sets"]] },
      { t: "scenario", id: "sd9-c1", title: "Back to the opening story", prompt: "The vessel marked the job <i>done</i> offline; the office <i>postponed</i> it. They sync. What should the system do?", choices: [
        ["Last write wins: whichever has the later timestamp", false, "Ship clocks drift, and either answer silently throws away real information."],
        ["Apply domain rules: 'done' from the vessel (it physically happened) wins over a postponement, keep both actions in history, and notify the superintendent", true, "Model what really happened in the business. Physical facts from the vessel beat planning changes, and nothing is silently lost."],
        ["Reject the vessel's sync until someone fixes it manually", false, "Blocks the crew's other work and creates a support ticket for every conflict."]] },
      { t: "quiz", id: "sd9-x1", q: "During a network partition, a system that keeps answering requests with possibly old data has chosen…", options: ["Consistency", "Availability", "Partition tolerance off", "Both C and A"], answer: 1, explain: "Answering anyway = availability. Refusing until it can confirm the latest data = consistency." },
      { t: "quiz", id: "sd9-x2", q: "Why is 'last write wins' risky between vessel and shore?", options: ["It's too slow", "Clocks on ship and shore differ, and it silently discards one side's work", "Databases don't support it", "It uses too much bandwidth"], answer: 1, explain: "Prefer version checks, ownership rules or event histories, so conflicts are either impossible or visible." },
      { t: "points", items: ["During a partition you choose: refuse (C) or accept and reconcile (A). Offline vessels choose A.", "Use strong consistency only where wrong answers cause real harm.", "Design conflict rules with the business: ownership by field or state is often the cleanest.", "Never lose data silently; keep history."] },
      { t: "task", id: "sd9-tk", text: "Pick one entity that is edited both on board and in the office. List its fields and decide, with a domain expert, who owns each one and what happens on conflict." }
    ] },
  { id: "sd10", title: "Designing for failure", sub: "Timeouts, breakers, observability", minutes: 13, goal: "Stop one slow dependency from taking everything down, and know when something is wrong before users tell you.",
    blocks: [
      { t: "story", title: "Watertight compartments", text: [
        "Ships are built with <b>watertight compartments</b>. If the hull is breached, one compartment floods, the doors close, and the ship stays afloat.",
        "Software needs the same idea. In one real-world pattern, a third-party exchange-rate API becomes slow. Every request waits 60 s for it, the Node event loop fills with waiting calls, database connections run out, and the <i>whole</i> procurement module goes down because of one optional field.",
        "Designing for failure means assuming every dependency will be slow or down at some point, and deciding in advance what happens then." ] },
      { t: "table", title: "Resilience patterns", head: ["Pattern", "What it does"], rows: [
        ["Timeout", "Never wait forever. Every HTTP call, DB query and queue call gets a deadline."],
        ["Retry with backoff + jitter", "Retries transient failures, spaced out. Only for idempotent operations."],
        ["Circuit breaker", "After repeated failures, stop calling the dependency for a while and fail fast or use a fallback."],
        ["Fallback / graceful degradation", "Show cached exchange rates with a 'last updated' note instead of failing the page."],
        ["Bulkhead", "Separate connection pools or workers per dependency so one can't starve the others."],
        ["Rate limiting (token bucket)", "Protects your API from a misbehaving client or a retry storm."],
        ["Health checks + auto-restart", "Unhealthy instances are removed and replaced automatically."]] },
      { t: "match", id: "sd10-m1", title: "Pick the pattern", prompt: "Match each problem to the pattern that addresses it.", pairs: [
        ["A vendor API sometimes hangs for 2 minutes", "Timeout"], ["The vendor API is down for an hour; every call still waits and fails", "Circuit breaker"], ["Report exports use all DB connections, so logins fail", "Bulkhead (separate pool)"], ["One client's integration script sends 5,000 requests a second", "Rate limiting"], ["Weather service is down, but the noon report screen should still work", "Fallback / graceful degradation"]],
        explain: "Timeouts first, always. The others build on them." },
      { t: "text", title: "Observability: knowing before users call", text: [
        "<b>Logs</b> tell you what happened in one request. <b>Metrics</b> tell you how the system is doing overall. <b>Traces</b> follow one request across services. Use all three, with a <b>correlation ID</b> passed through every call and message.",
        "For each service track <b>RED</b>: Rate (requests/s), Errors (failure %), Duration (p50, p95, p99 latency). For queues: length and oldest-message age.",
        "<b>SLI</b> is what you measure (\"% of requests under 500 ms\"), <b>SLO</b> is the target (\"99.5% over 30 days\"), and the <b>error budget</b> is the allowed failure (0.5%). When the budget is used up, reliability work comes before features." ] },
      { t: "table", title: "What 'nines' really mean", head: ["Availability", "Downtime per month", "Per year"], rows: [
        ["99%", "~7.3 hours", "~3.65 days"], ["99.9%", "~43 minutes", "~8.8 hours"], ["99.95%", "~22 minutes", "~4.4 hours"], ["99.99%", "~4.3 minutes", "~53 minutes"]] },
      { t: "scenario", id: "sd10-c1", title: "The exchange-rate outage", prompt: "Back to the story: the exchange-rate API hangs and takes down procurement. What's the best combination of fixes?", choices: [
        ["Increase the server's memory", false, "The calls still pile up; you just die a bit later."],
        ["A 2 s timeout, a circuit breaker around the call, and a fallback to the last cached rate shown with a 'rates as of…' label", true, "The page stays up, users see a clear note, and the broken dependency can't pull the module down."],
        ["Retry the call 5 times immediately", false, "Retrying instantly multiplies the load on a struggling service and makes the pile-up worse."]] },
      { t: "quiz", id: "sd10-x1", q: "Your SLO is 99.9% monthly availability. Roughly how much downtime can you have in a month?", options: ["~4 minutes", "~43 minutes", "~7 hours", "~3 days"], answer: 1, explain: "0.1% of ~43,800 minutes in a month ≈ 43 minutes. That includes deploys, so zero-downtime deploys matter." },
      { t: "quiz", id: "sd10-x2", q: "Which should you add first to a service with no resilience at all?", options: ["A service mesh", "Timeouts on every outgoing call", "Chaos engineering", "Multi-region failover"], answer: 1, explain: "Timeouts are cheap and prevent the most common cascade. Without them, every other pattern struggles." },
      { t: "points", items: ["Every outgoing call gets a timeout.", "Retries: backoff + jitter, idempotent only, limited.", "Breakers and fallbacks keep optional features from killing core ones.", "Measure RED + queue age, set SLOs, alert on symptoms users feel."] },
      { t: "task", id: "sd10-tk", text: "List every external call one of your services makes (DB, Redis, other services, third parties). Note the current timeout for each. Any with no timeout? Fix the worst one this week." }
    ] }
  ] },
/* ===================== UNIT 4 ===================== */
{ id: "u4", title: "Unit 4 · Capstone", name: "Design a fleet module end to end", blurb: "Ship–shore noon report sync for 1,500 vessels: requirements, design, failure modes, design doc.", badge: "Chief Architect",
  lessons: [
  { id: "sd11", title: "Capstone 1: requirements & estimates", sub: "Ship–shore noon report sync", minutes: 15, goal: "Turn a business brief into clear requirements, numbers, an API and a data model.",
    blocks: [
      { t: "story", tag: "The brief", title: "Noon reports for 1,500 vessels", text: [
        "The product team wants a new <b>Noon Report & Fleet Position</b> module. Every day at noon (ship's time), each vessel submits a report: position, speed, distance, fuel remaining on board (ROB) by fuel type, weather and remarks.",
        "Vessels also send a <b>position ping every 15 minutes</b>. Shore users (superintendents, operations, charterers' portals) want a live fleet map, fuel anomaly alerts, and monthly emissions (CII) reports.",
        "The catch: vessels connect over <b>satellite</b>. Links drop for hours or days, bandwidth costs money per MB, and round trips can be 600 ms. Today there are 1,500 vessels across 40 client companies; the business expects 4,000 within three years." ] },
      { t: "points", title: "Requirements we agreed with the business", items: [
        "<b>F1</b> Crew fill in and submit the noon report on board, online or offline.",
        "<b>F2</b> Shore users see each vessel's latest report and history; superintendents can add comments and request corrections.",
        "<b>F3</b> Live fleet map with the latest position per vessel.",
        "<b>F4</b> Alerts when fuel consumption is abnormal; monthly emissions report per vessel.",
        "<b>N1</b> Vessel app works fully offline for at least 14 days.",
        "<b>N2</b> No submitted report is ever lost or double-counted.",
        "<b>N3</b> Reports visible on shore within 5 minutes of the vessel being online.",
        "<b>N4</b> Fleet map loads in under 2 s; tenants are strictly isolated.",
        "<b>N5</b> Minimise satellite data: small, compressed, batched uploads.",
        "<b>N6</b> Keep data 7 years (regulatory)." ] },
      { t: "w", w: "estimator", id: "sd11-w1", title: "Size the position-ping stream", prompt: "Plan for growth: <b>4,000 vessels</b>, one ping every 15 minutes (<b>96 per day</b>), about <b>0.5 KB</b> each. When vessels reconnect after an outage they upload backlogs, so plan for a <b>20×</b> peak. Keep <b>7 years</b>.",
        target: { items: 4000, perDay: 96, kb: 0.5, peak: 20, years: 7 } },
      { t: "text", title: "What the numbers tell us", text: [
        "About 4.4 writes/s on average and ~90/s at peak: small. One API instance could cope; we run at least two for availability.",
        "~190 MB/day and roughly 0.5 TB over 7 years before indexes: that's a <b>time-series</b> workload. Partition by month and archive old partitions; keep only the latest position per vessel in a small, hot table or cache for the map.",
        "The real challenges aren't throughput: they're <b>offline sync, duplicates, bursts after reconnect, tenant isolation, and bandwidth</b>. That's where the design effort goes." ] },
      { t: "code", title: "API sketch (vessel → shore)", before: "Few, batched, idempotent calls, because each satellite round trip is expensive.", code: "POST /v1/sync/batches            (gzip, auth: per-vessel certificate or token)\n{\n  \"batchId\": \"b6c1…\",              // client-generated UUID: retry-safe\n  \"vesselId\": \"IMO9876543\",\n  \"items\": [\n    { \"type\": \"noon_report\", \"id\": \"nr-2026-11-20\", \"version\": 1, \"data\": { … } },\n    { \"type\": \"position\", \"id\": \"p-…\", \"ts\": \"2026-11-20T06:15:00Z\", \"lat\": …, \"lon\": … }\n  ]\n}\n-> 202 Accepted  { \"accepted\": [\"nr-2026-11-20\", …], \"serverCursor\": \"c-8812\" }\n\nGET /v1/sync/changes?since=c-8812  (shore → vessel: comments, correction requests, master data)", lang: "http" },
      { t: "code", title: "Data model sketch (PostgreSQL)", code: "-- one row per vessel per report day: the natural key makes resubmits idempotent\nCREATE TABLE noon_reports (\n  tenant_id     uuid        NOT NULL,\n  vessel_id     text        NOT NULL,\n  report_date   date        NOT NULL,\n  version       int         NOT NULL,\n  submitted_at  timestamptz NOT NULL,\n  data          jsonb       NOT NULL,     -- position, speed, ROB per fuel, weather\n  PRIMARY KEY (tenant_id, vessel_id, report_date)\n);\n\n-- high-volume, time-series: partitioned by month\nCREATE TABLE positions (\n  tenant_id uuid, vessel_id text, ts timestamptz, lat numeric, lon numeric,\n  PRIMARY KEY (tenant_id, vessel_id, ts)\n) PARTITION BY RANGE (ts);\n\n-- tiny hot table for the fleet map (or a Redis hash)\nCREATE TABLE vessel_latest_position (\n  tenant_id uuid, vessel_id text PRIMARY KEY, ts timestamptz, lat numeric, lon numeric\n);", lang: "sql", note: "MongoDB alternative: a <code>noonReports</code> collection with a unique index on <code>{tenantId, vesselId, reportDate}</code>, and a time-series collection for positions." },
      { t: "order", id: "sd11-o1", title: "The life of a noon report", prompt: "Order the journey of one report from the bridge to the dashboard.", steps: [
        "Officer submits the report; the vessel app saves it locally with an ID and status 'pending'",
        "The sync agent batches pending items and compresses them",
        "When the link is up, it POSTs the batch with its batchId",
        "Shore ingest API authenticates the vessel, checks the tenant, stores the batch and returns 202",
        "Ingest publishes events to a queue (keyed by vesselId)",
        "Consumers upsert the report idempotently and update the latest position",
        "Analytics and alert consumers process it; dashboards read the updated data"],
        hint: "Nothing on shore can happen until the vessel has stored it locally and the link is up.",
        explain: "Notice the vessel only waits for the fast 'accepted' step. Everything heavy happens behind the queue." },
      { t: "quiz", id: "sd11-x1", q: "Why does the vessel generate the report ID and batchId, not the server?", options: ["Servers can't create UUIDs", "So a retried upload after a lost acknowledgement is recognised as the same data, not new data", "To save database space", "Because of GDPR"], answer: 1, explain: "Client-generated IDs make uploads idempotent across retries and lost acks. That's how N2 ('never lost or double-counted') is met." },
      { t: "quiz", id: "sd11-x2", q: "The estimate shows ~90 writes/s at peak. What should the design focus on?", options: ["Sharding from day one", "Offline sync, idempotency, burst handling, tenant isolation and time-series storage", "A faster programming language", "More frontend frameworks"], answer: 1, explain: "The numbers rule out throughput as the main problem. Spend the complexity budget on correctness and the satellite reality." },
      { t: "task", id: "sd11-tk", text: "Redo this lesson for a module you own: write the brief in 3 sentences, 4 functional and 5 non-functional requirements with numbers, an estimate, and a first API sketch. Keep it; you'll use it in lesson 13." }
    ] },
  { id: "sd12", title: "Capstone 2: the high-level design", sub: "Boxes, arrows, and why", minutes: 16, goal: "Make and defend the key design decisions for the noon report module.",
    blocks: [
      { t: "code", title: "The architecture", before: "Read it from left to right: vessel, satellite, shore front door, queue, consumers, stores, users.", code: "  VESSEL (offline-first)                SHORE (cloud)\n  ┌──────────────────────┐              ┌───────────────┐    ┌──────────────┐\n  │ Vessel app + local DB│  satellite   │ API gateway   │───▶│ Ingest API   │\n  │ outbox: pending items│─(gzip batch)▶│ auth, tenant, │    │ stateless,   │\n  │                      │◀─(changes)───│ rate limits   │    │ 2+ copies    │\n  └──────────────────────┘              └───────────────┘    └──────┬───────┘\n                                                                    │ events keyed by vesselId\n                                                             ┌──────▼───────┐\n                                                             │ Message queue│──▶ DLQ + alerts\n                                                             └──┬────┬────┬─┘\n                    ┌───────────────────────────────────────────┘    │    └───────────┐\n             ┌──────▼───────┐                                ┌───────▼──────┐  ┌──────▼───────┐\n             │ Report store │ upsert, idempotent             │ Alerts       │  │ Analytics /  │\n             │ consumer     │                                │ consumer     │  │ emissions    │\n             └──────┬───────┘                                └───────┬──────┘  └──────────────┘\n                    │                                                │ push / email\n   ┌────────────────▼────────┐                                       ▼ superintendents\n   │ PostgreSQL: reports,    │\n   │ positions (partitioned) │── latest position ──▶ Redis ──▶ Fleet map API ──▶ Angular / mobile\n   └─────────────────────────┘", lang: "diagram" },
      { t: "w", w: "designer", id: "sd12-w1", title: "Make the key decisions", prompt: "For each decision, pick the option you'd defend in a design review, then check.", decisions: [
        { q: "How does the vessel upload data?", opts: [
          ["One REST call per field change, as it happens", false, "Chatty: hundreds of 600 ms round trips and lots of satellite overhead. Breaks when offline."],
          ["Local outbox on board; compressed, batched, idempotent uploads when the link is up", true, "Works offline, minimises round trips and bytes, and retries safely."],
          ["Email a CSV every evening", false, "No validation, no idempotency, no near-real-time map."]] },
        { q: "What does the ingest API do with a batch?", opts: [
          ["Validate auth and shape, store the raw batch durably, publish events, return 202", true, "Fast acknowledgement over the satellite link; heavy work is moved behind the queue."],
          ["Run every calculation and alert before replying", false, "The vessel waits on a slow link, and a burst after an outage overloads the API."],
          ["Write directly to five different databases", false, "Dual writes: partial failures leave data inconsistent."]] },
        { q: "How are duplicates prevented?", opts: [
          ["Hope the network doesn't duplicate", false, "Lost acknowledgements guarantee duplicates eventually."],
          ["Natural keys (tenant, vessel, report date) + client IDs, with upserts and unique constraints", true, "Retries and redeliveries become harmless."],
          ["Dedupe manually in a weekly report", false, "Wrong numbers would already have reached emissions reports and alerts."]] },
        { q: "How do events keep per-vessel order?", opts: [
          ["Queue partitions / message groups keyed by vesselId", true, "Events for one vessel are processed in order; different vessels still run in parallel."],
          ["A single consumer for everything", false, "Ordered, but no parallelism or redundancy."],
          ["Order doesn't matter", false, "A correction processed before the original report would be overwritten."]] },
        { q: "How does the fleet map stay fast?", opts: [
          ["Query MAX(ts) per vessel over the positions table on each load", false, "Scans a fast-growing time-series table on every map open."],
          ["Keep the latest position per vessel in a small table/Redis, updated by the consumer, cached per tenant", true, "Tiny, hot data; one cheap read per map load, tenant-scoped."],
          ["Load all positions in the browser and filter there", false, "Megabytes per user and a tenant isolation risk."]] },
        { q: "How do you handle a shore edit and vessel edit on the same report?", opts: [
          ["Last write wins by timestamp", false, "Ship and shore clocks differ; work is silently lost."],
          ["Vessel owns the report contents; shore adds comments or correction requests that sync back; versions are checked", true, "Clear ownership: no silent overwrites, and the crew corrects their own data."],
          ["Lock the report on shore while the vessel is offline", false, "The vessel may be offline for days, so locks would block everyone."]] },
        { q: "Where do monthly emissions (CII) numbers come from?", opts: [
          ["Calculated live in the browser", false, "Slow, inconsistent between users, and hard to audit."],
          ["An analytics consumer builds monthly aggregates; reports read the aggregates and keep an audit trail", true, "Computed once, consistent, auditable, cheap to read."],
          ["Copied by hand into a spreadsheet", false, "Error-prone and not repeatable."]] }] },
      { t: "scenario", id: "sd12-c1", title: "The 3-day outage", prompt: "Twelve vessels in the same region lose satellite for 3 days and then reconnect within the same hour, each with ~300 pings and 3 reports. What does your design do?", choices: [
        ["The ingest API acknowledges batches quickly, the queue absorbs the burst, consumers drain it within minutes, and alerts are suppressed for data older than 6 hours", true, "That's the design working as intended. Note the extra detail: don't flood superintendents with three-day-old fuel alerts."],
        ["The API processes everything synchronously and times out, so vessels retry forever", false, "That's the failure the queue exists to prevent."],
        ["Drop data older than 24 hours", false, "Violates N2: never lose a submitted report."]] },
      { t: "points", title: "Trade-offs we chose (say them out loud in reviews)", items: [
        "<b>Availability over consistency on board:</b> the vessel always accepts input; shore is eventually consistent (minutes).",
        "<b>A queue + async processing:</b> more components, but bursts and slow consumers don't hurt vessels.",
        "<b>PostgreSQL with partitioning</b> rather than a specialised time-series DB: one fewer system for the team to run, good enough for the numbers.",
        "<b>A modular monolith</b> for the consumers at first: separate modules, one deployable, split later if a part needs to scale on its own." ] },
      { t: "quiz", id: "sd12-x1", q: "Why return 202 Accepted from ingest instead of 200 with full results?", options: ["202 is faster to type", "The work continues asynchronously; the vessel only needs to know the data is safely stored", "Browsers prefer 202", "It hides errors"], answer: 1, explain: "202 says 'stored durably, processing later'. Validation errors in the batch shape still return 4xx immediately." },
      { t: "task", id: "sd12-tk", text: "Draw the high-level design for your own module from lesson 11 (boxes and arrows, in any tool). For each arrow, write: sync or async? What happens if the box it points to is down?" }
    ] },
  { id: "sd13", title: "Capstone 3: failure modes & the design doc", sub: "Think and act like a lead", minutes: 14, goal: "Find failure modes before production, write a design doc, and run a good design review.",
    blocks: [
      { t: "table", title: "Failure mode review for the noon report module", head: ["What fails", "Impact", "Mitigation"], rows: [
        ["Satellite link down for days", "No uploads", "Local outbox; batches resume; backlog handled by the queue"],
        ["Ingest API instance crashes", "Some uploads fail", "2+ instances behind the load balancer; vessel retries with the same batchId"],
        ["Queue broker down", "Events can't be published", "Raw batch already stored; outbox relay republishes when it's back"],
        ["Consumer bug corrupts reports", "Wrong data on dashboards", "Raw batches kept; fix and replay; DLQ for poison messages"],
        ["Redis down", "Fleet map slower", "Fall back to the latest-position table; Redis is a cache, not the source of truth"],
        ["One client floods the API", "Others slow down", "Per-tenant rate limits at the gateway"],
        ["Bad deploy", "Errors spike", "Feature flags, canary release, quick rollback, alert on error rate"]] },
      { t: "text", title: "The design doc template", text: [
        "A design doc is how seniors and leads scale their thinking: it lets others review the idea before code is written, and it explains <i>why</i> to the people who maintain it later. Keep it short: 2–6 pages." ],
        code: "1. Context & problem      - why now, who is affected\n2. Goals and non-goals    - what we will NOT do is as important\n3. Requirements           - functional + non-functional, with numbers\n4. Estimates              - load, data size, growth\n5. Proposed design        - diagram, API, data model, key flows\n6. Alternatives considered - and why they lost\n7. Trade-offs & risks     - what we're accepting, failure modes\n8. Rollout & migration    - flags, pilots, backfill, rollback plan\n9. Observability          - metrics, alerts, SLOs\n10. Open questions        - what reviewers should weigh in on", lang: "text",
        after: ["For smaller decisions, write an <b>ADR</b> (Architecture Decision Record): one page with Context, Decision, Consequences. Store ADRs in the repo so the history of <i>why</i> lives next to the code."] },
      { t: "order", id: "sd13-o1", title: "Roll it out safely", prompt: "Order a safe rollout for the new noon report module.", steps: [
        "Ship behind a feature flag, turned off",
        "Pilot with 5 vessels of one friendly client, with old and new running side by side",
        "Compare results and fix gaps; watch error rate and queue age",
        "Enable for 10% of vessels, then 50%",
        "Enable for everyone and migrate historical data",
        "Remove the old path and the flag"],
        hint: "Start small and reversible; remove the old path last.",
        explain: "Every step can be undone, and you learn from real vessels before the whole fleet depends on it." },
      { t: "scenario", id: "sd13-c1", title: "Reviewing a teammate's design", prompt: "A developer on a team of four proposes splitting a new module into 8 microservices, each with its own database, plus Kafka and Kubernetes. Traffic estimate: 20 requests/s. What's the senior response?", choices: [
        ["Approve: microservices are best practice", false, "Eight services for four people means more time on deployment, networking and debugging than on features."],
        ["Reject it in the meeting and move on", false, "You lose a learning moment and probably a motivated engineer."],
        ["Ask what problem each service boundary solves, compare with a modular monolith plus a queue, and agree the signals that would justify splitting later", true, "You coach with questions, tie the design to the numbers and the team's size, and leave a clear path to evolve."]] },
      { t: "sort", id: "sd13-s1", title: "Junior habit or senior habit?", prompt: "Sort these design behaviours.", buckets: ["Junior habit", "Senior / lead habit"], short: ["Junior", "Senior"], items: [
        ["Starts with the technology choice", 0, "Seniors start with requirements and numbers."],
        ["Writes down non-goals", 1, "Non-goals stop scope creep and endless debates."],
        ["Asks 'what happens when this fails?' for every arrow", 1, "Failure thinking is the core senior skill."],
        ["Picks the newest tool to learn it on the job", 0, "Production isn't the place to learn a new database."],
        ["Lists alternatives and why they lost", 1, "Shows the decision was made, not defaulted."],
        ["Designs for 100× growth that nobody expects", 0, "Design for ~10× expected growth, and make the next step possible."],
        ["Plans rollout, monitoring and rollback", 1, "A design isn't done until it's safely in production."]],
        explain: "Notice that none of the senior habits are about knowing more tools. They're about questions, trade-offs and communication." },
      { t: "quiz", id: "sd13-x1", q: "What's the main purpose of the 'Alternatives considered' section?", options: ["To make the doc longer", "To show the trade-offs and why the chosen design wins, so reviewers don't relitigate it later", "To list tools you like", "Legal compliance"], answer: 1, explain: "It turns opinions into a recorded decision. Future readers learn why, not just what." },
      { t: "quiz", id: "sd13-x2", q: "How much growth should a design usually plan for?", options: ["Exactly today's load", "Around 10× the expected load, with a clear path for the next step", "1,000×, just in case", "Growth doesn't matter"], answer: 1, explain: "10× gives breathing room without paying for complexity you may never need." },
      { t: "points", items: ["Do a failure-mode review: every box, every arrow.", "Write a short design doc before big work; an ADR for smaller decisions.", "Roll out behind flags, pilot small, keep rollback easy.", "Review designs by asking questions tied to numbers and team size."] },
      { t: "task", id: "sd13-tk", text: "Turn your lessons 11–12 work into a 2–4 page design doc using the template. Ask two colleagues to review it, and note which questions you hadn't thought of." }
    ] }
  ] },
/* ======================= UNIT 5 ======================= */
{ id: "u5", title: "Unit 5 · Real-world architecture", name: "Design for the hardest fleet problems", blurb: "Offline sync, API versioning, multi-tenancy, service boundaries, real-time, safe releases.", badge: "Fleet Architect",
  lessons: [
  { id: "sd14", title: "Offline-first mobile sync", sub: "Ships without internet for days", minutes: 16, goal: "Design sync that never loses data and handles conflicts on purpose.",
    blocks: [
      { t: "story", title: "Five days without signal", text: [
        "A vessel crosses the Indian Ocean with no reliable internet for five days. The chief engineer closes three maintenance jobs and records spare parts used. Meanwhile, the office in Mumbai reassigns one of those same jobs and changes its due date.",
        "When the ship reconnects, both sides have changed the same data. A naive app either <b>loses the crew's work</b> or <b>overwrites the office's changes</b>, and nobody notices until an audit.",
        "Offline-first design means the app works fully without the network, keeps a list of changes to send, and handles conflicts <b>on purpose</b>, with rules you chose, not by accident." ] },
      { t: "table", title: "The building blocks", head: ["Piece", "What it does", "Example"], rows: [
        ["Local database", "The app reads and writes here first, so it works offline", "Room (Android), Core Data / SQLite (iOS)"],
        ["Outbox (sync queue)", "Every change is also saved as an operation to send later", "<code>{ opId, entity, id, change, baseVersion }</code>"],
        ["Client-generated IDs", "New records get a UUID on the device, so they don't need the server to exist", "<code>crypto.randomUUID()</code>, <code>UUID.randomUUID()</code>"],
        ["Idempotent server apply", "The same operation sent twice has the same effect as once", "Store processed <code>opId</code>s with a unique constraint"],
        ["Versions / sequence numbers", "The server stamps each change, so clients can ask \"what changed since 1042?\"", "A <code>row_version</code> or global change sequence"],
        ["Pull cursor", "The device remembers the last change it received", "<code>GET /sync/changes?since=1042</code>"]] },
      { t: "order", id: "sd14-o1", title: "One sync cycle", prompt: "Put the steps of a sync cycle in order.", steps: ["Crew changes data: write to the local DB and add an operation to the outbox", "When online: push outbox operations (each with its opId and the version it was based on)", "Server applies each operation idempotently, detects conflicts, and assigns new versions", "Device pulls all changes since its last cursor", "Device resolves anything flagged as a conflict (by rule, or by asking the user)", "Device saves the new cursor and clears the sent operations"], hint: "Push your changes, then pull everyone else's.", explain: "If the connection drops at any step, the next cycle simply repeats: opIds make pushes safe to retry, and the cursor makes pulls safe to retry." },
      { t: "match", id: "sd14-m1", title: "Pick the conflict strategy", prompt: "Different data needs different conflict rules. Match each case to the best strategy.", pairs: [
        ["Noon reports (one per vessel per day, written only by the ship)", "No conflict possible: append-only with a unique (vessel, date) key"],
        ["Spare parts used, recorded on ship and in the office", "Send changes as deltas (−2), not absolute values (qty = 5)"],
        ["Job status: ship says DONE, office says REASSIGNED", "Business rule / state machine decides (e.g. DONE can't be undone silently)"],
        ["Free-text remarks edited on both sides", "Keep both versions and ask a person to merge"],
        ["Crew member's phone number", "Last write wins, using server order, not device clocks"]],
        explain: "There's no single \"conflict resolution\". Pick a rule per kind of data, and write it in the design doc." },
      { t: "scenario", id: "sd14-c1", title: "The clock that lied", prompt: "You use \"last write wins\" based on the timestamp from the device. A tablet onboard has its clock set 3 days in the future. What happens, and what's the fix?", choices: [
        ["Nothing: device clocks are always correct", false, "Ship devices drift, are set to local time, or are simply wrong. Their edits would win every conflict for 3 days."],
        ["Its edits always win. Use server-assigned versions (or a hybrid logical clock) instead of device time to order changes", true, "The server decides the order. Use device time only for display (\"edited at 14:02 ship time\")."],
        ["Ask crew to check their clocks weekly", false, "Good habit, but your data correctness shouldn't depend on it."]] },
      { t: "quiz", id: "sd14-x1", q: "Why should new records get IDs on the device instead of from the server?", options: ["UUIDs look nicer", "So records can be created and linked offline, and a retried upload doesn't create duplicates", "Servers can't generate IDs", "It's required by SQLite"], answer: 1, explain: "Offline the server isn't reachable, and the same ID on retry lets the server recognise the record it already has." },
      { t: "quiz", id: "sd14-x2", q: "A ship reconnects after 5 days with 3,000 queued operations over a slow satellite link. Good design?", options: ["Send all 3,000 in one huge request", "Send in small batches, resume where it stopped, compress, and sync the most important data first", "Discard old operations", "Wait for a port with Wi-Fi"], answer: 1, explain: "Satellite links drop mid-transfer. Small, resumable, idempotent batches always make progress." },
      { t: "points", items: ["Local DB first, outbox for changes, client UUIDs, idempotent server.", "Push with opIds, pull with a cursor: both safe to retry.", "Choose a conflict rule per data type; order by server versions, not device clocks.", "Batch, compress and prioritise for slow links."] },
      { t: "task", id: "sd14-t", text: "Pick one screen in your mobile app that writes data. Write down: what happens if it's offline, what happens if the same record changed in the office, and which conflict rule fits." }
    ] },
  { id: "sd15", title: "API design for long-lived clients", sub: "Versioning, pagination, idempotency", minutes: 14, goal: "Design APIs that old mobile apps can keep using for months.",
    blocks: [
      { t: "story", title: "Apps that update twice a year", text: [
        "A web app updates the moment you deploy. A mobile app on a ship might update twice a year, whenever the vessel gets good internet and someone taps \"Update\".",
        "So your API must keep working for <b>every app version still in the field</b>. Every API change is either <b>additive</b> (safe) or <b>breaking</b> (needs a new version and a migration plan)." ] },
      { t: "sort", id: "sd15-s1", title: "Safe or breaking?", prompt: "Sort these API changes.", buckets: ["Safe (additive)", "Breaking"], short: ["Safe", "Breaking"], items: [
        ["Add a new optional field to a response", 0, "Old clients ignore fields they don't know."],
        ["Rename <code>vesselName</code> to <code>name</code>", 1, "Old apps read vesselName and get nothing."],
        ["Add a new endpoint", 0, "Nobody old calls it."],
        ["Make an optional request field required", 1, "Old apps don't send it, so their requests start failing."],
        ["Change a field from number to string", 1, "Old parsers break or misbehave."],
        ["Add a new value to an enum the app switches on", 1, "Subtle! Old apps may crash or show nothing for an unknown value. Design clients to tolerate unknown values from day one."],
        ["Accept an extra optional query parameter", 0, "Old clients just don't send it."]],
        explain: "Rule of thumb: <b>add, never rename or remove in place.</b> To remove, deprecate, measure usage per app version, then remove when nobody calls it." },
      { t: "table", title: "REST, GraphQL or gRPC?", head: ["Style", "Good for", "Watch out"], rows: [
        ["REST + JSON", "Most business APIs; caching; easy to debug", "Many round trips for complex screens; over-fetching"],
        ["GraphQL", "Mobile/web screens that need data from many places in one request", "Caching, authorisation per field, expensive queries need limits"],
        ["gRPC", "Fast service-to-service calls with strict contracts", "Not browser-friendly without a proxy; harder to debug"]] },
      { t: "code", title: "Four habits of a well-behaved API", code: "# 1. Version in the URL (or a header), and keep old versions running\nGET /api/v2/vessels/42\n\n# 2. Cursor pagination: stable under inserts, fast at any depth\nGET /api/v2/voyages?limit=50&cursor=eyJkIjoiMjAyNS0wMy0xNCIsImlkIjo3MzQyMjF9\n→ { \"items\": [...], \"nextCursor\": \"eyJkIjoi...\" }\n\n# 3. Idempotency key on writes: retries over bad links don't duplicate\nPOST /api/v2/noon-reports\nIdempotency-Key: 3f1c2a9e-7b4d-4a51-9e0e-2c6f1d8b9a10\n\n# 4. One error format everywhere\n→ 409 { \"code\": \"JOB_ALREADY_DONE\", \"message\": \"Job 4521 was closed on board\", \"details\": { \"jobId\": 4521 } }", lang: "text" },
      { t: "scenario", id: "sd15-c1", title: "The field that must change", prompt: "Product wants <code>dueDate</code> (a date) to become <code>dueAt</code> (a date-time with time zone). Apps from the last 8 months use dueDate. What do you do?", choices: [
        ["Rename it in the next release and tell users to update", false, "Ships can't update on demand. Their apps break mid-voyage."],
        ["Add dueAt next to dueDate, fill both, track which app versions still read dueDate, and remove it only when usage reaches zero", true, "Expand → migrate → contract, applied to APIs. Log the app version (e.g. a header) so you know when it's safe."],
        ["Create v3 of the whole API for one field", false, "Possible, but heavy. Additive change is simpler for a single field."]] },
      { t: "quiz", id: "sd15-x1", q: "Why send an Idempotency-Key with a POST from a mobile app?", options: ["For logging", "If the response is lost and the app retries, the server recognises the request and doesn't create a duplicate", "It speeds up the request", "To bypass auth"], answer: 1, explain: "Over satellite links, \"did my POST arrive?\" is often unknown. The key makes retries safe." },
      { t: "quiz", id: "sd15-x2", q: "Which pagination works best for an infinite-scroll list of 1M voyages?", options: ["page=5000&size=20 (OFFSET)", "Cursor (keyset) pagination", "Return everything", "Random sampling"], answer: 1, explain: "Cursors stay fast at any depth and don't skip or repeat items when new rows arrive." },
      { t: "points", items: ["Add, never rename or remove in place.", "Clients must tolerate unknown fields and enum values.", "Version, paginate with cursors, use idempotency keys, one error format.", "Log the app version so you know when old fields are unused."] },
      { t: "task", id: "sd15-t", text: "At work: find out whether your API logs the calling app version. If not, propose adding it (it's the key to safe API changes)." }
    ] },
  { id: "sd16", title: "Multi-tenancy", sub: "Many customers, one system, zero leaks", minutes: 14, goal: "Choose a tenancy model and make cross-tenant leaks impossible.",
    blocks: [
      { t: "story", title: "Apartments, not a shared dorm", text: [
        "A maritime ERP serves many ship-management companies. Each is a <b>tenant</b>. They share the same software, and often the same servers, but must never see each other's vessels, crew or invoices.",
        "Think of an apartment building: shared walls and plumbing keep costs low, but every door has its own lock. The design question is how thick to make the walls, and how to make sure no developer ever forgets a lock." ] },
      { t: "table", title: "Three tenancy models", head: ["Model", "Isolation", "Cost and ops", "Good when"], rows: [
        ["Shared tables + <code>tenant_id</code> column", "Lowest: one missing filter can leak", "Cheapest, simplest to run", "Many small tenants"],
        ["Schema per tenant", "Medium", "Migrations run N times", "Tens to hundreds of tenants"],
        ["Database per tenant", "Highest; easy per-tenant backup and restore", "Most expensive; many databases to manage", "Few large customers, strict contracts"]] },
      { t: "code", title: "Make the database enforce it: row-level security", code: "ALTER TABLE vessels ENABLE ROW LEVEL SECURITY;\nCREATE POLICY tenant_isolation ON vessels\n  USING (tenant_id = current_setting('app.tenant_id')::int);\n\n-- The API sets the tenant for each request, inside its transaction:\nBEGIN;\nSET LOCAL app.tenant_id = '7';\nSELECT name FROM vessels;   -- only tenant 7's vessels, even without a WHERE\nCOMMIT;", lang: "sql", note: "Tested on PostgreSQL 16: if the app forgets to set the tenant, the query fails instead of leaking. Policies don't apply to the table owner, so the app must connect as a separate, non-owner role." },
      { t: "sort", id: "sd16-s1", title: "Leak or safe?", prompt: "Tenant isolation must hold everywhere, not just in SQL. Sort these.", buckets: ["Safe", "Leak risk"], short: ["Safe", "Leak risk"], items: [
        ["Cache key <code>vessel:42</code>", 1, "Two tenants can have vessel 42. Use <code>t7:vessel:42</code>."],
        ["File stored at <code>/docs/{tenantId}/{uuid}.pdf</code> with access checked on download", 0, "Tenant in the path plus a check on every download."],
        ["Search index shared by all tenants, filtered only in the UI", 1, "The API returns other tenants' results; the UI just hides them."],
        ["Background job that reads the tenant from the job payload and sets it before querying", 0, "Jobs have no HTTP request, so they must carry the tenant explicitly."],
        ["Row-level security policy on every tenant table", 0, "The database itself refuses cross-tenant rows."],
        ["Tenant ID taken from a request body field", 1, "Attackers can change it. Take the tenant from the authenticated token."]],
        explain: "Every storage layer needs the tenant: SQL, cache, files, search, queues, logs. See also Secure Dev Academy's IDOR lab." },
      { t: "scenario", id: "sd16-c1", title: "The noisy neighbour", prompt: "One large tenant runs a huge fleet report every Monday at 09:00, and every other tenant's app slows down. What do you do first?", choices: [
        ["Buy a bigger database server", false, "It may help briefly, but the next big report will do it again."],
        ["Move heavy reports to a read replica or background queue, and add per-tenant rate limits", true, "Isolate expensive work from interactive traffic, and stop any one tenant from taking all the capacity."],
        ["Ask the customer to run reports at night", false, "Customers pay to run reports when they need them."]] },
      { t: "quiz", id: "sd16-x1", q: "Where should the API get the current tenant from?", options: ["A query parameter", "The authenticated user's token or session", "The request body", "A cookie the client sets"], answer: 1, explain: "Anything the client sends can be changed. The token was issued by your identity system." },
      { t: "points", items: ["Pick a model: shared tables, schema per tenant, or DB per tenant.", "Enforce isolation in the database (RLS) and in every other store.", "Tenant comes from the token, never from client input.", "Protect tenants from each other: queues, replicas, rate limits."] },
      { t: "task", id: "sd16-t", text: "At work: list every place your product stores data (DB, cache, files, search, queues). For each, write how the tenant is enforced." }
    ] },
  { id: "sd17", title: "Monolith, microservices and BFFs", sub: "Drawing service boundaries", minutes: 13, goal: "Know when to split a system, and how.",
    blocks: [
      { t: "story", title: "One big ship or a fleet of small boats?", text: [
        "One big ship is simple to run: one crew, one engine room, everything in one place. A fleet of small boats can each move independently, but now you need radios, coordination, and someone keeping track of all of them.",
        "That's the monolith vs microservices trade-off. Many teams split too early and spend their time on radios instead of sailing. A <b>modular monolith</b>, one deployable app with strict internal boundaries, is often the best place to start." ] },
      { t: "sort", id: "sd17-s1", title: "Split it out, or keep it in?", prompt: "Which signals justify extracting a separate service?", buckets: ["Good reason to split", "Not a good reason"], short: ["Split", "Keep"], items: [
        ["A part needs very different scaling (e.g. telemetry ingest vs the ERP screens)", 0, "Independent scaling is a classic reason."],
        ["A separate team owns it and needs to release on its own schedule", 0, "Team autonomy is the strongest reason of all."],
        ["\"Microservices are modern\"", 1, "Fashion isn't a requirement."],
        ["It has very different reliability needs (e.g. payments must stay up during ERP deploys)", 0, "Isolating failure domains is a real benefit."],
        ["A team of 6 wants to split one app into 12 services", 1, "Twelve deploy pipelines and network calls for six people usually slows everything down."],
        ["The code is messy", 1, "Messy code becomes messy distributed code. Fix boundaries inside the monolith first."]],
        explain: "Split for <b>teams, scaling, or failure isolation</b>. Not for fashion or to escape messy code." },
      { t: "table", title: "Patterns you'll hear in design reviews", head: ["Pattern", "What it is", "Why use it"], rows: [
        ["Modular monolith", "One app, modules with clear interfaces and no reaching into each other's tables", "Simple ops, easy to split later"],
        ["API gateway", "One front door: routing, auth, rate limits", "Clients see one API"],
        ["Backend for frontend (BFF)", "A thin API shaped for one client (e.g. the mobile app)", "Fewer round trips, mobile-friendly payloads, hides internal services"],
        ["Async events between services", "Services publish facts (\"JobClosed\") via a queue", "Loose coupling; uses the outbox pattern from Unit 3"]] },
      { t: "scenario", id: "sd17-c1", title: "Chatty mobile screen", prompt: "The mobile vessel dashboard makes 9 API calls to 4 services, and takes 12 s on a satellite link. Best fix?", choices: [
        ["Make each of the 9 calls faster", false, "Latency per round trip is the problem on satellite (often 600 ms+). Nine round trips stay slow."],
        ["Add a mobile BFF endpoint that returns the whole dashboard in one compact response", true, "One round trip, data shaped for the screen, and the internal services can still change freely behind it."],
        ["Tell users to wait", false, "They'll stop using the app."]] },
      { t: "quiz", id: "sd17-x1", q: "Two modules in your monolith both read and write the same tables directly. What's the risk?", options: ["None", "They're tightly coupled: you can't change or split one without breaking the other", "Slower SQL", "More memory"], answer: 1, explain: "Each module should own its data and expose it through an interface." },
      { t: "points", items: ["Start with a modular monolith; split for teams, scaling or failure isolation.", "Gateway for one front door; BFF for client-shaped APIs.", "Services talk through events and the outbox, not shared tables."] },
      { t: "task", id: "sd17-t", text: "Draw your product's modules and which tables each one writes. Mark any table written by more than one module." }
    ] },
  { id: "sd18", title: "Real-time, files and search", sub: "The supporting cast", minutes: 13, goal: "Pick the right tool for live updates, documents and search.",
    blocks: [
      { t: "story", title: "Radio, filing cabinet and librarian", text: [
        "Most of an ERP is forms and tables. But three supporting systems come up in almost every design: a <b>radio</b> for live updates, a <b>filing cabinet</b> for documents and photos, and a <b>librarian</b> who can find anything by a word in it.",
        "Each has a standard, well-tested answer. Knowing them saves you from building your own badly." ] },
      { t: "match", id: "sd18-m1", title: "Need → tool", prompt: "Match each need to the usual tool.", pairs: [
        ["Live dashboard updates in the browser", "Server-sent events or WebSockets"],
        ["Alert a crew member whose app is closed", "Push notifications (FCM for Android, APNs for iOS)"],
        ["Upload a 40 MB certificate scan", "Object storage with a pre-signed upload URL"],
        ["Serve images and app assets quickly worldwide", "A CDN"],
        ["Search remarks and documents by any word", "A search engine (OpenSearch/Elasticsearch) or Postgres full-text search"]],
        explain: "Standard tools for standard problems. Spend your design effort on what's unique to your product." },
      { t: "code", title: "Large uploads without clogging your API", code: "1. App → API:    POST /documents  { fileName, size, type }\n2. API checks permissions, then returns a pre-signed URL (valid ~10 min)\n3. App → object storage: PUT the file directly to that URL (resumable if supported)\n4. Storage → API: \"upload complete\" event (or the app confirms)\n5. API scans the file (malware, type), then marks the document available", lang: "text", note: "Your API never carries the 40 MB body, and the storage URL only works for that one file, for a few minutes." },
      { t: "scenario", id: "sd18-c1", title: "Live updates over satellite", prompt: "A WebSocket connection from a ship drops every few minutes. Users miss updates. Best design?", choices: [
        ["Keep reconnecting and hope nothing was missed", false, "Anything sent while disconnected is lost."],
        ["Treat the socket as a \"something changed\" hint; on reconnect, fetch changes since the last sequence number", true, "The live channel is for speed; the sync cursor is for correctness. You get both."],
        ["Poll every second", false, "Wastes the expensive satellite bandwidth."]] },
      { t: "quiz", id: "sd18-x1", q: "Why use a pre-signed URL instead of uploading files through your Node API?", options: ["It's required by S3", "Large files don't tie up your API servers' memory and bandwidth, and the URL is limited to one file for a short time", "It's more secure to skip auth", "Browsers can't upload to Node"], answer: 1, explain: "Your API still checks permissions before issuing the URL." },
      { t: "points", items: ["Real-time: SSE/WebSockets for screens, push for closed apps; resync on reconnect.", "Files: object storage + pre-signed URLs + scanning.", "Search: a search engine (or Postgres FTS for simpler needs), with tenant filters."] },
      { t: "task", id: "sd18-t", text: "At work: find out how your product stores uploaded documents, and whether downloads check tenant and permissions every time." }
    ] },
  { id: "sd19", title: "Shipping safely", sub: "Releases, flags and SLOs", minutes: 12, goal: "Release often without breaking production.",
    blocks: [
      { t: "story", title: "Sea trials before service", text: [
        "A new ship goes through sea trials before it carries cargo: short runs, close watch, ready to turn back.",
        "Releasing software works best the same way. Ship small changes often, expose them to a few users first, watch the numbers, and keep a fast way back. Big-bang releases are where outages come from." ] },
      { t: "match", id: "sd19-m1", title: "Release tools", prompt: "Match each technique to what it gives you.", pairs: [
        ["Feature flag", "Turn a feature on or off without a deploy, per tenant or per user"],
        ["Canary release", "Send a small share of traffic to the new version first"],
        ["Blue/green deployment", "Two identical environments; switch traffic in one step, and switch back to roll back"],
        ["Health checks", "The platform stops sending traffic to instances that aren't ready"],
        ["SLO + error budget", "A target (e.g. 99.9% of requests OK) that tells you when to slow down and fix reliability"]],
        explain: "Together these turn \"release day\" into a non-event." },
      { t: "order", id: "sd19-o1", title: "A canary release", prompt: "Put the steps in order.", steps: ["Deploy the new version next to the old one", "Send 5% of traffic to it", "Compare error rate and latency with the old version", "If healthy, increase step by step to 100%", "If not, send all traffic back to the old version and investigate"], hint: "Small exposure, measure, then grow or roll back.", explain: "Automate the comparison and the rollback, and most bad releases fix themselves within minutes." },
      { t: "quiz", id: "sd19-x1", q: "A feature for one big customer is half-built, but the code must merge to main daily. What helps?", options: ["A long-lived branch for months", "Merge behind a feature flag that's off, and turn it on for that tenant when ready", "Don't merge", "Copy the repo"], answer: 1, explain: "Flags separate deploying code from releasing features, and avoid painful long-lived branches." },
      { t: "quiz", id: "sd19-x2", q: "Your SLO is 99.9% successful requests per month, and you've already used most of the error budget by the 10th. Sensible response?", options: ["Ignore it", "Slow down risky releases and prioritise reliability work until the budget recovers", "Delete the SLO", "Release faster"], answer: 1, explain: "That's the point of an error budget: an objective signal to balance speed and stability." },
      { t: "points", items: ["Small, frequent releases.", "Flags, canaries and blue/green give you a fast way back.", "SLOs and error budgets turn reliability into a number the team acts on."] },
      { t: "task", id: "sd19-t", text: "At work: find out how a bad release is rolled back today, and how long it takes. Is there a faster way?" }
    ] }
  ] }

  ]
};

/* ---------- widgets ---------- */
function sdShell(b, kind, inner, ctx) {
  const solved = !!ctx.S.solved[b.id];
  return '<section class="card game' + (solved ? " solved" : "") + '" id="g-' + b.id + '"><div class="gh"><span class="kind">' + ctx.esc(kind) + '</span><span class="pill' + (solved ? " good" : " gold") + '">' + (solved ? "Solved · +20 XP" : "+20 XP") + "</span></div>" +
    (b.title ? "<h3>" + ctx.esc(b.title) + "</h3>" : "") + (b.prompt ? "<p>" + b.prompt + "</p>" : "") + inner + "</section>";
}
const SD_INPUT = "border:1px solid var(--line);border-radius:7px;padding:7px 9px;background:var(--bg);width:100%";
function fmtRate(x) { return x < 10 ? x.toFixed(1) : x < 1000 ? String(Math.round(x)) : Math.round(x).toLocaleString("en-US"); }
function fmtBytes(b) {
  const u = ["B", "KB", "MB", "GB", "TB", "PB"]; let i = 0;
  while (b >= 1000 && i < u.length - 1) { b /= 1000; i++; }
  return (b < 10 ? b.toFixed(1) : String(Math.round(b))) + " " + u[i];
}
function bar(label, value, max, color, text) {
  const w = Math.max(2, Math.min(100, Math.round(100 * value / max)));
  return '<div style="display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:center"><span class="muted" style="font-size:13px">' + label + '</span><div class="meter"><i style="width:' + w + "%;background:" + color + '"></i><span>' + text + "</span></div></div>";
}

/* ---- 1. Back-of-the-envelope estimator ---- */
const EST_FIELDS = [["items", "How many vessels / users", 1], ["perDay", "Events per item per day", 1], ["kb", "Size of one event (KB)", 0.1], ["peak", "Peak factor (× average)", 1], ["years", "Retention (years)", 1]];
function estCalc(v) {
  const perDay = v.items * v.perDay, avg = perDay / 86400, peak = avg * v.peak;
  const day = perDay * v.kb * 1000, total = day * 365 * v.years;
  return { perDay: perDay, avg: avg, peak: peak, day: day, total: total };
}
COURSE.widgets.estimator = {
  render: function (b, ctx) {
    const st = ctx.ui[b.id] = ctx.ui[b.id] || { v: { items: "", perDay: "", kb: "", peak: "", years: "" }, shown: false };
    const solved = !!ctx.S.solved[b.id];
    const vals = solved && !st.shown ? b.target : st.v;
    let inner = '<form id="est-' + b.id + '" data-id="' + b.id + '" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;align-items:end">';
    EST_FIELDS.forEach(function (f) {
      inner += '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)">' + f[1] + '<input type="number" min="0" step="any" name="' + f[0] + '" value="' + ctx.esc(vals[f[0]]) + '" style="' + SD_INPUT + '"></label>';
    });
    inner += '<button type="submit" class="btn primary">Calculate</button></form>';
    if (st.shown || solved) {
      const v = {}; EST_FIELDS.forEach(function (f) { v[f[0]] = Number(vals[f[0]]) || 0; });
      const r = estCalc(v), t = estCalc(b.target);
      inner += '<div class="scroll-x"><table class="tt"><tbody>' +
        "<tr><td>Events per day</td><td><b>" + fmtRate(r.perDay) + "</b></td></tr>" +
        "<tr><td>Average writes per second</td><td><b>" + fmtRate(r.avg) + "/s</b></td></tr>" +
        "<tr><td>Peak writes per second</td><td><b>" + fmtRate(r.peak) + "/s</b></td></tr>" +
        "<tr><td>New data per day</td><td><b>" + fmtBytes(r.day) + "</b></td></tr>" +
        "<tr><td>Total over retention (before indexes and replicas)</td><td><b>" + fmtBytes(r.total) + "</b></td></tr></tbody></table></div>";
      const ok = Math.abs(r.peak - t.peak) <= t.peak * 0.02 && Math.abs(r.total - t.total) <= t.total * 0.02;
      if (solved) inner += '<div class="fb good"><p><b>Good estimate.</b> ' + fmtRate(t.peak) + "/s at peak is small: one Node instance handles that easily. The real questions are the " + fmtBytes(t.total) + " of data over time, burst handling and correctness.</p></div>";
      else if (!ok) inner += '<div class="fb bad"><p><b>Not matching the story yet.</b> Re-read the numbers in bold above and enter each one. Use the size in KB as given.</p></div>';
    } else inner += '<div class="fb info"><p>Fill in the five numbers from the story, then press <b>Calculate</b>.</p></div>';
    return sdShell(b, "Estimator", inner, ctx);
  }
};
function estSubmit(f, ctx) {
  const id = f.dataset.id, st = ctx.ui[id], b = findSdBlock(id);
  EST_FIELDS.forEach(function (x) { st.v[x[0]] = f[x[0]].value; });
  st.shown = true;
  const v = {}; EST_FIELDS.forEach(function (x) { v[x[0]] = Number(st.v[x[0]]) || 0; });
  const r = estCalc(v), t = estCalc(b.target);
  if (Math.abs(r.peak - t.peak) <= t.peak * 0.02 && Math.abs(r.total - t.total) <= t.total * 0.02) ctx.solve(id);
  ctx.rerender();
}
COURSE.acts["submit:est-sd2-w1"] = estSubmit;
COURSE.acts["submit:est-sd11-w1"] = estSubmit;
function findSdBlock(id) {
  for (let u = 0; u < COURSE.units.length; u++) for (let l = 0; l < COURSE.units[u].lessons.length; l++) {
    const b = COURSE.units[u].lessons[l].blocks.find(function (x) { return x.id === id; }); if (b) return b;
  }
  return null;
}

/* ---- 2. Cache simulator ---- */
const CACHE_TTLS = [1, 5, 30, 60, 300, 3600];
const CACHE_MODES = [["off", "No cache"], ["ttl", "TTL only"], ["inv", "TTL + delete on write"]];
function cacheModel(mode, ttl) {
  const R = 5000, N = 1000, u = 1 / 600, CAP = 600, DBMS = 8, HITMS = 0.5;
  let H = 0; for (let i = 1; i <= N; i++) H += 1 / i;
  let miss = 0, stale = 0;
  for (let i = 1; i <= N; i++) {
    const lam = R * (1 / i) / H;
    if (mode === "off") { miss += lam; continue; }
    const e = 1 / ttl + (mode === "inv" ? u : 0);
    const hit = lam / (lam + e);
    miss += lam * (1 - hit);
    const s = mode === "inv" ? 0.0005 : 1 - (1 - Math.exp(-u * ttl)) / (u * ttl);
    stale += lam * hit * s;
  }
  const writes = N * u, load = miss + writes;
  const dbms = load <= CAP ? DBMS * (1 + 0.5 * load / CAP) : DBMS * (1.5 + 20 * (load / CAP - 1));
  const missRatio = miss / R;
  return { load: load, cap: CAP, hit: Math.max(0, 1 - missRatio), stale: stale / R, lat: (1 - missRatio) * HITMS + missRatio * dbms };
}
COURSE.widgets.cachesim = {
  render: function (b, ctx) {
    const st = ctx.ui[b.id] = ctx.ui[b.id] || { mode: "off", ttl: 60 };
    const m = cacheModel(st.mode, st.ttl);
    let inner = '<div class="row"><span class="muted">Cache:</span>' + CACHE_MODES.map(function (x) {
      return '<button type="button" class="btn' + (st.mode === x[0] ? " primary" : "") + '" data-act="cs-mode" data-id="' + b.id + '" data-v="' + x[0] + '" aria-pressed="' + (st.mode === x[0]) + '">' + x[1] + "</button>";
    }).join("") + "</div>";
    if (st.mode !== "off") inner += '<div class="row"><span class="muted">TTL:</span>' + CACHE_TTLS.map(function (t) {
      return '<button type="button" class="mini' + (st.ttl === t ? " sel" : "") + '" style="' + (st.ttl === t ? "background:var(--accent);color:#fff;border-color:var(--accent)" : "") + '" data-act="cs-ttl" data-id="' + b.id + '" data-v="' + t + '" aria-pressed="' + (st.ttl === t) + '">' + (t >= 3600 ? t / 3600 + " h" : t >= 60 ? t / 60 + " min" : t + " s") + "</button>";
    }).join("") + "</div>";
    const over = m.load > m.cap;
    inner += '<div style="display:flex;flex-direction:column;gap:8px">' +
      bar("Hit ratio", m.hit, 1, "var(--good)", (m.hit * 100).toFixed(1) + "%") +
      bar("DB load", m.load, m.cap * 2, over ? "var(--bad)" : m.load > m.cap * 0.8 ? "var(--warn)" : "var(--good)", Math.round(m.load).toLocaleString("en-US") + " / " + m.cap + " queries/s" + (over ? " · OVERLOADED" : "")) +
      bar("Stale reads", m.stale, 0.05, m.stale > 0.01 ? "var(--bad)" : "var(--good)", (m.stale * 100).toFixed(2) + "%") +
      bar("Avg latency", Math.min(m.lat, 40), 40, m.lat > 2 ? "var(--bad)" : "var(--good)", (m.lat > 100 ? "100+" : m.lat.toFixed(2)) + " ms") + "</div>";
    let msg;
    if (st.mode === "off") msg = "Every read goes to the database. 5,000 queries/s against a 600/s database: it falls over.";
    else if (over) msg = "Still too many misses for the database. Try a longer TTL.";
    else if (m.stale > 0.01) msg = "Fast, but users often see old data: entries live long after the record changes. Shorten the TTL, or delete the key when the record changes.";
    else if (m.lat > 2) msg = "Fresh, but too many misses keep latency up.";
    else msg = st.mode === "inv" ? "Long TTL for a high hit ratio, and deleting on write keeps data fresh. This is the usual production setup." : "Goal met with a short TTL. It works, but there's a better option: try delete on write with a longer TTL.";
    inner += '<p class="muted" style="margin:0" aria-live="polite">' + msg + "</p>";
    if (ctx.S.solved[b.id]) inner += '<div class="fb good"><p><b>Tuned.</b> The pattern to remember: <b>TTL + delete on write</b> lets you keep a long TTL (high hit ratio) without stale data. A short TTL alone also works here, but costs more database load and still serves some stale reads.</p></div>';
    else inner += '<div class="fb info"><p><b>Goal:</b> DB load under 600/s, stale reads under 1%, average latency under 2 ms.</p></div>';
    return sdShell(b, "Simulator", inner, ctx);
  }
};
function csCheck(id, ctx) { const st = ctx.ui[id], m = cacheModel(st.mode, st.ttl); if (st.mode !== "off" && m.load <= m.cap && m.stale < 0.01 && m.lat < 2) ctx.solve(id); }
COURSE.acts["cs-mode"] = function (t, ctx) { ctx.ui[t.dataset.id].mode = t.dataset.v; csCheck(t.dataset.id, ctx); ctx.rerender(); };
COURSE.acts["cs-ttl"] = function (t, ctx) { ctx.ui[t.dataset.id].ttl = Number(t.dataset.v); csCheck(t.dataset.id, ctx); ctx.rerender(); };

/* ---- 3. Queue simulator ---- */
function queueModel(queue, workers) {
  const RATE = 25, T = 120, series = [];
  let depth = 0, maxDepth = 0, dropped = 0, maxWait = 0, drainedAt = null;
  const cap = workers * RATE;
  for (let t = 0; t < T; t++) {
    const inRate = t >= 20 && t < 30 ? 600 : 80;
    if (queue) {
      depth = Math.max(0, depth + inRate - cap);
      maxDepth = Math.max(maxDepth, depth);
      maxWait = Math.max(maxWait, depth / cap);
      if (t >= 30 && depth === 0 && drainedAt === null) drainedAt = t;
    } else dropped += Math.max(0, inRate - cap);
    series.push(queue ? depth : Math.max(0, inRate - cap));
  }
  return { series: series, maxDepth: maxDepth, dropped: dropped, maxWait: maxWait, drainedAt: drainedAt, cap: cap, stuck: queue && cap <= 80 };
}
COURSE.widgets.queuesim = {
  render: function (b, ctx) {
    const st = ctx.ui[b.id] = ctx.ui[b.id] || { queue: false, workers: 4 };
    const m = queueModel(st.queue, st.workers);
    let inner = '<div class="row"><button type="button" class="btn' + (!st.queue ? " primary" : "") + '" data-act="qs-mode" data-id="' + b.id + '" data-v="0" aria-pressed="' + !st.queue + '">Direct call (no queue)</button><button type="button" class="btn' + (st.queue ? " primary" : "") + '" data-act="qs-mode" data-id="' + b.id + '" data-v="1" aria-pressed="' + st.queue + '">Through a queue</button>' +
      '<span class="muted" style="margin-left:8px">Workers:</span><button type="button" class="mini" data-act="qs-w" data-id="' + b.id + '" data-d="-1" aria-label="Fewer workers">−</button><b style="min-width:24px;text-align:center">' + st.workers + '</b><button type="button" class="mini" data-act="qs-w" data-id="' + b.id + '" data-d="1" aria-label="More workers">+</button><span class="muted">= ' + m.cap + " msg/s capacity</span></div>";
    const max = Math.max(1, Math.max.apply(null, m.series));
    inner += '<div aria-label="' + (st.queue ? "Queue length" : "Rejected messages") + ' over 120 seconds" role="img" style="display:flex;align-items:flex-end;gap:1px;height:120px;border-bottom:1px solid var(--line);padding-top:6px">' +
      m.series.map(function (v, i) { return '<i title="t=' + i + "s: " + Math.round(v) + '" style="flex:1;display:block;height:' + Math.max(v > 0 ? 2 : 0, Math.round(110 * v / max)) + "px;background:" + (st.queue ? "var(--accent)" : "var(--bad)") + ';border-radius:2px 2px 0 0"></i>'; }).join("") + "</div>";
    inner += '<p class="muted" style="margin:0;font-size:12.5px">' + (st.queue ? "Queue length" : "Requests rejected per second") + " over 2 minutes · burst from 20 s to 30 s</p>";
    inner += '<div class="row">' + (st.queue
      ? '<span class="pill">Longest queue: ' + Math.round(m.maxDepth).toLocaleString("en-US") + '</span><span class="pill' + (m.maxWait > 30 ? "" : " good") + '">Longest wait: ' + (m.stuck ? "never drains" : Math.round(m.maxWait) + " s") + '</span><span class="pill good">Dropped: 0</span>'
      : '<span class="pill">Errors returned to vessels: ' + Math.round(m.dropped).toLocaleString("en-US") + "</span>") + '<span class="pill' + (st.workers > 8 ? "" : " good") + '">Cost: ' + st.workers + " workers running all day</span></div>";
    let msg;
    if (!st.queue) msg = m.dropped > 0 ? "Without a queue, everything above " + m.cap + " msg/s is rejected. Vessels retry, which makes the burst even bigger." : "No errors, but you're paying for " + st.workers + " workers that sit idle most of the day just to survive a 10-second burst.";
    else if (m.stuck) msg = "Workers can't even keep up with the normal 80/s: the queue grows forever. Capacity must exceed the average rate.";
    else if (m.maxWait > 30) msg = "Nothing lost, but messages wait too long. Add a worker or two.";
    else if (st.workers > 8) msg = "It works, but more workers than needed. The queue lets you size for the average plus headroom, not the peak.";
    else msg = "The queue absorbs the burst and drains it within a minute, with a modest number of workers.";
    inner += '<p class="muted" style="margin:0" aria-live="polite">' + msg + "</p>";
    if (ctx.S.solved[b.id]) inner += '<div class="fb good"><p><b>Burst survived.</b> The queue turned a spike of errors into a short wait. Size workers for the average plus headroom, and autoscale on queue length for bigger bursts.</p></div>';
    else inner += '<div class="fb info"><p><b>Goal:</b> through a queue, 0 dropped, longest wait under 30 s, at most 8 workers.</p></div>';
    return sdShell(b, "Simulator", inner, ctx);
  }
};
function qsCheck(id, ctx) { const st = ctx.ui[id], m = queueModel(st.queue, st.workers); if (st.queue && !m.stuck && m.maxWait < 30 && st.workers <= 8) ctx.solve(id); }
COURSE.acts["qs-mode"] = function (t, ctx) { ctx.ui[t.dataset.id].queue = t.dataset.v === "1"; qsCheck(t.dataset.id, ctx); ctx.rerender(); };
COURSE.acts["qs-w"] = function (t, ctx) { const st = ctx.ui[t.dataset.id]; st.workers = Math.max(1, Math.min(30, st.workers + Number(t.dataset.d))); qsCheck(t.dataset.id, ctx); ctx.rerender(); };

/* ---- 4. Design decision builder ---- */
COURSE.widgets.designer = {
  render: function (b, ctx) {
    const st = ctx.ui[b.id] = ctx.ui[b.id] || { pick: {}, checked: false };
    const solved = !!ctx.S.solved[b.id];
    let inner = '<div style="display:flex;flex-direction:column;gap:12px">';
    b.decisions.forEach(function (d, i) {
      const p = solved ? d.opts.findIndex(function (o) { return o[1]; }) : st.pick[i];
      const show = solved || (st.checked && p !== undefined);
      const ok = show && d.opts[p] && d.opts[p][1];
      inner += '<div style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;' + (show ? "border-left:4px solid " + (ok ? "var(--good)" : "var(--bad)") : "") + '"><label for="dz-' + b.id + "-" + i + '" style="display:block;font-weight:600;margin-bottom:6px">' + (i + 1) + ". " + ctx.esc(d.q) + '</label><select id="dz-' + b.id + "-" + i + '" data-act="dz" data-id="' + b.id + '" data-i="' + i + '" style="' + SD_INPUT + '"' + (solved ? " disabled" : "") + '><option value="">Choose…</option>' +
        d.opts.map(function (o, j) { return '<option value="' + j + '"' + (p === j ? " selected" : "") + ">" + ctx.esc(o[0]) + "</option>"; }).join("") + "</select>" +
        (show ? '<p style="margin:6px 0 0;font-size:13.5px">' + (ok ? "✅ " : "❌ ") + d.opts[p][2] + "</p>" : "") + "</div>";
    });
    inner += "</div>";
    if (solved) inner += '<div class="fb good"><p><b>Design defended.</b> Every choice follows from the requirements: offline-first, never lose or double-count, bursty, tenant-isolated, cheap on bandwidth.</p></div>';
    else {
      const n = Object.keys(st.pick).length;
      inner += '<div class="row"><button type="button" class="btn primary" data-act="dz-check" data-id="' + b.id + '"' + (n < b.decisions.length ? " disabled" : "") + '>Check my design</button><span class="muted">' + n + " of " + b.decisions.length + " decided</span></div>";
      if (st.checked) inner += '<div class="fb bad"><p><b>Some decisions won\'t survive the review.</b> Read the ❌ notes and change those choices.</p></div>';
    }
    return sdShell(b, "Design review", inner, ctx);
  }
};
COURSE.acts["dz:change"] = function (t, ctx) {
  const st = ctx.ui[t.dataset.id];
  if (t.value === "") delete st.pick[t.dataset.i]; else st.pick[t.dataset.i] = Number(t.value);
  st.checked = false; ctx.rerender();
};
COURSE.acts["dz-check"] = function (t, ctx) {
  const id = t.dataset.id, st = ctx.ui[id], b = findSdBlock(id);
  const ok = b.decisions.every(function (d, i) { return d.opts[st.pick[i]] && d.opts[st.pick[i]][1]; });
  if (ok) ctx.solve(id); else st.checked = true;
  ctx.rerender();
};

/* ---------- vary answer positions (stable per block id, so saved answers stay valid) ---------- */
(function () {
  function seeded(id) { let s = 0; for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) >>> 0; return function () { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; }; }
  function perm(n, id) { const r = seeded(id), a = []; for (let i = 0; i < n; i++) a.push(i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  COURSE.units.forEach(function (u) { u.lessons.forEach(function (l) { l.blocks.forEach(function (b) {
    if (b.t === "quiz") { const p = perm(b.options.length, b.id); const o = b.options; b.options = p.map(function (i) { return o[i]; }); b.answer = p.indexOf(b.answer); }
    else if (b.t === "scenario") { const p = perm(b.choices.length, b.id); const c = b.choices; b.choices = p.map(function (i) { return c[i]; }); }
    else if (b.w === "designer") b.decisions.forEach(function (d, k) { const p = perm(d.opts.length, b.id + "-" + k); const o = d.opts; d.opts = p.map(function (i) { return o[i]; }); });
  }); }); });
})();

/* ---------- practice problems ---------- */
const PRACTICE = [
  { id: "p1", level: "easy", title: "Crew certificate expiry alerts", prompt: "Every night, find crew certificates expiring in the next 30/60/90 days across all clients and notify the crewing team and the crew member. 40 clients, 60,000 crew, 15 certificates each.",
    hints: ["Estimate: how many certificates, how many alerts per night?", "Should the nightly job run once even with 3 API instances?", "What if the email service is down at 02:00?"],
    answer: ["~900k certificates; an indexed query on <code>expiry_date</code> per tenant takes seconds. No big infrastructure needed.", "A scheduled job with a <b>distributed lock</b> (or a single scheduler such as a cron container or a BullMQ repeatable job) so it runs once, not once per instance.", "The job <b>enqueues</b> one notification message per alert; a notification consumer sends with retries and a DLQ.", "Idempotency key <code>(certificate_id, threshold)</code> so a rerun never sends the same 30-day alert twice.", "Per-tenant settings for thresholds and recipients."] },
  { id: "p2", level: "easy", title: "Vessel document library", prompt: "Superintendents and crew upload documents (PDFs, photos up to 50 MB) per vessel: certificates, manuals, inspection reports. Vessels download only what changed.",
    hints: ["Where do the bytes live, and where does the metadata live?", "How do you upload 50 MB over a flaky satellite link?", "How does the vessel know what changed?"],
    answer: ["Files in <b>object storage</b> (S3 / Azure Blob); metadata (tenant, vessel, type, version, hash) in the database.", "Uploads via <b>pre-signed URLs</b> so the API servers never stream big files; <b>resumable/chunked</b> uploads for vessels.", "A content hash avoids storing or re-sending duplicates.", "Vessels sync with a <code>changes since cursor</code> call and download only new versions, compressed, ideally in off-peak hours.", "Virus scan on upload via a queue consumer; documents marked 'available' only after the scan passes."] },
  { id: "p3", level: "medium", title: "Rate limiter for the public client API", prompt: "Clients integrate their ERP with your public API. Protect it: each client gets 50 requests/s with bursts up to 200, across 4 API instances.",
    hints: ["Why can't each instance just count in memory?", "Token bucket vs fixed window: what's the difference at the window edge?", "What should the client see when limited?"],
    answer: ["Counters must be <b>shared</b> across instances: Redis with an atomic Lua script, or the API gateway's built-in limiter.", "<b>Token bucket</b>: refill 50 tokens/s, bucket size 200. Allows bursts, smooth over time; avoids the double-burst at fixed-window edges.", "Key by <code>client_id</code> (and maybe endpoint group for expensive endpoints).", "Return <code>429 Too Many Requests</code> with <code>Retry-After</code> and rate-limit headers.", "If Redis is down, fail open with a local fallback limit rather than blocking every client."] },
  { id: "p4", level: "medium", title: "Notification service", prompt: "One service for email, mobile push and in-app notifications, used by PMS, procurement, crewing and QHSE modules. Users choose their channels; nothing important should be lost.",
    hints: ["How do the other modules talk to it: sync or async?", "How do you avoid spamming someone with 200 emails?", "How do you know an email really went out?"],
    answer: ["Modules publish <code>NotificationRequested</code> events (via the outbox) instead of calling it synchronously.", "The service resolves preferences and templates, then fans out to <b>per-channel queues</b> so a slow email provider doesn't delay push.", "<b>Digest/batching</b> rules (for example, max 1 email per 15 min per topic) and quiet hours.", "Idempotency key per notification; retries with backoff; DLQ per channel; delivery status stored for auditing.", "In-app notifications in a per-user collection with an unread counter (eventual consistency is fine)."] },
  { id: "p5", level: "medium", title: "Requisition → PO approval workflow", prompt: "Vessels raise requisitions, the office gets quotes, and purchase orders need approvals based on amount and budget (for example, over $10k needs a fleet manager). Approvers act from web or mobile.",
    hints: ["Which parts must be strongly consistent?", "Two approvers click 'approve' at the same moment: what happens?", "How do other modules (accounts, vendor email) find out?"],
    answer: ["Model it as a <b>state machine</b> (Draft → Quoted → Pending approval → Approved → Ordered…) with allowed transitions per role and limit.", "Use <b>optimistic locking</b> (a version column, <code>UPDATE … WHERE id = $1 AND version = $2</code>) so double approvals or conflicting actions fail cleanly.", "Budget checks and PO numbers need <b>strong consistency</b> (transactions, unique constraints or sequences).", "State changes write an audit row and an outbox event in the same transaction; email, accounting sync and notifications are async consumers.", "Approval limits are read from the DB at decision time, not from a long-lived cache."] },
  { id: "p6", level: "medium", title: "Audit trail for every change", prompt: "Auditors (and clients) need to see who changed what, when, and from where, for every entity in procurement and PMS, kept for 7 years.",
    hints: ["Write the audit entry in the app, or capture DB changes?", "How big does this get?", "How do you stop anyone editing the audit log?"],
    answer: ["Option A: app writes an audit row in the same transaction (has user, reason, request ID). Option B: change data capture (Postgres logical replication, MongoDB change streams) catches everything, even scripts. Many teams use A plus B as a safety net.", "Store the diff (old → new per field), actor, tenant, timestamp, source (vessel/shore), correlation ID.", "Append-only table or collection, partitioned by month, archived to cheaper storage after a year.", "No UPDATE/DELETE permission for the app user on audit tables; optionally hash-chain entries to detect tampering."] },
  { id: "p7", level: "medium", title: "Live fleet map", prompt: "Show 4,000 vessels on a map for superintendents, updating as positions arrive, with filters by client, vessel type and status.",
    hints: ["Do you query the positions history table?", "Polling or push?", "What about tenant isolation on push channels?"],
    answer: ["Keep a <b>latest-position</b> table or Redis hash per tenant, updated by the ingest consumer.", "Positions change every 15 min, so <b>polling every 30–60 s with ETag</b> is often enough; WebSockets/SSE if you need instant updates.", "With push: one channel per tenant, authorised at connect time; fan-out through Redis pub/sub so it works across instances.", "Send only changes since the last update; cluster markers on the client when zoomed out.", "History (tracks) loaded on demand from the partitioned positions table."] },
  { id: "p8", level: "hard", title: "PMS ship–shore sync with conflicts", prompt: "The Planned Maintenance System runs on board and on shore. Both sides edit jobs, counters (running hours) and spare-part stock. Links drop for days. Design the sync.",
    hints: ["What is the unit of sync: rows, documents, or operations?", "Who owns which fields?", "Running hours only go up; stock goes up and down. Does that help?"],
    answer: ["Each side keeps a <b>local outbox of operations</b> with IDs; sync exchanges operations since a cursor, compressed and batched.", "<b>Ownership rules</b> per field and state: vessel owns completion, readings, parts used; office owns schedules, job definitions, approvals.", "Running hours: keep the max (monotonic). Stock: sync <b>movements</b> (issue −2, receive +5), not totals, so both sides' changes add up correctly.", "Version checks on owned fields; true conflicts go to a review queue, never silent overwrites.", "Idempotent apply of operations; schema versioning so old vessel app versions keep syncing."] },
  { id: "p9", level: "hard", title: "Multi-tenant reporting and exports", prompt: "Clients want custom reports and Excel exports across years of data (fuel, maintenance cost, crew). Some exports cover 50 vessels and 5 years and must not slow down daily users.",
    hints: ["Should these queries hit the main database?", "How does a 3-minute export reach the user?", "How do you stop one client's huge export starving others?"],
    answer: ["Run reports against a <b>read replica or a separate analytics store</b> (warehouse, columnar DB), fed by CDC or nightly ETL.", "Exports are <b>async jobs</b>: request → queue → worker builds file → stored in object storage → user notified with a time-limited link.", "Per-tenant concurrency limits and a separate worker pool (bulkhead) for exports.", "Pre-aggregated monthly tables for common reports.", "Row-level tenant filters enforced in one place, plus tests."] },
  { id: "p10", level: "hard", title: "Vessel ↔ office messaging", prompt: "Chat between crew and office: one-to-one and group threads, attachments, read receipts, working over satellite with offline periods.",
    hints: ["What ordering guarantees do users expect?", "How are messages sent while offline?", "How do you keep satellite costs down?"],
    answer: ["Messages get client IDs and are stored locally first (outbox), shown as 'sending', then 'delivered' when shore acks.", "Order per thread using a server-assigned sequence; clients show local messages optimistically and reorder on sync.", "Attachments uploaded separately, resumable, with optional 'download on Wi-Fi/port only'.", "Read receipts and typing indicators are low-priority, batched or dropped on satellite links.", "Push to office users via WebSockets; to vessels on their next sync window."] }
];
COURSE.acts["pr-open"] = function (t, ctx) { const m = ctx.ui.prOpen = ctx.ui.prOpen || {}; const o = m[t.dataset.k] = m[t.dataset.k] || {}; o[t.dataset.part] = !o[t.dataset.part]; ctx.rerender(); };
COURSE.acts["pr-done"] = function (t, ctx) { const k = t.dataset.k; if (ctx.S.practice[k]) delete ctx.S.practice[k]; else ctx.S.practice[k] = true; ctx.changed(); ctx.rerender(); };
COURSE.acts["sdnotes:blur"] = function (t, ctx) { const v = t.value.trim(), k = t.dataset.k; if ((ctx.S.notes[k] || "") !== v) { if (v) ctx.S.notes[k] = v; else delete ctx.S.notes[k]; ctx.changed(); } };

COURSE.homeExtra = function (ctx) {
  const done = PRACTICE.filter(function (p) { return ctx.S.practice[p.id]; }).length;
  return '<section class="card"><h3>Practice problems</h3><p>' + done + " of " + PRACTICE.length + ' design problems done. <a href="#tab-practice">Practise a design →</a></p><p class="muted">Best used after Unit 3. Try each one on paper or a whiteboard for 30–45 minutes before opening the model answer, then compare.</p></section>';
};

COURSE.tabs = [
  { id: "practice", label: "Practice problems", render: function (ctx) {
    let h = '<div class="card prose"><h2>Design practice</h2><p>Ten maritime-style design problems, easy to hard. For each: write the requirements with numbers, estimate, sketch the boxes, then list failure modes. Only then open the hints and the model answer. <b>+15 XP</b> each.</p><p class="muted">Great for a weekly team session: one person presents a design, everyone else reviews it with the questions from lesson 13.</p></div>';
    PRACTICE.forEach(function (p) {
      const o = (ctx.ui.prOpen || {})[p.id] || {}, done = !!ctx.S.practice[p.id];
      h += '<article class="ex" data-level="' + p.level + '"><div class="ex-top"><span class="chip ' + p.level + '">' + p.level + "</span><b>" + ctx.esc(p.title) + "</b>" + (done ? ' <span class="pill good">Done +15 XP</span>' : "") + '</div><div class="ex-body"><p>' + p.prompt + "</p>" +
        '<div class="row"><button type="button" class="btn" data-act="pr-open" data-k="' + p.id + '" data-part="hint">' + (o.hint ? "Hide hints" : "Hints") + '</button><button type="button" class="btn" data-act="pr-open" data-k="' + p.id + '" data-part="ans">' + (o.ans ? "Hide model answer" : "Model answer") + '</button><button type="button" class="btn' + (done ? "" : " primary") + '" data-act="pr-done" data-k="' + p.id + '">' + (done ? "Mark not done" : "I designed it") + "</button></div>" +
        (o.hint ? '<div class="fb info"><p><b>Questions to answer:</b></p><ul style="margin:6px 0 0">' + p.hints.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></div>" : "") +
        (o.ans ? '<div class="why"><p><b>One good answer</b> (yours can differ and still be right, if you can defend the trade-offs):</p><ul style="margin:0">' + p.answer.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></div>" : "") +
        '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)">My design notes<textarea class="notes" data-act="sdnotes" data-k="' + p.id + '" placeholder="Requirements, estimate, boxes, failure modes…">' + ctx.esc(ctx.S.notes[p.id] || "") + "</textarea></label></div></article>";
    });
    return h;
  } },
  { id: "cheats", label: "Cheat sheet", render: function (ctx) {
    const rows = [
      ["Requests/s", "requests per day ÷ 86,400 (≈ ÷ 100,000)"], ["Peak", "average × 2–5 (office), × 10–50 (devices uploading backlogs)"], ["Storage", "items × size × retention, then +30–100% for indexes and replicas"], ["99.9%", "~43 min downtime per month"], ["99.99%", "~4.3 min per month"],
      ["Cache-aside", "read cache → miss → read DB → fill cache; update DB → delete key"], ["Cache key", "tenant + entity + id + version (+ user if per-user)"], ["Stampede fix", "single-flight rebuild, stale-while-revalidate, TTL jitter"],
      ["Consumers needed", "average rate ÷ rate per consumer, plus headroom; autoscale on queue age"], ["Exactly once", "at-least-once delivery + idempotent processing"], ["Outbox", "event row in the same DB transaction as the data; relay publishes"],
      ["Retries", "idempotent only, exponential backoff + jitter, max attempts, DLQ"], ["Partition (CAP)", "choose: refuse (C) or accept and reconcile (A)"], ["Shard key", "even writes + common queries on one shard; hashed vessel_id, not date"], ["First resilience step", "timeouts on every outgoing call"]];
    return '<div class="card"><h2>Cheat sheet</h2><div class="scroll-x"><table class="tt"><thead><tr><th>Topic</th><th>Remember</th></tr></thead><tbody>' +
      rows.map(function (r) { return "<tr><td><b>" + ctx.esc(r[0]) + "</b></td><td>" + ctx.esc(r[1]) + "</td></tr>"; }).join("") + "</tbody></table></div></div>" +
      '<div class="card"><h3>The 6-step design framework</h3><ol><li><b>Requirements:</b> functional + non-functional, with numbers. Ask about offline, tenants, retention.</li><li><b>Estimates:</b> requests/s (avg, peak), data per day, total, growth.</li><li><b>API & data model:</b> resources, keys, idempotency keys, indexes.</li><li><b>High-level design:</b> boxes and arrows; mark each arrow sync or async.</li><li><b>Deep dives:</b> the 2–3 hardest parts (sync, hot paths, consistency).</li><li><b>Trade-offs & failure:</b> what you chose and gave up; what breaks and what happens then; rollout.</li></ol></div>' +
      '<div class="card"><h3>Questions to ask in every design review</h3><ul><li>What are the numbers today, and in 3 years?</li><li>Which data must be exactly right, and which can be a little old?</li><li>What happens when each box is down or slow? When the vessel is offline for a week?</li><li>What happens if this message or request arrives twice? Out of order?</li><li>How is one client\'s data kept away from another\'s?</li><li>How will we know it\'s broken before users tell us?</li><li>How do we roll it out, and roll it back?</li></ul></div>';
  } },
  { id: "reading", label: "Go further", render: function () {
    const items = [
      ["Designing Data-Intensive Applications (Martin Kleppmann)", "https://dataintensive.net/", "The book for replication, partitioning, consistency and streams. Read chapters 5–9 alongside Units 2–3."],
      ["The System Design Primer", "https://github.com/donnemartin/system-design-primer", "Free, broad overview with diagrams and practice questions."],
      ["Google SRE books (free online)", "https://sre.google/books/", "SLOs, error budgets, monitoring, incident response. Pairs with lesson 10."],
      ["Microservices.io patterns", "https://microservices.io/patterns/data/transactional-outbox.html", "Outbox, saga, CQRS and other patterns with clear diagrams."],
      ["AWS Well-Architected Framework", "https://aws.amazon.com/architecture/well-architected/", "A checklist for reliability, performance, security and cost, useful on any cloud."],
      ["Azure Architecture Center", "https://learn.microsoft.com/azure/architecture/", "Reference architectures and cloud design patterns (retry, circuit breaker, queue-based load levelling)."]];
    return '<div class="card"><h2>Go further</h2><p class="muted">Suggested rhythm: one lesson a week, one chapter or article alongside it, and one practice problem every two weeks as a team.</p><ul>' +
      items.map(function (i) { return '<li style="margin-bottom:8px"><a href="' + i[1] + '" target="_blank" rel="noopener"><b>' + i[0] + "</b></a><br><span class=\"muted\">" + i[2] + "</span></li>"; }).join("") + "</ul></div>";
  } }
];

COURSE.exam = { title: "System Design Studio final exam", pass: 80, questions: [
  { topic: "Requirements", q: "What should come first in a system design?", options: ["Picking the database", "Functional and non-functional requirements (users, load, latency, availability)", "Drawing boxes", "Choosing microservices"], answer: 1, explain: "Requirements decide everything else; boxes come later." },
  { topic: "Estimation", q: "500 vessels each send 1 report every 10 minutes. Roughly how many reports per second on average?", options: ["~0.8", "~8", "~80", "~500"], answer: 0, explain: "500 × 6 per hour = 3,000 per hour ÷ 3,600 s ≈ 0.83/s. Small numbers like this mean a simple design is fine." },
  { topic: "Scaling", q: "What makes an app server easy to scale horizontally?", options: ["Storing sessions in server memory", "Being stateless: sessions and files live in shared stores", "A bigger CPU", "Sticky sessions only"], answer: 1, explain: "Stateless servers can be added or removed freely behind a load balancer." },
  { topic: "Caching", q: "Main risk when caching vessel data for 5 minutes?", options: ["Too fast", "Users may see stale data after an update unless you invalidate on write", "Caches can't store JSON", "No risk"], answer: 1, explain: "Pair TTLs with delete-on-write for data users edit." },
  { topic: "Caching", q: "A popular cache key expires and 2,000 requests hit the database at once. This is…", options: ["A cache stampede", "A deadlock", "Replication lag", "A memory leak"], answer: 0, explain: "Fix with request coalescing, locks, or early refresh with jitter." },
  { topic: "Databases", q: "Read-heavy dashboard queries slow down the primary database. First scaling step to consider?", options: ["Sharding", "A read replica for those queries", "Rewrite in another language", "Delete old data"], answer: 1, explain: "Replicas take reads off the primary; remember replication lag." },
  { topic: "Queues", q: "Why put a queue between the API and PDF report generation?", options: ["To make PDFs prettier", "To absorb bursts and keep the API fast while workers process at their own pace", "Queues encrypt data", "It's required by Node"], answer: 1, explain: "Decoupling slow work from the request path." },
  { topic: "Delivery", q: "Queues usually guarantee \"at least once\" delivery. How do you avoid double effects?", options: ["Hope", "Make consumers idempotent (e.g. record processed message IDs)", "Use UDP", "Delete the queue"], answer: 1, explain: "At least once + idempotent processing ≈ exactly-once effect." },
  { topic: "Delivery", q: "You must save a job AND publish a \"JobClosed\" event reliably. Pattern?", options: ["Publish first, then save", "Transactional outbox: write the event to an outbox table in the same transaction, publish it afterwards", "Two separate transactions", "Skip the event"], answer: 1, explain: "The outbox removes the gap where one succeeds and the other fails." },
  { topic: "Consistency", q: "During a network partition, a system must choose between…", options: ["Speed and cost", "Consistency and availability", "SQL and NoSQL", "Caching and queues"], answer: 1, explain: "That's CAP. PACELC adds: even without partitions, latency vs consistency." },
  { topic: "Failure", q: "A downstream service hangs. Which combination protects your API?", options: ["Infinite retries", "Timeouts + limited retries with backoff + a circuit breaker", "Bigger thread pool only", "Nothing"], answer: 1, explain: "Fail fast, retry carefully, stop hammering a dead service." },
  { topic: "Observability", q: "Which three signals are the core of observability?", options: ["Logs, metrics, traces", "CPU, RAM, disk", "Tickets, emails, chats", "Builds, tests, deploys"], answer: 0, explain: "Together they tell you what happened, how often, and where." },
  { topic: "Offline sync", q: "Why give new records a UUID on the device?", options: ["Prettier IDs", "Create and link records offline; retries don't duplicate", "SQLite requires it", "Faster queries"], answer: 1, explain: "The server isn't reachable offline, and the same ID makes retries safe." },
  { topic: "Offline sync", q: "Spare parts used are recorded on ship and in the office while offline. Best way to sync quantities?", options: ["Send the new absolute quantity", "Send deltas (−2) and let the server apply them", "Last write wins", "Ignore one side"], answer: 1, explain: "Deltas from both sides add up correctly." },
  { topic: "Offline sync", q: "Why not order conflicting changes by the device's clock?", options: ["Clocks are slow", "Device clocks drift or are wrong; use server-assigned versions", "It's illegal", "Timestamps are too big"], answer: 1, explain: "Use device time for display only." },
  { topic: "API design", q: "Which API change is safe for old mobile apps?", options: ["Rename a response field", "Add an optional response field", "Make an optional request field required", "Change a number to a string"], answer: 1, explain: "Additive changes are safe; old clients ignore unknown fields." },
  { topic: "API design", q: "What does an Idempotency-Key on a POST protect against?", options: ["SQL injection", "Duplicate records when a lost response makes the client retry", "Slow queries", "CORS errors"], answer: 1, explain: "The server recognises the repeated request." },
  { topic: "API design", q: "Best pagination for a large, growing list on mobile?", options: ["OFFSET pages", "Cursor (keyset) pagination", "Return everything", "Random pages"], answer: 1, explain: "Fast at any depth, no duplicates or gaps when rows are added." },
  { topic: "Multi-tenancy", q: "Where must the API get the tenant from?", options: ["Request body", "Query string", "The authenticated token/session", "A client cookie it sets itself"], answer: 2, explain: "Client input can be changed by an attacker." },
  { topic: "Multi-tenancy", q: "Cache key <code>vessel:42</code> in a shared-tables multi-tenant system is risky because…", options: ["Too short", "Two tenants can have vessel 42, so one may see the other's data", "Redis forbids colons", "It never expires"], answer: 1, explain: "Include the tenant in every key: t7:vessel:42." },
  { topic: "Multi-tenancy", q: "What does PostgreSQL row-level security give you?", options: ["Faster queries", "The database itself filters rows by tenant, even if a query forgets the WHERE", "Encryption", "Backups"], answer: 1, explain: "A safety net below the application code." },
  { topic: "Architecture", q: "Best reason to split a service out of a monolith?", options: ["Microservices are modern", "A separate team needs independent releases, or the part needs very different scaling", "The code is messy", "To use a new language"], answer: 1, explain: "Split for teams, scaling or failure isolation." },
  { topic: "Architecture", q: "A mobile screen makes 9 calls to 4 services over satellite. Fix?", options: ["Faster servers", "A backend-for-frontend endpoint returning the whole screen in one response", "More retries", "Bigger images"], answer: 1, explain: "Satellite latency makes round trips the bottleneck." },
  { topic: "Files", q: "Best way for an app to upload a 40 MB document?", options: ["Through the Node API body", "Directly to object storage with a short-lived pre-signed URL issued after a permission check", "Email it", "Base64 in JSON"], answer: 1, explain: "Keeps big bodies off your API servers." },
  { topic: "Releases", q: "What lets you merge unfinished code daily without exposing it?", options: ["Long-lived branches", "Feature flags", "Manual deploys", "Skipping tests"], answer: 1, explain: "Deploying code and releasing features become separate steps." }
] };
