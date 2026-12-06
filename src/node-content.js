/* ================= Node.js Backend: course content ================= */
const COURSE = {
  key: "node-course",
  title: "Node.js Backend",
  tagline: "APIs that are structured, safe, tested and fast",
  accent: ["#3f7d20", "#e6f2dc", "#8cc865", "#1f2f14"],
  head: '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Node.js Backend</title>',
  heroEyebrow: "Backend craft",
  heroTitle: "Build Node APIs you'd trust at 3am",
  heroText: "16 lessons on the event loop, project structure, validation and errors, auth, calling other services, logging, testing, performance and graceful shutdown. Finish by hardening a real endpoint.",
  cheers: ["One less 3am page.", "That endpoint just got sturdier.", "Your logs will thank you.", "The event loop stays unblocked."],
  levels: [{ name: "Route Writer", xp: 0 }, { name: "API Builder", xp: 120 }, { name: "Error Handler", xp: 280 }, { name: "Gatekeeper", xp: 450 }, { name: "Performance Tuner", xp: 650 }, { name: "Backend Lead", xp: 850 }],
  shuffleQuizzes: true,
  widgets: {},
  acts: {},
  units: [
{ id: "u1", title: "Unit 1 · Foundations", name: "How Node works", blurb: "The event loop and a clean project structure.", badge: "Foundations",
  lessons: [
  { id: "nd1", title: "The event loop", sub: "One thread, many requests", minutes: 13, goal: "Know what blocks Node and how to avoid it.",
    blocks: [
      { t: "story", title: "One very fast waiter", text: [
        "Node runs your JavaScript on <b>one thread</b>, like a single waiter serving a whole restaurant. It's fast because the waiter never stands at a table waiting: it hands orders to the kitchen (database, network, disk) and serves others meanwhile.",
        "The danger is <b>CPU work</b> on that thread: a huge JSON.parse, a synchronous crypto hash, a 100,000-item loop. While it runs, <i>every</i> other request waits." ] },
      { t: "sort", id: "nd1-s1", title: "Blocks the event loop?", prompt: "Sort these.", buckets: ["Fine (async I/O)", "Blocks everyone"], short: ["Fine", "Blocks"], items: [
        ["<code>await db.query(...)</code>", 0, "Waiting on I/O doesn't block."],
        ["<code>fs.readFileSync</code> in a request handler", 1, "Synchronous disk read stalls the thread."],
        ["<code>bcrypt.hashSync</code> on login", 1, "Use the async version, which runs off the main thread."],
        ["<code>await fetch(otherService)</code>", 0, "Network I/O is async."],
        ["Building a 50 MB report in a loop inside the request", 1, "Move to a worker thread or background job."],
        ["<code>JSON.parse</code> of a 200 MB file", 1, "Stream it instead."]],
        explain: "Async I/O is free; CPU work on the main thread is shared pain." },
      { t: "code", title: "Measure event loop delay", code: `import { monitorEventLoopDelay } from 'node:perf_hooks';
const h = monitorEventLoopDelay({ resolution: 20 });
h.enable();
setInterval(() => {
  logger.info({ p99_ms: h.percentile(99) / 1e6 }, 'event loop delay');
  h.reset();
}, 10_000);`, lang: "js", note: "If p99 delay jumps into hundreds of ms, something is blocking." },
      { t: "quiz", id: "nd1-x1", q: "Where should heavy CPU work (PDF generation for 1,000 pages) run?", options: ["In the request handler", "In a worker thread or a background job queue", "In a setTimeout", "In the browser"], answer: 1, explain: "Keep the main thread free for requests." },
      { t: "points", items: ["One JS thread: never block it.", "Async I/O is fine; sync APIs and heavy CPU are not.", "Worker threads or queues for CPU work.", "Monitor event loop delay."] },
      { t: "task", id: "nd1-t", text: "Search your API code for <code>Sync(</code> calls inside request handlers." }
    ] },
  { id: "nd2", title: "Project structure", sub: "Routes, services, repositories", minutes: 12, goal: "Organise an API so business logic is testable and swappable.",
    blocks: [
      { t: "story", title: "Thin routes, fat services", text: [
        "When all logic sits in the route handler, it's hard to test and impossible to reuse from a job or a queue consumer.",
        "Split into layers: <b>routes/controllers</b> (HTTP in and out), <b>services</b> (business rules), <b>repositories</b> (database). Group them by <b>feature</b> (vessels, crew), not by layer across the whole app." ] },
      { t: "code", title: "A feature folder", code: `src/
  app.js               // builds the express/fastify app (no listen) -> easy to test
  server.js            // listen + graceful shutdown
  config.js            // reads & validates env once
  vessels/
    vessels.routes.js      // parse request, call service, send response
    vessels.service.js     // rules: "can this user see this vessel?"
    vessels.repo.js        // SQL / Mongo queries only
    vessels.schema.js      // request/response validation
    vessels.test.js
  shared/ errors.js, logger.js, auth.js

// vessels.routes.js
router.get('/:id', auth(), async (req, res) => {
  const vessel = await vesselService.get(req.user, req.params.id);
  res.json(toVesselDto(vessel));
});`, lang: "js" },
      { t: "match", id: "nd2-m1", title: "Which layer?", prompt: "Match each piece of code to its layer.", pairs: [["Reading req.query and setting status codes", "Route/controller"], ["\"Superintendents only see their own fleet's vessels\"", "Service"], ["SELECT ... FROM vessels WHERE ...", "Repository"], ["Turning a DB row into the JSON clients receive", "DTO mapper"], ["Reading DATABASE_URL and failing fast if missing", "Config"]], explain: "Each layer has one job, so each is easy to test." },
      { t: "quiz", id: "nd2-x1", q: "Why export the app separately from <code>listen()</code>?", options: ["Style", "Tests can import the app and send requests without opening a real port", "Faster startup", "Required by Express"], answer: 1, explain: "supertest(app) works without a server." },
      { t: "points", items: ["Routes thin, services hold rules, repos hold queries.", "Folders by feature.", "app.js separate from server.js.", "Validate config once at startup."] },
      { t: "task", id: "nd2-t", text: "Pick one fat route handler in your API and sketch how to split it into service + repo." }
    ] }
  ] },
{ id: "u2", title: "Unit 2 · Correct and safe", name: "Validation, errors, auth", blurb: "Input checks, central error handling, authentication and authorisation.", badge: "Gatekeeper",
  lessons: [
  { id: "nd3", title: "Validation and error handling", sub: "Fail clearly, never crash", minutes: 14, goal: "Validate every input and handle errors in one place.",
    blocks: [
      { t: "story", title: "Trust nothing at the door", text: [
        "Every request body, query string and header is untrusted. Validate it with a schema (zod, Joi, or Fastify's JSON Schema) right at the edge, so services receive clean, typed data.",
        "Errors should flow to <b>one error handler</b> that logs the details and sends the client a safe, consistent response, never a stack trace. Expected errors (not found, invalid input) are not the same as bugs." ] },
      { t: "code", title: "Schema + central handler", code: `const NoonReport = z.object({
  vesselId: z.string().uuid(),
  reportedAt: z.coerce.date(),
  fuelMt: z.number().nonnegative().max(500),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

router.post('/noon-reports', auth(), async (req, res) => {
  const input = NoonReport.parse(req.body);          // throws ZodError if invalid
  res.status(201).json(await reports.create(req.user, input));
});

class AppError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

// last middleware
app.use((err, req, res, next) => {
  if (err instanceof z.ZodError) return res.status(400).json({ code: 'VALIDATION', issues: err.issues });
  if (err instanceof AppError) return res.status(err.status).json({ code: err.code, message: err.message });
  req.log.error({ err }, 'unhandled');               // full details in logs only
  res.status(500).json({ code: 'INTERNAL', message: 'Something went wrong', requestId: req.id });
});`, lang: "js", note: "Express 5 forwards rejected promises from async handlers to the error handler. On Express 4 you need a wrapper (or express-async-errors)." },
      { t: "spot", id: "nd3-sp", title: "Spot the problems", prompt: "Click every line with an error-handling or validation problem.", hint: "Think: what does the client see, and what happens to the process?", lines: [
        ["router.put('/crew/:id', async (req, res) => {", false, ""],
        ["  const crew = await Crew.findByIdAndUpdate(req.params.id, req.body);", true, "Writes the raw body: users can set any field (role, salary…). Validate and pick allowed fields."],
        ["  if (!crew) return res.status(200).json({ error: 'not found' });", true, "Wrong status: should be 404 so clients and monitoring understand it."],
        ["  res.json(crew);", false, ""],
        ["});", false, ""],
        ["app.use((err, req, res, next) => res.status(500).send(err.stack));", true, "Leaks the stack trace (paths, library versions) to clients."],
        ["process.on('uncaughtException', () => {});", true, "Swallowing it keeps a process in an unknown state running. Log, then exit and let the supervisor restart."]] },
      { t: "quiz", id: "nd3-x1", q: "Which status for a well-formed request that breaks a business rule (ETD before ETA)?", options: ["500", "400 or 422 with a clear code", "200 with error text", "404"], answer: 1, explain: "Client errors are 4xx; 5xx means the server failed." },
      { t: "points", items: ["Validate at the edge with a schema.", "One error handler; safe messages to clients, details in logs.", "Correct status codes.", "On unknown errors: log and restart, don't limp on."] },
      { t: "task", id: "nd3-t", text: "Find one endpoint that passes req.body straight to the database." }
    ] },
  { id: "nd4", title: "Authentication and authorisation", sub: "Who are you, and may you do this?", minutes: 14, goal: "Verify tokens correctly and check permissions on every resource.",
    blocks: [
      { t: "story", title: "Two different questions", text: [
        "<b>Authentication</b>: who is this? (verify the token). <b>Authorisation</b>: may <i>this</i> user do <i>this</i> to <i>this</i> record? Most real breaches come from the second: an endpoint that checks you're logged in but not whether the vessel belongs to your company.",
        "For JWTs: verify signature, issuer, audience and expiry, pin the allowed algorithms, keep access tokens short-lived, and never put secrets in the payload (it's only encoded, not encrypted)." ] },
      { t: "code", title: "Verify, then check ownership", code: `import { createRemoteJWKSet, jwtVerify } from 'jose';
const JWKS = createRemoteJWKSet(new URL(config.oidc.jwksUrl));

export const auth = () => async (req, res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) return res.status(401).end();
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: config.oidc.issuer, audience: 'fleet-api', algorithms: ['RS256'],
    });
    req.user = { id: payload.sub, companyId: payload.company_id, roles: payload.roles ?? [] };
    next();
  } catch { res.status(401).end(); }
};

// in the service: object-level check, every time
async function getVessel(user, id) {
  const v = await repo.findById(id);
  if (!v || v.companyId !== user.companyId) throw new AppError(404, 'NOT_FOUND', 'Vessel not found');
  return v;
}`, lang: "js", note: "Returning 404 (not 403) for other tenants' records avoids confirming they exist." },
      { t: "scenario", id: "nd4-c1", title: "The ID in the URL", prompt: "<code>GET /api/crew/:id/documents</code> checks the JWT. A user changes the id in the URL to another company's crew member and gets their passport scan. What's missing?", choices: [
        ["A stronger JWT secret", false, "The token was valid. Authentication worked."],
        ["An object-level authorisation check: does this crew member belong to the caller's company (and role)?", true, "This is Broken Object Level Authorization, the #1 API risk."],
        ["Rate limiting", false, "Helps against scraping, but one request was enough."]] },
      { t: "quiz", id: "nd4-x1", q: "Why pin <code>algorithms: ['RS256']</code> when verifying?", options: ["Speed", "Stops attacks that switch the token's algorithm (e.g. to none or HS256 with the public key)", "Required by Node", "Smaller tokens"], answer: 1, explain: "Never let the token choose how it's verified." },
      { t: "points", items: ["Authn = who; authz = may they, on this record.", "Verify signature, iss, aud, exp; pin algorithms.", "Check tenant/ownership in every service call.", "Short-lived access tokens; no secrets in JWT payloads."] },
      { t: "task", id: "nd4-t", text: "Pick three endpoints with an :id and confirm each checks ownership, not just login." }
    ] },
  { id: "nd5", title: "Calling other services", sub: "Timeouts, retries, idempotency", minutes: 12, goal: "Call external APIs without letting their problems become yours.",
    blocks: [
      { t: "story", title: "Every call can hang", text: [
        "A weather or AIS provider that hangs for 2 minutes will tie up your requests unless you set a <b>timeout</b>. Without one, a slow dependency becomes your outage.",
        "Retry only what's safe (idempotent reads, or writes with an <b>idempotency key</b>), with exponential backoff and jitter, and a limit." ] },
      { t: "code", title: "A careful outbound call", code: `async function getWeather(lat, lon, { retries = 2 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(\`\${config.weatherUrl}?lat=\${lat}&lon=\${lon}\`, {
        signal: AbortSignal.timeout(3000),          // never wait forever
      });
      if (res.status >= 500) throw new Error('upstream ' + res.status);
      if (!res.ok) throw new AppError(502, 'WEATHER_BAD_REQUEST', 'Weather lookup failed');
      return await res.json();
    } catch (err) {
      if (err instanceof AppError || attempt >= retries) throw err;
      const delay = 200 * 2 ** attempt + Math.random() * 100;    // backoff + jitter
      await new Promise(r => setTimeout(r, delay));
    }
  }
}`, lang: "js" },
      { t: "match", id: "nd5-m1", title: "Pattern → problem it solves", prompt: "Match each.", pairs: [["Timeout", "A hung dependency holding your requests forever"], ["Retry with backoff + jitter", "Brief network blips, without a thundering herd"], ["Idempotency key", "A retried payment/booking happening twice"], ["Circuit breaker", "Hammering a service that's already down"], ["Cache with a short TTL", "Calling the same slow API for the same data"]], explain: "Resilience is a set of small, boring habits." },
      { t: "quiz", id: "nd5-x1", q: "Is it safe to blindly retry <code>POST /bookings</code> after a timeout?", options: ["Yes", "Only with an idempotency key the server uses to detect duplicates", "Only twice", "Only on Mondays"], answer: 1, explain: "The first attempt may have succeeded." },
      { t: "points", items: ["Always set timeouts.", "Retry safe operations with backoff + jitter and a limit.", "Idempotency keys for retried writes.", "Circuit breakers for failing dependencies."] },
      { t: "task", id: "nd5-t", text: "List your API's outbound calls. Which have no timeout?" }
    ] }
  ] },
{ id: "u3", title: "Unit 3 · Run it well", name: "Observe, test, tune", blurb: "Logging, testing, performance, background work.", badge: "Performance Tuner",
  lessons: [
  { id: "nd6", title: "Logging and observability", sub: "Structured logs, request ids, metrics", minutes: 12, goal: "Make production problems findable in minutes.",
    blocks: [
      { t: "story", title: "Logs you can search", text: [
        "<code>console.log('error!!', x)</code> is useless at 3am. Use a <b>structured logger</b> (pino) that writes JSON with a level, a message, and fields you can filter on: requestId, userId, vesselId, durationMs.",
        "Add a <b>request id</b> to every log line of a request, and pass it to services you call. Add <b>metrics</b> (rate, errors, duration) and <b>traces</b> (OpenTelemetry) so you can see where time goes." ] },
      { t: "code", title: "pino with request ids and redaction", code: `import pino from 'pino';
import pinoHttp from 'pino-http';
import { randomUUID } from 'node:crypto';

export const logger = pino({
  level: config.logLevel,
  redact: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.passportNo'],
});
app.use(pinoHttp({
  logger,
  genReqId: (req, res) => {
    const id = req.headers['x-request-id'] ?? randomUUID();
    res.setHeader('x-request-id', id);
    return id;
  },
}));
// inside handlers:
req.log.info({ vesselId, rows: result.length }, 'noon reports loaded');`, lang: "js" },
      { t: "sort", id: "nd6-s1", title: "Good log line or bad?", prompt: "Sort these.", buckets: ["Good", "Bad"], short: ["Good", "Bad"], items: [
        ["<code>{level:'error', msg:'payment failed', requestId, orderId, provider:'x', status:502}</code>", 0, "Searchable and specific."],
        ["<code>console.log(req.body)</code> on every request", 1, "Leaks personal data and floods logs."],
        ["<code>logger.info('here')</code>", 1, "Means nothing later."],
        ["Logging the Authorization header to debug auth", 1, "Tokens in logs are credentials anyone with log access can use."],
        ["<code>{msg:'slow query', durationMs: 2300, query:'vessels.search'}</code>", 0, "Directly actionable."]],
        explain: "Log events with context; never log secrets or personal data." },
      { t: "quiz", id: "nd6-x1", q: "What does a request id let you do?", options: ["Authenticate users", "Find every log line (across services) for one failing request", "Speed up responses", "Cache results"], answer: 1, explain: "The thread that ties a story together." },
      { t: "points", items: ["Structured JSON logs with levels.", "Request id on every line, propagated downstream.", "Redact secrets and personal data.", "Metrics + traces for where time goes."] },
      { t: "task", id: "nd6-t", text: "Grep your API for console.log and for logged headers or bodies." }
    ] },
  { id: "nd7", title: "Testing APIs", sub: "Unit, integration, contract", minutes: 13, goal: "Test the API like a client would, with a real database.",
    blocks: [
      { t: "story", title: "Integration tests pay the most", text: [
        "For APIs, the most valuable tests send real HTTP requests to the app (supertest or Fastify's inject) against a <b>real database</b> (a test container or a throwaway schema), and check status, body and side effects.",
        "Unit test the tricky pure logic (rules, calculations). Mock only what you don't own: third-party HTTP calls." ] },
      { t: "code", title: "An integration test", code: `import request from 'supertest';
import { buildApp } from '../app.js';

let app, db;
beforeAll(async () => { db = await startTestDb(); app = buildApp({ db }); });
afterAll(() => db.stop());
beforeEach(() => db.reset());

test('cannot read another company\\'s vessel', async () => {
  const v = await db.seed.vessel({ companyId: 'B' });
  const res = await request(app)
    .get('/api/vessels/' + v.id)
    .set('Authorization', 'Bearer ' + tokenFor({ companyId: 'A' }));
  expect(res.status).toBe(404);
});

test('rejects a negative fuel value', async () => {
  const res = await request(app).post('/api/noon-reports')
    .set('Authorization', 'Bearer ' + tokenFor({ companyId: 'A' }))
    .send({ vesselId: crypto.randomUUID(), reportedAt: '2026-01-01', fuelMt: -5, lat: 0, lon: 0 });
  expect(res.status).toBe(400);
});`, lang: "js", note: "Node has a built-in runner (node --test) too; Jest/Vitest are fine. The pattern matters more than the runner." },
      { t: "match", id: "nd7-m1", title: "Which kind of test?", prompt: "Match each goal to a test type.", pairs: [["Fuel-consumption formula edge cases", "Unit test"], ["POST /noon-reports saves a row and returns 201", "Integration test with a real DB"], ["Mobile app and API agree on the vessel JSON shape", "Contract test (schema/OpenAPI)"], ["Login → create report → see it in the list", "A few end-to-end tests"]], explain: "Lots of integration tests for APIs; units for logic; few E2E." },
      { t: "quiz", id: "nd7-x1", q: "Why test authorisation (\"other company gets 404\") explicitly?", options: ["Coverage numbers", "It's the most common serious API bug and easy to break in refactors", "Required by Jest", "It's slow otherwise"], answer: 1, explain: "Security rules need tests like any feature." },
      { t: "points", items: ["Integration tests against a real DB give the most confidence.", "Test auth and validation paths, not just happy paths.", "Mock only third parties."] },
      { t: "task", id: "nd7-t", text: "Write one test that proves a user can't read another company's record." }
    ] },
  { id: "nd8", title: "Performance", sub: "Find the slow part, fix that", minutes: 13, goal: "Diagnose and fix slow endpoints methodically.",
    blocks: [
      { t: "story", title: "It's usually the database", text: [
        "Most slow Node endpoints are slow because of <b>queries</b>: N+1 loops, missing indexes, fetching 10,000 rows to show 20. Next come sequential awaits that could run in parallel, and huge JSON responses.",
        "Measure first: load test (autocannon, k6), trace where time goes, and profile CPU (<code>node --cpu-prof</code>, clinic.js) only if CPU is the bottleneck." ] },
      { t: "spot", id: "nd8-sp", title: "Why is this endpoint slow?", prompt: "Click every line that hurts performance.", hint: "Count the queries, and look for awaits that don't depend on each other.", lines: [
        ["const vessels = await repo.listVessels(companyId);           // 300 vessels", false, ""],
        ["for (const v of vessels) {", false, ""],
        ["  v.lastReport = await repo.lastNoonReport(v.id);", true, "N+1: 300 sequential queries. Fetch all latest reports in one query (DISTINCT ON / $group)."],
        ["}", false, ""],
        ["const alerts = await alertsApi.forCompany(companyId);", true, "Independent of the next call but awaited sequentially. Use Promise.all."],
        ["const crew = await crewApi.onboard(companyId);", false, ""],
        ["res.json({ vessels, alerts, crew, raw: await repo.allPositions(companyId) });", true, "Sends every historical position: a huge payload. Paginate or send only what the screen needs."]] },
      { t: "code", title: "Fixed", code: `const [vessels, latest, alerts, crew] = await Promise.all([
  repo.listVessels(companyId),
  repo.latestNoonReports(companyId),     // one query for all vessels
  alertsApi.forCompany(companyId),
  crewApi.onboard(companyId),
]);
const byVessel = new Map(latest.map(r => [r.vesselId, r]));
res.json({
  vessels: vessels.map(v => ({ ...toDto(v), lastReport: byVessel.get(v.id) ?? null })),
  alerts, crew,
});`, lang: "js" },
      { t: "quiz", id: "nd8-x1", q: "First step when an endpoint is slow?", options: ["Add caching everywhere", "Measure: count queries and time each part", "Rewrite in Go", "Add more servers"], answer: 1, explain: "Fix the actual bottleneck." },
      { t: "points", items: ["Kill N+1 queries; add the right indexes.", "Promise.all for independent work.", "Paginate and trim payloads.", "Measure before and after."] },
      { t: "task", id: "nd8-t", text: "Turn on query logging locally and count queries for your busiest endpoint." }
    ] },
  { id: "nd9", title: "Background jobs and graceful shutdown", sub: "Queues, retries, SIGTERM", minutes: 12, goal: "Move slow work out of requests and deploy without dropping requests.",
    blocks: [
      { t: "story", title: "Don't make users wait for emails", text: [
        "Sending emails, generating PDFs, syncing with external systems: put them on a <b>queue</b> (BullMQ with Redis, Azure Service Bus) and process them in workers, with retries and a dead-letter queue for jobs that keep failing.",
        "When a container is replaced during deploy it gets <b>SIGTERM</b>. A graceful shutdown stops accepting new requests, finishes in-flight ones, closes DB connections, then exits." ] },
      { t: "code", title: "Graceful shutdown", code: `const server = app.listen(config.port);

async function shutdown(signal) {
  logger.info({ signal }, 'shutting down');
  server.close(async () => {                 // stop accepting, wait for in-flight requests
    await Promise.allSettled([db.end(), queue.close(), redis.quit()]);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 25_000).unref();   // hard limit before the platform kills us
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);`, lang: "js" },
      { t: "sort", id: "nd9-s1", title: "Request or background job?", prompt: "Where should this work happen?", buckets: ["In the request", "Background job"], short: ["Request", "Job"], items: [
        ["Validate and save a noon report", 0, "Fast and the user needs the result."],
        ["Email 40 crew members about a schedule change", 1, "Slow, retryable, user doesn't need to wait."],
        ["Generate a 300-page audit PDF", 1, "CPU-heavy and slow."],
        ["Return the vessel list", 0, "Read and respond."],
        ["Sync certificates to an external class society API", 1, "External, flaky, retryable."]],
        explain: "Respond fast; do the slow stuff reliably in the background." },
      { t: "quiz", id: "nd9-x1", q: "Jobs that fail after all retries should…", options: ["Disappear", "Go to a dead-letter queue with an alert", "Retry forever", "Crash the worker"], answer: 1, explain: "Someone needs to look at them." },
      { t: "points", items: ["Queues + workers for slow or flaky work.", "Retries with backoff, idempotent jobs, dead-letter queue.", "Handle SIGTERM: stop, drain, close, exit."] },
      { t: "task", id: "nd9-t", text: "Check whether your API handles SIGTERM. Deploys may be cutting requests off." }
    ] }
  ] },
{ id: "u4", title: "Unit 4 · Capstone", name: "Harden an endpoint", blurb: "Everything, on real code.", badge: "Backend Lead",
  lessons: [
  { id: "nd10", title: "Capstone: harden a real endpoint", sub: "Everything, together", minutes: 20, goal: "Take one endpoint from \"works\" to \"production-grade\".",
    blocks: [
      { t: "story", title: "Your endpoint", text: ["Pick an important endpoint in your API. Go through the checklist below, fixing one thing per small PR, with a test for each fix." ] },
      { t: "order", id: "nd10-o1", title: "A hardening order", prompt: "Put these in a sensible order.", steps: ["Write integration tests for current behaviour (happy path + auth)", "Validate all input with a schema", "Add object-level authorisation and a test proving it", "Move errors to the central handler with correct status codes", "Add timeouts/retries on outbound calls", "Fix N+1 queries and parallelise independent work", "Add structured logs with request id; check nothing sensitive is logged", "Load test before/after and record the numbers"], hint: "Tests first, then safety, then speed.", explain: "Safety fixes come before performance tweaks." },
      { t: "task", id: "nd10-t1", text: "Harden one real endpoint with the checklist." },
      { t: "task", id: "nd10-t2", text: "Turn the checklist into a PR template section for backend changes." },
      { t: "quiz", id: "nd10-x1", q: "Which fix comes first?", options: ["Caching", "Missing object-level authorisation", "Renaming variables", "Upgrading Node"], answer: 1, explain: "A data leak beats a slow page in severity." },
      { t: "points", items: ["Tests → validation → authz → errors → resilience → performance → observability.", "Then continue to Unit 5 (advanced), or take the Final exam tab."] }
    ] }
  ] },
{ id: "u5", title: "Unit 5 · Advanced", name: "Production-grade Node", blurb: "Streams, caching, API design and versioning, rate limiting, tracing, hardening and data migrations.", badge: "Backend Architect",
  lessons: [
  { id: "nd11", title: "Streams and large data", sub: "Export a million rows without crashing", minutes: 13, goal: "Process big files and query results with constant memory.",
    blocks: [
      { t: "story", title: "Drink from a tap, not a swimming pool", text: [
        "Loading a 1M-row export into an array, then <code>JSON.stringify</code>-ing it, can use gigabytes of memory and block the event loop. <b>Streams</b> process data piece by piece: read a chunk, transform it, write it, repeat.",
        "<code>pipeline()</code> connects streams and handles errors and cleanup. It also respects <b>backpressure</b>: if the client downloads slowly, reading from the database slows down too, instead of buffering everything in memory." ] },
      { t: "code", title: "Stream a CSV export from Postgres", code: `import { pipeline } from 'node:stream/promises';
import QueryStream from 'pg-query-stream';
import { stringify } from 'csv-stringify';

router.get('/voyages/export.csv', auth(), async (req, res) => {
  const client = await pool.connect();
  try {
    const rows = client.query(new QueryStream(
      'SELECT id, vessel_id, departed_at, fuel_mt FROM voyages WHERE company_id = $1',
      [req.user.companyId], { batchSize: 1000 }));
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="voyages.csv"');
    await pipeline(rows, stringify({ header: true }), res);   // constant memory, backpressure
  } finally {
    client.release();
  }
});`, lang: "js", note: "MongoDB cursors are async iterables too: <code>Readable.from(collection.find(q))</code>." },
      { t: "sort", id: "nd11-s1", title: "Streams or buffer?", prompt: "Sort these.", buckets: ["Stream it", "Fine to buffer"], short: ["Stream", "Buffer"], items: [
        ["Exporting 1M voyages as CSV", 0, "Too big for memory."],
        ["Returning 20 vessels for a page", 1, "Small and simple."],
        ["Uploading a 500 MB survey video to blob storage", 0, "Pipe the request straight through."],
        ["Parsing a 2 KB JSON body", 1, "Tiny."],
        ["Importing a 300 MB AIS position file", 0, "Read line by line."]],
        explain: "Stream when size is large or unknown." },
      { t: "quiz", id: "nd11-x1", q: "What does backpressure do?", options: ["Compresses data", "Slows the producer when the consumer can't keep up, so memory stays flat", "Retries errors", "Encrypts streams"], answer: 1, explain: "pipeline() handles it for you." },
      { t: "points", items: ["Streams for big or unknown-size data.", "pipeline() for errors, cleanup and backpressure.", "DB cursors/query streams instead of loading all rows."] },
      { t: "task", id: "nd11-t", text: "Find an export endpoint that builds a big array in memory." }
    ] },
  { id: "nd12", title: "Caching with Redis", sub: "Fast reads without stale surprises", minutes: 13, goal: "Add caching that stays correct.",
    blocks: [
      { t: "story", title: "Two hard problems", text: [
        "Caching makes repeated reads fast (vessel lists, port data, reference tables). The hard part is <b>invalidation</b>: when data changes, the cache must not keep serving old values for too long.",
        "The common pattern is <b>cache-aside</b>: check the cache, otherwise load from the DB and store with a TTL. On writes, delete the affected keys. Always include the tenant in keys, or one company may see another's data." ] },
      { t: "code", title: "Cache-aside with tenant-safe keys", code: `async function getVesselList(companyId) {
  const key = \`company:\${companyId}:vessels:v1\`;       // tenant + version in the key
  const hit = await redis.get(key);
  if (hit) return JSON.parse(hit);

  const vessels = await repo.listVessels(companyId);
  await redis.set(key, JSON.stringify(vessels), { EX: 300 });   // TTL = safety net
  return vessels;
}

async function updateVessel(companyId, id, patch) {
  await repo.update(companyId, id, patch);
  await redis.del(\`company:\${companyId}:vessels:v1\`);          // invalidate on write
}`, lang: "js" },
      { t: "spot", id: "nd12-sp", title: "Spot the caching bugs", prompt: "Click every risky line.", hint: "Tenants, TTLs and what gets cached.", lines: [
        ["const key = 'vessels:list';", true, "No tenant in the key: company A's list can be served to company B."],
        ["await redis.set(key, data);", true, "No TTL: a missed invalidation means stale data forever."],
        ["await redis.set(`user:${id}:profile`, JSON.stringify(profile), { EX: 600 });", false, ""],
        ["await redis.set(`session:${token}`, JSON.stringify({ password: user.password }));", true, "Never cache secrets or password hashes."],
        ["await redis.del(`company:${cid}:vessels:v1`);", false, ""]] },
      { t: "quiz", id: "nd12-x1", q: "Why put a version (v1) in cache keys?", options: ["Style", "When the cached shape changes, bumping the version avoids reading old-format data", "Redis requires it", "Faster lookups"], answer: 1, explain: "Deploys don't need a cache flush." },
      { t: "points", items: ["Cache-aside + TTL + delete on write.", "Tenant id and version in every key.", "Never cache secrets.", "Measure hit rate."] },
      { t: "task", id: "nd12-t", text: "Pick one slow, frequently read endpoint and design its cache key and invalidation." }
    ] },
  { id: "nd13", title: "API design and versioning", sub: "Contracts that last", minutes: 13, goal: "Design consistent APIs and change them without breaking old apps.",
    blocks: [
      { t: "story", title: "Old apps live on ships for months", text: [
        "Your API is a contract with the Angular app, Android and iOS apps (including versions installed months ago), and maybe partners. Good contracts are consistent (naming, errors, pagination), documented (OpenAPI), and changed carefully.",
        "Safe changes are <b>additive</b>: new fields, new endpoints, new optional parameters. Breaking changes (renaming or removing fields, changing types or meanings) need a new version and a deprecation period." ] },
      { t: "sort", id: "nd13-s1", title: "Breaking or safe?", prompt: "Sort these API changes.", buckets: ["Safe (additive)", "Breaking"], short: ["Safe", "Breaking"], items: [
        ["Add an optional <code>imo</code> field to the vessel response", 0, "Old clients ignore it."],
        ["Rename <code>eta</code> to <code>estimatedArrival</code>", 1, "Old clients lose the value."],
        ["Add a new endpoint <code>GET /v1/vessels/{id}/emissions</code>", 0, "Nothing existing changes."],
        ["Change <code>fuel</code> from tonnes to litres, same field", 1, "Same name, different meaning: silent wrong data."],
        ["Make an optional request field required", 1, "Old clients don't send it."],
        ["Add a new enum value clients must understand", 1, "Old clients may crash on unknown values unless built to tolerate them."]],
        explain: "Additive is safe; everything else needs versioning." },
      { t: "code", title: "Consistent pagination and errors", code: `GET /api/v1/vessels?limit=50&cursor=eyJpZCI6IjQyIn0
200 { "items": [...], "nextCursor": "eyJpZCI6IjkyIn0" }

400 { "code": "VALIDATION", "message": "fuelMt must be >= 0",
      "issues": [{ "path": "fuelMt", "message": "must be >= 0" }] }

// Deprecating: keep v1 working, announce, measure usage, then remove
res.setHeader('Deprecation', 'true');
res.setHeader('Sunset', 'Wed, 30 Jun 2027 00:00:00 GMT');`, lang: "js", note: "Cursor pagination stays fast and stable on big tables; offset pagination gets slow and skips rows when data changes." },
      { t: "quiz", id: "nd13-x1", q: "Before removing a deprecated API version you should…", options: ["Just delete it", "Measure who still calls it (e.g. by app version) and wait until usage is near zero", "Email once", "Rename it"], answer: 1, explain: "Data tells you when it's safe." },
      { t: "points", items: ["Consistent names, errors and pagination; OpenAPI docs.", "Additive changes only within a version.", "Deprecation headers + usage measurement before removal.", "Cursor pagination for big lists."] },
      { t: "task", id: "nd13-t", text: "Check whether your API has an OpenAPI spec that matches reality." }
    ] },
  { id: "nd14", title: "Rate limiting and abuse protection", sub: "Protect the API from floods", minutes: 11, goal: "Limit requests fairly and protect expensive endpoints.",
    blocks: [
      { t: "story", title: "One noisy neighbour", text: [
        "One buggy app version retrying in a tight loop, or one scraper, can overwhelm your API for everyone. <b>Rate limits</b> cap requests per user, tenant or IP per time window, with stricter limits on expensive or sensitive endpoints (login, exports, AI calls).",
        "With several API instances, limits must be shared (e.g. in Redis) or enforced at the gateway (Azure API Management, Front Door)." ] },
      { t: "code", title: "Different limits for different routes", code: `import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';

const store = new RedisStore({ sendCommand: (...args) => redis.sendCommand(args) });

app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, store,
  keyGenerator: (req) => req.user?.id ?? req.ip, standardHeaders: 'draft-7' }));

app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60_000, limit: 10, store }));
app.use('/api/exports', rateLimit({ windowMs: 60 * 60_000, limit: 20, store }));
// clients get 429 Too Many Requests + RateLimit headers`, lang: "js" },
      { t: "match", id: "nd14-m1", title: "Endpoint → protection", prompt: "Match each.", pairs: [["Login", "Strict per-IP and per-account limits"], ["Big exports", "Low limit + background job"], ["Normal reads", "Generous per-user limit"], ["Expensive AI summary", "Per-tenant quota"]], explain: "Limits follow cost and risk." },
      { t: "quiz", id: "nd14-x1", q: "Why store rate-limit counters in Redis with 4 API instances?", options: ["Speed", "Otherwise each instance counts separately and the real limit is 4× higher", "Required by Express", "Security headers"], answer: 1, explain: "Shared state for a shared limit." },
      { t: "points", items: ["Per-user/tenant limits, stricter on costly routes.", "Shared store or gateway with several instances.", "Return 429 with limit headers; clients back off."] },
      { t: "task", id: "nd14-t", text: "Check whether your login endpoint has any rate limit." }
    ] },
  { id: "nd15", title: "Tracing with OpenTelemetry", sub: "See a request across services", minutes: 12, goal: "Instrument Node services to find where time goes.",
    blocks: [
      { t: "story", title: "The parcel tracker", text: [
        "A slow request might pass through the gateway, the vessel API, Postgres, Redis and an external weather API. Logs show pieces; a <b>trace</b> shows the whole journey as a timeline of <b>spans</b>.",
        "<b>OpenTelemetry</b> is the vendor-neutral standard. Auto-instrumentation covers HTTP, Express, pg, MongoDB and Redis; you add custom spans for important business steps. Traces can go to Azure Monitor/Application Insights, Datadog, Grafana and others." ] },
      { t: "code", title: "Set up once, add spans where it matters", code: `// tracing.js, loaded first: node --import ./tracing.js server.js
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

new NodeSDK({
  serviceName: 'fleet-api',
  traceExporter: new OTLPTraceExporter(),          // endpoint from OTEL_EXPORTER_OTLP_ENDPOINT
  instrumentations: [getNodeAutoInstrumentations()],
}).start();

// custom span
import { trace } from '@opentelemetry/api';
const tracer = trace.getTracer('fleet-api');
await tracer.startActiveSpan('calculate-emissions', async (span) => {
  span.setAttribute('vessel.id', vesselId);
  try { return await calc(vesselId); } finally { span.end(); }
});`, lang: "js" },
      { t: "quiz", id: "nd15-x1", q: "A trace shows 1,800 ms total: 1,650 ms in 120 identical pg spans. Problem?", options: ["Slow network", "An N+1 query pattern", "Redis down", "CPU bound"], answer: 1, explain: "Traces make N+1 obvious." },
      { t: "points", items: ["Traces = the request's journey as spans.", "OpenTelemetry auto-instrumentation + a few custom spans.", "Correlate trace ids with logs."] },
      { t: "task", id: "nd15-t", text: "Find out whether your services already send traces somewhere, and open one slow request." }
    ] },
  { id: "nd16", title: "Hardening and safe migrations", sub: "Headers, dependencies, zero-downtime DB changes", minutes: 13, goal: "Ship security basics and change schemas without downtime.",
    blocks: [
      { t: "story", title: "Small habits, big protection", text: [
        "Security headers (helmet), body size limits, strict CORS, no stack traces, dependencies kept current, running as a non-root user in containers. None is exciting; together they block a lot.",
        "Database migrations during rolling deploys must work with both the old and the new code running at once: <b>expand, migrate, contract</b>." ] },
      { t: "code", title: "Baseline hardening", code: `app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '100kb' }));
app.use(cors({ origin: ['https://fleet.example'], credentials: true }));

# Dockerfile
FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node                     # not root
CMD ["node", "server.js"]`, lang: "js" },
      { t: "order", id: "nd16-o1", title: "Rename a column with zero downtime", prompt: "Order the expand–migrate–contract steps for renaming eta → estimated_arrival.", steps: ["Add the new column estimated_arrival (nullable)", "Deploy code that writes both columns and reads the new one with fallback to the old", "Backfill estimated_arrival from eta in batches", "Deploy code that only uses estimated_arrival", "Drop the old eta column in a later release"], hint: "Never remove something running code still uses.", explain: "At every moment, both the old and new app versions work." },
      { t: "quiz", id: "nd16-x1", q: "Why not rename the column in a single migration during deploy?", options: ["SQL can't", "Old instances still running during the rollout would break", "It's slower", "Postgres forbids it"], answer: 1, explain: "Rolling deploys mean two versions at once." },
      { t: "points", items: ["helmet, body limits, strict CORS, no x-powered-by, non-root containers.", "Dependency scanning and updates.", "Expand → migrate → contract for schema changes."] },
      { t: "task", id: "nd16-t", text: "Check your last schema migration: would it break old instances during a rolling deploy?" }
    ] }
  ] }
  ]
};

COURSE.exam = { title: "Node.js Backend final exam", pass: 80, questions: [
  { topic: "Event loop", q: "What blocks all requests in Node?", options: ["await db.query", "Synchronous CPU-heavy work on the main thread", "await fetch", "setTimeout"], answer: 1, explain: "One JS thread." },
  { topic: "Event loop", q: "Where should a 1,000-page PDF be generated?", options: ["In the handler", "A worker thread or background job", "In a setTimeout", "In middleware"], answer: 1, explain: "Keep the main thread free." },
  { topic: "Structure", q: "Business rules like \"only own fleet\" belong in…", options: ["Routes", "Services", "SQL views only", "The client"], answer: 1, explain: "Testable, reusable." },
  { topic: "Structure", q: "Why separate app.js from server.js?", options: ["Style", "Tests can use the app without listening on a port", "Speed", "Express requires it"], answer: 1, explain: "supertest(app)." },
  { topic: "Validation", q: "Passing req.body straight to findByIdAndUpdate allows…", options: ["Nothing bad", "Mass assignment of fields like role", "Faster saves", "Better logs"], answer: 1, explain: "Validate and pick allowed fields." },
  { topic: "Errors", q: "What should a 500 response contain?", options: ["The stack trace", "A generic message and a request id", "The SQL", "Nothing at all"], answer: 1, explain: "Details stay in logs." },
  { topic: "Errors", q: "After an uncaughtException, the process should…", options: ["Keep running silently", "Log it and exit so the supervisor restarts it", "Retry the request", "Ignore it"], answer: 1, explain: "Unknown state is dangerous." },
  { topic: "Auth", q: "A logged-in user reads another company's record by changing the id. That's…", options: ["Weak password", "Broken object-level authorization", "CSRF", "XSS"], answer: 1, explain: "Check ownership every time." },
  { topic: "Auth", q: "Why pin JWT algorithms when verifying?", options: ["Speed", "Prevent algorithm-switching attacks", "Smaller tokens", "Caching"], answer: 1, explain: "The token mustn't choose." },
  { topic: "Auth", q: "JWT payloads are…", options: ["Encrypted", "Only encoded: anyone can read them", "Hashed", "Secret"], answer: 1, explain: "No secrets inside." },
  { topic: "Resilience", q: "Every outbound HTTP call needs…", options: ["A retry loop forever", "A timeout", "A cache", "A new connection"], answer: 1, explain: "Hung calls become outages." },
  { topic: "Resilience", q: "Safely retrying a POST that creates a booking needs…", options: ["Nothing", "An idempotency key", "A longer timeout", "GET instead"], answer: 1, explain: "Avoid duplicates." },
  { topic: "Resilience", q: "Why add jitter to retry backoff?", options: ["Looks random", "Prevents all clients retrying at the same instant", "Faster", "Required by HTTP"], answer: 1, explain: "No thundering herd." },
  { topic: "Logging", q: "Best log line?", options: ["console.log('here')", "JSON with level, message, requestId and relevant ids", "The full request body", "The Authorization header"], answer: 1, explain: "Searchable and safe." },
  { topic: "Logging", q: "What does a request id enable?", options: ["Auth", "Following one request across all logs and services", "Caching", "Compression"], answer: 1, explain: "Tracing a story." },
  { topic: "Testing", q: "Most valuable API tests?", options: ["Snapshot of source code", "Integration tests hitting the app with a real DB", "Only unit tests with mocks", "Manual Postman clicks"], answer: 1, explain: "Real behaviour." },
  { topic: "Performance", q: "Looping over 300 vessels with a query each is…", options: ["Fine", "An N+1 problem", "Caching", "Pagination"], answer: 1, explain: "One query for all." },
  { topic: "Performance", q: "Two independent API calls should be…", options: ["Awaited one after another", "Run with Promise.all", "Cached forever", "Moved to the client"], answer: 1, explain: "Parallel." },
  { topic: "Jobs", q: "Jobs failing after all retries go…", options: ["Nowhere", "To a dead-letter queue with an alert", "Back to the front forever", "To the logs only"], answer: 1, explain: "Someone must look." },
  { topic: "Shutdown", q: "On SIGTERM, a good server…", options: ["Exits immediately", "Stops accepting, finishes in-flight requests, closes connections, exits", "Ignores it", "Restarts itself"], answer: 1, explain: "No dropped requests during deploys." },
  { topic: "Streams", q: "Exporting 1M rows as CSV safely needs…", options: ["A big array", "A DB cursor/stream piped to the response with pipeline()", "More RAM", "JSON.stringify"], answer: 1, explain: "Constant memory with backpressure." },
  { topic: "Caching", q: "A cache key 'vessels:list' in a multi-tenant API…", options: ["Is fine", "Can leak one company's data to another", "Is faster", "Is required"], answer: 1, explain: "Include the tenant id." },
  { topic: "API design", q: "Which change is safe within an API version?", options: ["Renaming a field", "Adding an optional field", "Changing units of a field", "Making a field required"], answer: 1, explain: "Additive only." },
  { topic: "Rate limits", q: "With 4 instances and in-memory counters, a limit of 100/min is effectively…", options: ["100", "Up to 400", "25", "Unlimited"], answer: 1, explain: "Share counters in Redis or at the gateway." },
  { topic: "Migrations", q: "Renaming a column with zero downtime uses…", options: ["One ALTER during deploy", "Expand, migrate, contract over several releases", "A maintenance window always", "A new database"], answer: 1, explain: "Old and new code must both work." }
] };
