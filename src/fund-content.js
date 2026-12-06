/* ================= Programming Fundamentals for the AI Era: course content ================= */
const COURSE = {
  key: "fund-course",
  title: "Programming Fundamentals",
  tagline: "The judgment AI can't give you: structures, design, clean code, debugging, concurrency",
  accent: ["#4338ca", "#e4e3fb", "#9b97f0", "#1d1b3f"],
  head: '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Programming Fundamentals</title>',
  heroEyebrow: "Fundamentals for the AI era",
  heroTitle: "Know when the AI's code is wrong",
  heroText: "14 lessons on the fundamentals that let you judge and improve code, whoever wrote it: complexity and data structures in real code, problem solving, OOP and SOLID, design patterns, clean code, refactoring, debugging, concurrency and performance. Examples in TypeScript, Kotlin and Swift, all on fleet data.",
  cheers: ["That's the judgment AI can't fake.", "Cleaner code, calmer reviews.", "One more bug you'll catch in review.", "Fundamentals: compounding interest."],
  levels: [{ name: "Coder", xp: 0 }, { name: "Problem Solver", xp: 130 }, { name: "Designer", xp: 300 }, { name: "Refactorer", xp: 480 }, { name: "Debugger", xp: 680 }, { name: "Craftsperson", xp: 900 }],
  shuffleQuizzes: true,
  widgets: {},
  acts: {},
  units: [
/* ===================== UNIT 1 ===================== */
{ id: "u1", title: "Unit 1 · Data structures and algorithms", name: "Fast code by design", blurb: "Complexity, choosing structures, sorting and searching, trees and graphs, problem solving.", badge: "Problem Solver",
  lessons: [
  { id: "fd1", title: "Big-O for real code", sub: "Why some code gets slow only in production", minutes: 13, goal: "Estimate how code scales and spot accidental slowness.",
    blocks: [
      { t: "story", title: "Fast on your laptop, slow for the big customer", text: [
        "With 10 test vessels everything is fast. The biggest customer has 400 vessels and 2 million noon reports, and the same screen takes 40 seconds. The code didn't change; the input size did.",
        "<b>Big-O</b> describes how work grows with input size <i>n</i>. You don't need the maths, only the instinct: one loop is O(n); a loop inside a loop is O(n²); a lookup in a Map or Set is O(1); sorting is O(n log n); a database query inside a loop is O(n) round trips, often the slowest of all." ] },
      { t: "table", title: "What it means at fleet scale (n = 10,000 reports)", head: ["Complexity", "Typical code", "Rough operations"], rows: [
        ["O(1)", "map.get(id), set.has(id)", "1"],
        ["O(log n)", "binary search in a sorted array, a B-tree index lookup", "~14"],
        ["O(n)", "one pass over the list", "10,000"],
        ["O(n log n)", "sorting", "~140,000"],
        ["O(n²)", "for each report, scan all reports", "100,000,000"],
        ["n × network call", "await db.query() inside a loop", "10,000 round trips (seconds to minutes)"]] },
      { t: "spot", id: "fd1-sp", title: "Find the hidden O(n²)", prompt: "This function runs in 50 ms in tests and 30 s in production. Click every line that makes it scale badly.", hint: "Look for searches inside loops.", lines: [
        ["function attachLatestReport(vessels: Vessel[], reports: NoonReport[]) {", false, ""],
        ["  for (const v of vessels) {", false, ""],
        ["    const mine = reports.filter(r => r.vesselId === v.id);", true, "Scans all reports for every vessel: vessels × reports. Group reports by vesselId once (Map) before the loop."],
        ["    mine.sort((a, b) => b.at.localeCompare(a.at));", false, ""],
        ["    v.latest = mine[0];", false, ""],
        ["    if (!activeIds.includes(v.id)) v.inactive = true;", true, "Array.includes is a linear scan inside a loop. Use a Set for activeIds."],
        ["  }", false, ""],
        ["}", false, ""]] },
      { t: "code", title: "Same result, linear time", code: `function attachLatestReport(vessels: Vessel[], reports: NoonReport[], activeIds: string[]) {
  const latest = new Map<string, NoonReport>();          // one pass: O(reports)
  for (const r of reports) {
    const cur = latest.get(r.vesselId);
    if (!cur || r.at > cur.at) latest.set(r.vesselId, r);
  }
  const active = new Set(activeIds);                       // O(1) lookups
  for (const v of vessels) {                               // O(vessels)
    v.latest = latest.get(v.id);
    v.inactive = !active.has(v.id);
  }
}`, lang: "ts", note: "Even better: let the database do it (DISTINCT ON / $group in DB Mastery) and only fetch the latest rows." },
      { t: "quiz", id: "fd1-x1", q: "Which change matters most for 400 vessels × 5,000 reports each?", options: ["Using for…of instead of forEach", "Replacing a filter-inside-a-loop with a Map built once", "Shorter variable names", "Using const instead of let"], answer: 1, explain: "Changing the complexity class beats micro-optimisations by orders of magnitude." },
      { t: "points", items: ["Think in growth: O(1), O(log n), O(n), O(n log n), O(n²).", "Search inside a loop = hidden O(n²). Build a Map or Set first.", "Network or DB calls inside loops are the worst offenders.", "Test with production-sized data."] },
      { t: "task", id: "fd1-t", text: "Search your codebase for .filter( or .find( inside a for loop over a large list. Measure it with realistic data." }
    ] },
  { id: "fd2", title: "Choosing the right data structure", sub: "Array, Map, Set, queue, stack, heap", minutes: 13, goal: "Pick the structure that makes the main operation cheap.",
    blocks: [
      { t: "story", title: "Ask: what will I do most often?", text: [
        "Every data structure makes some operations cheap and others expensive. Choose by the operation you'll do most: look up by id? Check membership? Keep things in order? Always take the smallest or most urgent item?",
        "The same choices exist in every language: TypeScript <code>Map</code>/<code>Set</code>, Kotlin <code>HashMap</code>/<code>HashSet</code>/<code>ArrayDeque</code>/<code>PriorityQueue</code>, Swift <code>Dictionary</code>/<code>Set</code>/<code>Array</code>." ] },
      { t: "match", id: "fd2-m1", title: "Need → structure", prompt: "Match each need to the best structure.", pairs: [["Look up a vessel by id thousands of times", "Map / Dictionary"], ["Check whether a certificate type is allowed for a rank", "Set"], ["Process offline sync uploads in the order they were made", "Queue (FIFO)"], ["Undo the last edits in a form, most recent first", "Stack (LIFO)"], ["Always pick the job with the earliest due date next", "Priority queue (heap)"], ["Show noon reports in time order and scroll through them", "Sorted array / list"]], explain: "The right structure turns the main operation into O(1) or O(log n)." },
      { t: "code", title: "Same idea, three languages", code: `// TypeScript
const byId = new Map(vessels.map(v => [v.id, v]));
const allowed = new Set(['CoC', 'GMDSS', 'Medical']);

// Kotlin
val byId: Map<String, Vessel> = vessels.associateBy { it.id }
val dueJobs = PriorityQueue<Job>(compareBy { it.dueDate })   // poll() = earliest due

// Swift
let byId = Dictionary(uniqueKeysWithValues: vessels.map { ($0.id, $0) })
let allowed: Set<String> = ["CoC", "GMDSS", "Medical"]`, lang: "kotlin" },
      { t: "scenario", id: "fd2-c1", title: "The slow offline queue", prompt: "The Android app keeps pending uploads in an ArrayList and removes the first item with <code>removeAt(0)</code> after each upload. With 5,000 queued items after a long voyage, syncing is slow. Why, and what's the fix?", choices: [
        ["The network is slow; nothing to fix in code", false, "The list operation itself is the problem here."],
        ["removeAt(0) shifts every remaining element: O(n) per upload, O(n²) total. Use an ArrayDeque (or the Room table ordered by id) and remove from the head in O(1)", true, "A queue structure makes 'take the oldest' cheap."],
        ["Use a HashMap instead", false, "A map doesn't keep insertion order semantics for a queue in the way you need, and doesn't fix the shifting."]] },
      { t: "quiz", id: "fd2-x1", q: "Why is <code>array.includes(x)</code> fine for 5 items but bad for 50,000?", options: ["It isn't", "It scans every element (O(n)); a Set lookup is O(1) on average", "Arrays can't hold 50,000 items", "includes is deprecated"], answer: 1, explain: "Constant factors don't matter at 5 items; complexity matters at 50,000." },
      { t: "points", items: ["Choose by the most frequent operation.", "Map for lookup by key, Set for membership.", "Queue for FIFO, stack for LIFO, heap for 'most urgent first'.", "Removing from the front of an array is O(n)."] },
      { t: "task", id: "fd2-t", text: "Find one place where your code searches a list by id repeatedly. Replace it with a Map and measure." }
    ] },
  { id: "fd3", title: "Sorting, searching and windows", sub: "Binary search, top-k, two pointers, sliding window", minutes: 14, goal: "Use the classic techniques that solve most everyday algorithm problems.",
    blocks: [
      { t: "story", title: "Four techniques cover a lot", text: [
        "Most real algorithm problems use a few patterns. <b>Binary search</b> finds something in sorted data in O(log n). <b>Top-k</b> picks the k biggest without sorting everything. <b>Two pointers</b> walks two sorted lists together. A <b>sliding window</b> looks at a moving range, like \"fuel used in any 24 hours\".",
        "In everyday work you mostly <i>recognise</i> the pattern, then use a library function or a database query. In interviews you'll be asked to write them." ] },
      { t: "code", title: "Sliding window: highest fuel use in any 24 hours", code: `// reports sorted by time; each has hours since previous report and fuel used in that period
function maxFuelIn24h(reports: { at: number; fuelMt: number }[]): number {
  let best = 0, sum = 0, start = 0;
  for (let end = 0; end < reports.length; end++) {
    sum += reports[end].fuelMt;                                   // grow the window
    while (reports[end].at - reports[start].at > 24 * 3600_000) {
      sum -= reports[start].fuelMt; start++;                      // shrink from the left
    }
    best = Math.max(best, sum);
  }
  return best;                                                    // O(n), not O(n²)
}

// Binary search: first report at or after a timestamp (array sorted by 'at')
function firstAtOrAfter(reports: { at: number }[], t: number): number {
  let lo = 0, hi = reports.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (reports[mid].at < t) lo = mid + 1; else hi = mid; }
  return lo;
}`, lang: "ts" },
      { t: "match", id: "fd3-m1", title: "Problem → technique", prompt: "Match each problem to the technique.", pairs: [["Find the noon report closest to a given time in a sorted list", "Binary search"], ["Top 10 vessels by fuel consumption out of 400", "Top-k (heap or partial sort; or ORDER BY … LIMIT)"], ["Merge two sorted lists of port calls", "Two pointers"], ["Longest stretch of days without a defect report", "Sliding window"], ["Detect duplicate certificate numbers", "Set (hashing)"]], explain: "Recognising the pattern is most of the work." },
      { t: "quiz", id: "fd3-x1", q: "Binary search only works if…", options: ["The data is small", "The data is sorted by the key you search on", "You use recursion", "The data is in a database"], answer: 1, explain: "It halves the search space using the ordering." },
      { t: "points", items: ["Binary search on sorted data: O(log n).", "Top-k: don't sort everything; or let the DB do ORDER BY … LIMIT.", "Two pointers for merging sorted sequences.", "Sliding window for ranges over time: O(n)."] },
      { t: "task", id: "fd3-t", text: "Solve one sliding-window problem on LeetCode or similar, then find a place in your product where the same idea applies." }
    ] },
  { id: "fd4", title: "Trees, graphs and recursion", sub: "Hierarchies and dependencies", minutes: 14, goal: "Work confidently with hierarchical and connected data.",
    blocks: [
      { t: "story", title: "Ships are trees", text: [
        "A ship's equipment is a <b>tree</b>: Vessel → Engine room → Main engine → Cylinder 3 → Fuel injector. Planned maintenance, spares and defects hang off that tree. Folders, org charts and menus are trees too.",
        "A <b>graph</b> is a tree where things can connect in any way: job dependencies (\"overhaul pump after isolating valve\"), ports and routes, service calls between microservices. Two traversals solve most problems: <b>depth-first</b> (go deep, often recursive) and <b>breadth-first</b> (level by level, with a queue)." ] },
      { t: "code", title: "Equipment tree: count open defects per subtree", code: `interface Equipment { id: string; name: string; children: Equipment[] }

// Depth-first, recursive: defects on this node + all descendants
function openDefects(node: Equipment, defectsByEquip: Map<string, number>): number {
  let total = defectsByEquip.get(node.id) ?? 0;
  for (const child of node.children) total += openDefects(child, defectsByEquip);
  return total;
}

// Build the tree from flat rows (id, parentId) in O(n) with a Map
function buildTree(rows: { id: string; parentId: string | null; name: string }[]) {
  const nodes = new Map(rows.map(r => [r.id, { id: r.id, name: r.name, children: [] as Equipment[] }]));
  const roots: Equipment[] = [];
  for (const r of rows) (r.parentId ? nodes.get(r.parentId)!.children : roots).push(nodes.get(r.id)!);
  return roots;
}`, lang: "ts", note: "In Postgres, a recursive CTE (WITH RECURSIVE) walks the same tree inside the database." },
      { t: "order", id: "fd4-o1", title: "Order jobs with dependencies (topological sort)", prompt: "Put these steps of the classic algorithm in order.", steps: ["Count, for each job, how many jobs it depends on", "Put every job with zero dependencies in a queue", "Take a job from the queue and add it to the result", "For each job that depended on it, decrease its count", "If a count reaches zero, add that job to the queue", "If jobs remain with counts above zero, there is a cycle: report it"], hint: "Start with what has no prerequisites.", explain: "This is breadth-first topological sorting (Kahn's algorithm). Cycle detection matters: circular dependencies are a data error." },
      { t: "quiz", id: "fd4-x1", q: "A recursive function walks a 50,000-level deep chain and crashes. Why?", options: ["Recursion is always wrong", "Each call uses stack space; very deep recursion overflows the call stack. Use an explicit stack/queue (iteration)", "Not enough heap memory", "TypeScript limits"], answer: 1, explain: "Recursion is fine for normal tree depths; use iteration for very deep or unbounded structures." },
      { t: "points", items: ["Trees: hierarchies (equipment, folders). Graphs: any connections.", "Build trees from flat rows with a Map in O(n).", "DFS (recursion/stack) and BFS (queue) solve most traversal problems.", "Topological sort orders dependencies and detects cycles."] },
      { t: "task", id: "fd4-t", text: "Find a hierarchy in your product (equipment, menus, folders). How is it loaded: one query or one per level?" }
    ] },
  { id: "fd5", title: "Solving problems you haven't seen", sub: "A repeatable method (and interviews)", minutes: 13, goal: "Approach new problems calmly with a method that works in interviews and at work.",
    blocks: [
      { t: "story", title: "Method beats memory", text: [
        "Strong developers don't remember every algorithm; they have a method. Understand the problem, try small examples, write a simple correct solution first, then improve it, then test edge cases.",
        "With AI assistants this matters more, not less: you need to know whether the AI's solution is correct, fast enough and handles edge cases. Interviews increasingly test exactly that." ] },
      { t: "order", id: "fd5-o1", title: "The method", prompt: "Order the steps.", steps: ["Restate the problem and ask about inputs, sizes and edge cases", "Work through 2–3 small examples by hand", "Write a simple brute-force solution that is clearly correct", "Find the bottleneck and improve it (better structure or technique)", "Test edge cases: empty, one item, duplicates, huge input, invalid data", "State the time and space complexity"], hint: "Correct first, fast second.", explain: "Interviewers value the thinking out loud as much as the final code." },
      { t: "sort", id: "fd5-s1", title: "Edge cases to test", prompt: "For a function that finds overlapping crew contracts, which inputs are worth testing?", buckets: ["Worth a test", "Not useful"], short: ["Test", "Skip"], items: [
        ["No contracts at all", 0, "Empty input."],
        ["Two contracts that touch exactly at the boundary (one ends the day the other starts)", 0, "Is that an overlap? Decide and test."],
        ["Contracts in random order", 0, "Don't assume sorted input."],
        ["A contract with end before start", 0, "Invalid data: reject or flag."],
        ["The same normal case 20 times", 1, "Adds nothing."],
        ["Different time zones for start and end", 0, "Real-world dates are messy."]],
        explain: "Boundaries, empties, ordering, invalid data and time zones find most bugs." },
      { t: "quiz", id: "fd5-x1", q: "An AI assistant gives you an elegant O(n log n) solution. What do you check first?", options: ["That it compiles", "That it's correct on edge cases, then its complexity, then readability", "Its variable names", "Nothing"], answer: 1, explain: "Correctness first; clever code that's wrong on boundaries is worse than simple code." },
      { t: "points", items: ["Understand → examples → brute force → improve → edge cases → complexity.", "Think out loud in interviews.", "Use the same method to verify AI-generated solutions."] },
      { t: "task", id: "fd5-t", text: "Do 2 easy and 1 medium problem on LeetCode or similar this week using the method. Time yourself." }
    ] }
  ] },
/* ===================== UNIT 2 ===================== */
{ id: "u2", title: "Unit 2 · Design", name: "Code that's easy to change", blurb: "OOP, SOLID, design patterns, clean code, refactoring.", badge: "Designer",
  lessons: [
  { id: "fd6", title: "Object-oriented design done right", sub: "Encapsulation, composition, interfaces", minutes: 13, goal: "Use OOP to protect rules and reduce coupling, not to build deep hierarchies.",
    blocks: [
      { t: "story", title: "Objects that protect their rules", text: [
        "Good OOP isn't about inheritance trees. It's about <b>encapsulation</b>: an object guards its own rules so nobody can put it in an invalid state. A <code>Certificate</code> shouldn't allow an expiry date before its issue date, wherever it's created.",
        "Prefer <b>composition over inheritance</b> (objects that <i>have</i> behaviours rather than <i>are</i> deep subclasses), and depend on small <b>interfaces</b> so parts can be swapped and tested." ] },
      { t: "code", title: "Encapsulation in Kotlin, Swift and TypeScript", code: `// Kotlin: invalid certificates can't exist
class Certificate private constructor(val type: String, val issuedOn: LocalDate, val expiresOn: LocalDate?) {
    companion object {
        fun create(type: String, issuedOn: LocalDate, expiresOn: LocalDate?): Result<Certificate> =
            if (expiresOn != null && expiresOn < issuedOn) Result.failure(IllegalArgumentException("expiry before issue"))
            else Result.success(Certificate(type, issuedOn, expiresOn))
    }
    fun isExpiringWithin(days: Long, today: LocalDate) = expiresOn != null && expiresOn <= today.plusDays(days)
}

// Swift: a value type with a failable initialiser
struct Certificate {
    let type: String, issuedOn: Date, expiresOn: Date?
    init?(type: String, issuedOn: Date, expiresOn: Date?) {
        if let e = expiresOn, e < issuedOn { return nil }
        self.type = type; self.issuedOn = issuedOn; self.expiresOn = expiresOn
    }
}

// TypeScript: depend on an interface, not a concrete class
interface Notifier { send(to: string, message: string): Promise<void> }
class ExpiryAlerts {
  constructor(private notifier: Notifier) {}          // email, push or a test fake
  async run(certs: Cert[]) { /* ... */ }
}`, lang: "kotlin" },
      { t: "sort", id: "fd6-s1", title: "Good design or trap?", prompt: "Sort these.", buckets: ["Good design", "Trap"], short: ["Good", "Trap"], items: [
        ["Validation inside the entity's constructor/factory", 0, "Rules live in one place."],
        ["class Tanker extends Vessel, class ChemicalTanker extends Tanker, class IMO2ChemicalTanker extends ChemicalTanker…", 1, "Deep hierarchies get rigid. Use composition (a vessel has a cargo profile)."],
        ["Public setters on every field so any code can change anything", 1, "No encapsulation: rules get bypassed."],
        ["Services depend on small interfaces (Notifier, Clock)", 0, "Easy to swap and test."],
        ["A 'utils' class with 80 unrelated static methods", 1, "No cohesion; becomes a dumping ground."]],
        explain: "Protect invariants, compose behaviour, depend on interfaces." },
      { t: "quiz", id: "fd6-x1", q: "Why inject a <code>Clock</code> interface instead of calling <code>Date.now()</code> directly?", options: ["Speed", "Tests can control time (e.g. 'expiring in 30 days') without waiting or flakiness", "It's required by TypeScript", "To use UTC"], answer: 1, explain: "Time is a dependency like any other." },
      { t: "points", items: ["Encapsulate: objects guard their own rules.", "Composition over inheritance.", "Depend on small interfaces; inject dependencies.", "Make invalid states impossible to create."] },
      { t: "task", id: "fd6-t", text: "Find an entity in your code that can be created in an invalid state. Move the rule into its constructor or factory." }
    ] },
  { id: "fd7", title: "SOLID in practice", sub: "Five principles, one goal: easy change", minutes: 14, goal: "Recognise SOLID violations and fix them pragmatically.",
    blocks: [
      { t: "story", title: "Why SOLID exists", text: [
        "SOLID is five principles that keep code easy to change. Treat them as smells to notice, not laws to apply everywhere: a 20-line script doesn't need five interfaces." ] },
      { t: "match", id: "fd7-m1", title: "Principle → plain meaning", prompt: "Match each principle.", pairs: [["S · Single responsibility", "A module has one reason to change"], ["O · Open/closed", "Add new behaviour by adding code, not editing working code"], ["L · Liskov substitution", "A subtype must work anywhere its parent is expected"], ["I · Interface segregation", "Many small interfaces beat one huge one"], ["D · Dependency inversion", "Business logic depends on abstractions, not on databases or SDKs directly"]], explain: "All five reduce the ripple effect of change." },
      { t: "code", title: "Open/closed with a strategy map", code: `// Before: every new report type means editing this switch (and retesting all branches)
function exportReport(type: string, data: Report) {
  switch (type) {
    case 'pdf': /* 60 lines */ break;
    case 'excel': /* 80 lines */ break;
    case 'csv': /* 30 lines */ break;
  }
}

// After: add a new exporter without touching existing ones
interface Exporter { readonly type: string; export(data: Report): Promise<Buffer> }
const exporters = new Map<string, Exporter>(
  [new PdfExporter(), new ExcelExporter(), new CsvExporter()].map(e => [e.type, e])
);
function exportReport(type: string, data: Report) {
  const e = exporters.get(type);
  if (!e) throw new AppError(400, 'UNKNOWN_FORMAT', \`Unknown format \${type}\`);
  return e.export(data);
}`, lang: "ts" },
      { t: "scenario", id: "fd7-c1", title: "The 'God service'", prompt: "<code>VesselService</code> has 3,000 lines: it loads vessels, calculates CII, sends emails, generates PDFs and syncs with the mobile app. Every change causes merge conflicts. Best first step?", choices: [
        ["Rewrite everything from scratch", false, "High risk, months of work, new bugs."],
        ["Add tests around one area (e.g. CII calculation), extract it into its own class, repeat area by area", true, "Single responsibility, applied gradually and safely."],
        ["Split the file into 10 files with the same class", false, "Same tangle, more files."]] },
      { t: "quiz", id: "fd7-x1", q: "A <code>ReadOnlyVesselRepo</code> extends <code>VesselRepo</code> but throws on <code>save()</code>. Which principle is violated?", options: ["Single responsibility", "Liskov substitution", "Open/closed", "None"], answer: 1, explain: "Code expecting a VesselRepo breaks when given the subtype. Split the interfaces instead (reader vs writer)." },
      { t: "points", items: ["SRP: one reason to change.", "OCP: extend by adding (strategies, plugins).", "LSP: subtypes must truly substitute.", "ISP: small interfaces.", "DIP: logic depends on abstractions.", "Apply where change hurts, not everywhere."] },
      { t: "task", id: "fd7-t", text: "Find the biggest class in your project. List its responsibilities. Which one would you extract first?" }
    ] },
  { id: "fd8", title: "Design patterns you'll actually use", sub: "Strategy, factory, adapter, observer, repository, decorator", minutes: 15, goal: "Recognise common patterns and know when they help or just add ceremony.",
    blocks: [
      { t: "story", title: "Shared vocabulary for common problems", text: [
        "Patterns are named solutions to recurring problems. Knowing them gives you a shared vocabulary in reviews (\"make this a strategy\") and helps you read frameworks: Angular's DI is dependency injection, RxJS is observer, Room DAOs are repositories, HTTP interceptors are decorators/chains.",
        "The trap is using patterns for their own sake. A pattern should remove a real pain: duplication, a growing switch statement, tight coupling to a vendor." ] },
      { t: "match", id: "fd8-m1", title: "Problem → pattern", prompt: "Match each problem to a pattern.", pairs: [["Several interchangeable algorithms (CII vs EEXI vs custom KPI calculation)", "Strategy"], ["Wrap a third-party weather API so the rest of the code uses your own interface", "Adapter"], ["Notify many parts of the app when sync finishes", "Observer (events, Flow, RxJS)"], ["Hide database access behind a clean interface", "Repository"], ["Add logging and retries around an HTTP client without changing it", "Decorator / interceptor"], ["Create the right exporter object from a format name", "Factory"]], explain: "Each pattern solves one kind of problem." },
      { t: "code", title: "Adapter: never let a vendor's shape leak in", code: `// Your app's own interface
interface WeatherProvider { at(lat: number, lon: number, time: Date): Promise<{ windKn: number; waveM: number }> }

// Adapter for one vendor; swapping vendors = one new class
class AcmeWeatherAdapter implements WeatherProvider {
  constructor(private client: AcmeClient) {}
  async at(lat: number, lon: number, time: Date) {
    const r = await this.client.getForecast({ latitude: lat, longitude: lon, ts: time.toISOString() });
    return { windKn: r.wind.speed_ms * 1.944, waveM: r.sea.sig_wave_height };   // units converted once, here
  }
}`, lang: "ts" },
      { t: "sort", id: "fd8-s1", title: "Helpful or over-engineering?", prompt: "Sort these.", buckets: ["Helpful", "Over-engineering"], short: ["Helpful", "Over"], items: [
        ["Adapter around a vendor SDK used in 30 places", 0, "Vendor changes touch one file."],
        ["AbstractFactoryFactory for a class created once", 1, "Ceremony without a problem."],
        ["Strategy map replacing a 6-branch switch that grows every sprint", 0, "Removes a real pain."],
        ["Singleton holding global mutable state accessed everywhere", 1, "Hidden coupling; hard to test. Use DI."],
        ["Repository interface so business logic can be tested without a database", 0, "Clear boundary."]],
        explain: "Use a pattern when it removes a pain you actually have." },
      { t: "quiz", id: "fd8-x1", q: "Angular HTTP interceptors that add auth headers and retry are an example of…", options: ["Singleton", "Decorator / chain of responsibility", "Factory", "Repository"], answer: 1, explain: "They wrap the request handling without changing it." },
      { t: "points", items: ["Strategy, factory, adapter, observer, repository, decorator cover most needs.", "Frameworks are full of them; recognising them helps you read code.", "Use them to remove real pain, not by default.", "Avoid global singletons with mutable state."] },
      { t: "task", id: "fd8-t", text: "Find one vendor SDK used directly in many files. Sketch the adapter interface for it." }
    ] },
  { id: "fd9", title: "Clean code", sub: "Names, functions, errors, comments", minutes: 13, goal: "Write code your teammates (and future you) understand quickly.",
    blocks: [
      { t: "story", title: "Code is read far more than it's written", text: [
        "Every line is read many times: in reviews, while debugging, when changing it. AI tools write code fast, so the bottleneck is now <b>reading and judging</b> code. Clean code makes that cheap.",
        "The basics: names that say what things mean, small functions that do one thing, explicit error handling, no magic numbers, comments that explain <i>why</i> rather than <i>what</i>." ] },
      { t: "spot", id: "fd9-sp", title: "Review for readability", prompt: "Click every line a good reviewer would ask to change.", hint: "Names, magic numbers, swallowed errors, flag arguments, comments that repeat the code.", lines: [
        ["function proc(d: any[], f: boolean) {", true, "Meaningless names, `any`, and a boolean flag argument. Name it for what it does; use a type; split the flag into two functions."],
        ["  // loop over the list", true, "Comment repeats the code. Explain why, or delete it."],
        ["  for (const x of d) {", false, ""],
        ["    if (x.days < 30 && x.t === 2) notify(x);", true, "Magic numbers 30 and 2. Use named constants or enums (EXPIRY_WARNING_DAYS, CertType.Medical)."],
        ["    try { save(x); } catch (e) {}", true, "Swallowed error: failures vanish silently. Log and handle, or let it propagate."],
        ["  }", false, ""],
        ["}", false, ""]] },
      { t: "code", title: "After", code: `const EXPIRY_WARNING_DAYS = 30;

async function warnAboutExpiringMedicals(certs: CrewCertificate[]): Promise<void> {
  const expiring = certs.filter(c => c.type === CertType.Medical && c.daysToExpiry < EXPIRY_WARNING_DAYS);
  for (const cert of expiring) {
    await notifier.send(cert.crewManagerEmail, expiryMessage(cert));
    await auditLog.record('expiry-warning-sent', { certId: cert.id });   // errors propagate to the job runner
  }
}`, lang: "ts" },
      { t: "quiz", id: "fd9-x1", q: "When is a comment most valuable?", options: ["Describing each line", "Explaining why a non-obvious decision was made (e.g. a regulation, a workaround for a vendor bug)", "Never", "Repeating the function name"], answer: 1, explain: "Code shows what; comments should explain why." },
      { t: "points", items: ["Names that reveal intent; no `any`.", "Small functions; no boolean flag arguments.", "Named constants instead of magic numbers.", "Never swallow errors.", "Comments explain why."] },
      { t: "task", id: "fd9-t", text: "Take one function you wrote last month and improve it with these rules in a small PR." }
    ] },
  { id: "fd10", title: "Refactoring safely", sub: "Smells, characterization tests, small steps", minutes: 14, goal: "Improve messy code without breaking it.",
    blocks: [
      { t: "story", title: "Change the structure, not the behaviour", text: [
        "Refactoring means improving code structure <b>without changing what it does</b>. The safety net is tests: if there aren't any, first write <b>characterization tests</b> that record what the code does today, even the odd parts.",
        "Then move in small steps (rename, extract function, extract class, replace conditional with strategy), running tests after each. Many small commits beat one heroic rewrite." ] },
      { t: "match", id: "fd10-m1", title: "Smell → refactoring", prompt: "Match each code smell to a typical fix.", pairs: [["200-line function", "Extract function"], ["Same 15 lines copied in 4 places", "Extract and reuse"], ["Long parameter list (9 arguments)", "Introduce a parameter object"], ["switch on type repeated in many places", "Replace conditional with polymorphism / strategy"], ["Feature envy: a method mostly uses another class's data", "Move method to that class"]], explain: "Each smell has a well-known, safe refactoring." },
      { t: "order", id: "fd10-o1", title: "Refactoring legacy code safely", prompt: "Order the steps.", steps: ["Pick one area you need to change anyway", "Write characterization tests that capture current behaviour", "Make one small refactoring (e.g. extract function)", "Run the tests; commit", "Repeat small steps until the change is easy", "Make the actual feature change, with its own tests"], hint: "Make the change easy, then make the easy change.", explain: "Refactor where you're working; don't boil the ocean." },
      { t: "quiz", id: "fd10-x1", q: "An AI tool offers to 'refactor this 2,000-line file' in one go. Safest approach?", options: ["Accept it all", "Ask for small, separate steps with tests run between them, and review each diff", "Reject AI help", "Refactor without tests"], answer: 1, explain: "Big-bang refactors hide behaviour changes, whoever writes them." },
      { t: "points", items: ["Refactoring keeps behaviour the same.", "Characterization tests first for untested code.", "Small steps, tests after each, frequent commits.", "Refactor where you're working."] },
      { t: "task", id: "fd10-t", text: "Write characterization tests for one messy function, then extract one piece. Two commits." }
    ] }
  ] },
/* ===================== UNIT 3 ===================== */
{ id: "u3", title: "Unit 3 · Correct and fast", name: "Debugging, concurrency, performance", blurb: "Find bugs methodically, avoid race conditions, measure before optimising.", badge: "Debugger",
  lessons: [
  { id: "fd11", title: "Systematic debugging", sub: "Reproduce, isolate, hypothesise, verify", minutes: 14, goal: "Find the cause of any bug methodically instead of guessing.",
    blocks: [
      { t: "story", title: "Detective, not gambler", text: [
        "Guess-and-change debugging can take days. A method finds most bugs in an hour: <b>reproduce</b> reliably, <b>isolate</b> where it happens, form a <b>hypothesis</b>, test it with evidence (logs, debugger, a failing test), fix, and add a test so it never returns.",
        "AI assistants are great partners here: paste the error, the relevant code and what you've ruled out. But you still drive the method; AI guesses fail on bugs that depend on your data and environment." ] },
      { t: "order", id: "fd11-o1", title: "The debugging loop", prompt: "Order the steps.", steps: ["Reproduce the bug reliably (exact inputs, user, vessel, time zone)", "Write it as a failing test if possible", "Narrow down where it happens (logs, breakpoints, git bisect, binary search in code)", "Form one hypothesis and test it", "Fix the cause, not the symptom", "Keep the test; check for the same bug elsewhere"], hint: "No reproduction, no reliable fix.", explain: "The failing test proves the fix and prevents regressions." },
      { t: "scenario", id: "fd11-c1", title: "Works on my machine", prompt: "Noon reports show the wrong date for vessels in Asia, but only in production. Locally everything looks right. Best next step?", choices: [
        ["Add random fixes and deploy", false, "Guessing in production."],
        ["Reproduce with the vessel's real time zone and the server's time zone (UTC) locally; check where dates are parsed and formatted", true, "Environment differences (time zone, locale, data) are classic 'only in prod' causes."],
        ["Blame the database", false, "Hypothesis without evidence."]] },
      { t: "sort", id: "fd11-s1", title: "Useful debugging move?", prompt: "Sort these.", buckets: ["Useful", "Waste of time"], short: ["Useful", "Waste"], items: [
        ["git bisect to find the commit that introduced the bug", 0, "Binary search through history."],
        ["Changing three things at once to see what helps", 1, "You won't know which change mattered."],
        ["Reading the full error message and stack trace carefully", 0, "Often the answer is right there."],
        ["Asking AI with the error, the code, inputs and what you ruled out", 0, "Good context, good help."],
        ["Restarting the server until it works", 1, "Hides the cause; it'll come back."]],
        explain: "One change at a time, evidence over hunches." },
      { t: "quiz", id: "fd11-x1", q: "Why write a failing test before fixing a bug?", options: ["Coverage numbers", "It proves you reproduced it, proves the fix works, and stops it coming back", "It's faster", "Reviewers require it"], answer: 1, explain: "Red → green is evidence." },
      { t: "points", items: ["Reproduce → isolate → hypothesise → test → fix → keep the test.", "One change at a time.", "Environment differences: time zone, locale, data, config.", "Use AI with full context; you drive."] },
      { t: "task", id: "fd11-t", text: "Next bug you fix: write the failing test first, and note how long each step took." }
    ] },
  { id: "fd12", title: "Concurrency fundamentals", sub: "Races, locks, atomic updates, idempotency", minutes: 15, goal: "Prevent the bugs that appear only when things happen at the same time.",
    blocks: [
      { t: "story", title: "Two officers, one spare part", text: [
        "Two users approve the last spare part in stock at the same moment. Both read \"1 in stock\", both approve, stock becomes -1. That's a <b>race condition</b>: correct code in isolation, wrong together. Races happen across threads (Kotlin, Swift), across async tasks (Node), and across servers and devices (sync).",
        "Fixes, from simplest: make the update <b>atomic in the database</b>, use <b>optimistic locking</b> (version numbers), use locks or actors for in-memory state, and make operations <b>idempotent</b> so retries are safe." ] },
      { t: "code", title: "Read-then-write race, and two fixes", code: `-- Race: two requests both read stock = 1, both write stock = 0, both approve
SELECT qty FROM stock WHERE part_id = $1;           -- app checks qty > 0
UPDATE stock SET qty = $2 WHERE part_id = $1;       -- writes qty - 1

-- Fix 1: atomic conditional update (one statement, the database serialises it)
UPDATE stock SET qty = qty - 1 WHERE part_id = $1 AND qty > 0 RETURNING qty;
-- 0 rows updated = out of stock; tell the user

-- Fix 2: optimistic locking for whole-record edits (e.g. a defect edited on ship and shore)
UPDATE defects SET description = $2, version = version + 1
 WHERE id = $1 AND version = $3;                    -- 0 rows = someone else changed it: reload and merge`, lang: "sql" },
      { t: "match", id: "fd12-m1", title: "Problem → tool", prompt: "Match each concurrency problem.", pairs: [["Shared counter updated from many coroutines/threads", "Atomic type, Mutex, or a Swift actor"], ["Two users editing the same record", "Optimistic locking with a version column"], ["Stock decrement under load", "Atomic conditional UPDATE in the database"], ["Retried payment or upload", "Idempotency key"], ["Two locks taken in different orders by two tasks", "Deadlock risk: always take locks in the same order"]], explain: "Prefer letting the database or an actor serialise access over hand-made locking." },
      { t: "quiz", id: "fd12-x1", q: "Node.js is single-threaded. Can it have race conditions?", options: ["No, never", "Yes: between awaits other requests run, and across multiple server instances", "Only with worker threads", "Only in the browser"], answer: 1, explain: "Read → await → write is a race even on one thread." },
      { t: "points", items: ["Race = correct alone, wrong together.", "Atomic DB updates and optimistic locking first.", "Mutex/actors for in-memory shared state.", "Idempotency keys for retries.", "Consistent lock ordering avoids deadlocks."] },
      { t: "task", id: "fd12-t", text: "Find one read-then-write pattern on shared data in your code. Could two users hit it at once?" }
    ] },
  { id: "fd13", title: "Performance fundamentals", sub: "Measure, find the bottleneck, fix that", minutes: 13, goal: "Make code faster where it matters, with evidence.",
    blocks: [
      { t: "story", title: "Measure, don't guess", text: [
        "Developers are famously bad at guessing where time goes. The rule: <b>measure first</b> (profiler, traces, timing logs), find the single biggest cost, fix it, measure again. Usually the cost is I/O (database, network, disk), then algorithmic complexity, and only rarely the language or micro-details.",
        "Memory matters too, especially on mobile: loading 10,000 objects you don't display, leaking listeners, or keeping huge images in memory." ] },
      { t: "sort", id: "fd13-s1", title: "Worth optimising first?", prompt: "A screen takes 6 s. A trace shows the breakdown. What do you fix first?", buckets: ["Fix first", "Not worth it yet"], short: ["First", "Later"], items: [
        ["4.2 s: 300 sequential database queries (N+1)", 0, "The biggest cost by far."],
        ["1.1 s: serialising 8 MB of JSON the screen doesn't use", 0, "Second biggest: send less."],
        ["40 ms: string concatenation in a loop", 1, "Tiny compared with the rest."],
        ["Switching for…of to forEach", 1, "No measurable effect."],
        ["0.5 s: an O(n²) merge of two lists", 0, "Worth fixing once the bigger ones are gone."]],
        explain: "Fix in order of measured cost." },
      { t: "table", title: "Latency numbers worth knowing (orders of magnitude)", head: ["Operation", "Roughly"], rows: [
        ["Read from memory", "nanoseconds"], ["Read 1 MB from SSD", "~ under a millisecond"], ["Database query in the same data centre", "~1–5 ms"],
        ["HTTP call to another region", "~50–150 ms"], ["Satellite link from a ship", "~500 ms+ round trip (GEO), less on LEO"]] },
      { t: "quiz", id: "fd13-x1", q: "The profiler shows 90% of time in one SQL query. What next?", options: ["Rewrite the app in Rust", "Look at that query's plan (EXPLAIN), indexes and how often it runs", "Add more servers", "Cache everything"], answer: 1, explain: "Fix the measured bottleneck." },
      { t: "points", items: ["Measure → biggest cost → fix → measure.", "I/O first, then complexity, then micro-details.", "Send and load less data.", "Know rough latencies: memory ≪ disk ≪ network ≪ satellite."] },
      { t: "task", id: "fd13-t", text: "Profile one slow screen or endpoint. Write down the top 3 costs before changing anything." }
    ] }
  ] },
/* ===================== UNIT 4 ===================== */
{ id: "u4", title: "Unit 4 · Judgment", name: "Fundamentals in the AI era", blurb: "Reviewing AI-written code with everything above.", badge: "Craftsperson",
  lessons: [
  { id: "fd14", title: "Capstone: judging AI-written code", sub: "Fundamentals as a review checklist", minutes: 20, goal: "Use fundamentals to review and improve code an AI wrote.",
    blocks: [
      { t: "story", title: "Your new daily job", text: [
        "More and more code arrives from AI tools. It usually compiles and often looks clean. Your value is spotting what's wrong underneath: hidden O(n²), races, swallowed errors, wrong boundaries, poor structure that will hurt in six months. This capstone turns the course into a checklist you use in every review." ] },
      { t: "spot", id: "fd14-sp", title: "Review an AI-generated function", prompt: "An assistant wrote this to find crew whose contracts overlap on the same vessel. Click every real problem.", hint: "Complexity, boundaries, mutation, error handling, dates.", lines: [
        ["export function findOverlaps(contracts: any[]) {", true, "`any` hides the shape; use a Contract type."],
        ["  const result = [];", false, ""],
        ["  for (const a of contracts) for (const b of contracts) {", true, "Compares every pair twice and each contract with itself: O(n²) and duplicate results. Sort by start per vessel and sweep, or at least j > i."],
        ["    if (a.vesselId === b.vesselId && a.start < b.end && b.start < a.end) result.push([a, b]);", false, ""],
        ["  }", false, ""],
        ["  contracts.sort((x, y) => x.start - y.start);", true, "Sorts the caller's array in place (surprise side effect), and after the loop, so it's useless anyway."],
        ["  return result.map(([a, b]) => ({ a: a.name, b: b.name, from: new Date(b.start).toLocaleDateString() }));", true, "Formatting dates with the server's locale and time zone in business logic. Return dates; format in the UI."],
        ["}", false, ""]] },
      { t: "order", id: "fd14-o1", title: "Your review checklist", prompt: "Order the checklist from most to least critical.", steps: ["Correct? Edge cases: empty, boundaries, duplicates, time zones", "Safe? Security, tenant checks, input validation", "Concurrency: any read-then-write on shared data?", "Complexity: hidden O(n²) or queries in loops?", "Errors: handled, not swallowed; clear messages", "Design and readability: names, size, responsibilities, tests"], hint: "Wrong and unsafe before slow; slow before ugly.", explain: "Same checklist whether a person or an AI wrote the code." },
      { t: "task", id: "fd14-t1", text: "Use the checklist on your next 5 PR reviews (including AI-written code). Note what you catch." },
      { t: "task", id: "fd14-t2", text: "Ask an AI tool to solve a problem from this course, then review its answer with the checklist." },
      { t: "quiz", id: "fd14-x1", q: "What's the most valuable skill when AI writes much of the code?", options: ["Typing speed", "Judging correctness, design and risk of code you didn't write", "Memorising syntax", "Knowing every library"], answer: 1, explain: "Judgment is the scarce skill now." },
      { t: "points", items: ["Correct → safe → concurrency → complexity → errors → design.", "Same standards for human and AI code.", "Then take the Final exam tab."] }
    ] }
  ] }
  ]
};

COURSE.exam = { title: "Programming Fundamentals final exam", pass: 80, questions: [
  { topic: "Complexity", q: "A filter over all reports inside a loop over vessels is…", options: ["O(n)", "O(vessels × reports)", "O(1)", "O(log n)"], answer: 1, explain: "Nested scan." },
  { topic: "Complexity", q: "Fix for repeated lookups by id in a loop?", options: ["Sort the array", "Build a Map once, then O(1) lookups", "Use forEach", "Add an index to the array"], answer: 1, explain: "Hash lookups." },
  { topic: "Complexity", q: "Worst thing to put inside a loop over 10,000 items?", options: ["An addition", "An awaited database query", "A Map lookup", "A comparison"], answer: 1, explain: "10,000 round trips." },
  { topic: "Structures", q: "Always process the job with the earliest due date next. Use…", options: ["Stack", "Priority queue (heap)", "Set", "Linked list"], answer: 1, explain: "Most urgent first." },
  { topic: "Structures", q: "removeAt(0) on a 5,000-item ArrayList, repeatedly, is…", options: ["O(1) each", "O(n) each, O(n²) total: use a deque", "Fine", "Impossible"], answer: 1, explain: "Shifting elements." },
  { topic: "Algorithms", q: "Binary search requires…", options: ["Small data", "Data sorted by the search key", "Recursion", "A database"], answer: 1, explain: "Halving needs order." },
  { topic: "Algorithms", q: "Highest fuel use in any 24-hour period over sorted reports: best technique?", options: ["Nested loops", "Sliding window, O(n)", "Binary tree", "Random sampling"], answer: 1, explain: "Moving range." },
  { topic: "Graphs", q: "Ordering jobs with prerequisites and detecting cycles uses…", options: ["Binary search", "Topological sort", "Hashing", "Sliding window"], answer: 1, explain: "Dependency order." },
  { topic: "Recursion", q: "Very deep recursion crashes because…", options: ["Heap is full", "The call stack overflows; use iteration with an explicit stack", "JavaScript forbids it", "Of garbage collection"], answer: 1, explain: "Stack depth." },
  { topic: "Problem solving", q: "First step on an unfamiliar problem?", options: ["Optimise", "Clarify inputs, sizes and edge cases; try small examples", "Write tests for performance", "Pick a pattern"], answer: 1, explain: "Understand first." },
  { topic: "OOP", q: "Where should 'expiry can't be before issue date' live?", options: ["In every caller", "In the entity's constructor/factory", "In the UI only", "In a comment"], answer: 1, explain: "Encapsulation." },
  { topic: "OOP", q: "Prefer … over deep inheritance trees.", options: ["Global variables", "Composition", "Singletons", "Static utils"], answer: 1, explain: "Flexible, less coupling." },
  { topic: "SOLID", q: "A subtype that throws on a method its parent supports violates…", options: ["SRP", "Liskov substitution", "ISP", "OCP"], answer: 1, explain: "Not substitutable." },
  { topic: "SOLID", q: "Adding a new export format without editing existing code follows…", options: ["DIP", "Open/closed", "LSP", "ISP"], answer: 1, explain: "Extend by adding." },
  { topic: "Patterns", q: "Wrapping a vendor weather API behind your own interface is…", options: ["Observer", "Adapter", "Singleton", "Factory"], answer: 1, explain: "Translate interfaces." },
  { topic: "Patterns", q: "Interchangeable calculation algorithms selected at runtime:", options: ["Strategy", "Decorator", "Repository", "Observer"], answer: 0, explain: "Strategy pattern." },
  { topic: "Clean code", q: "try { save(x) } catch (e) {} is a problem because…", options: ["It's slow", "Failures disappear silently", "It's verbose", "Lint rules"], answer: 1, explain: "Never swallow errors." },
  { topic: "Clean code", q: "Best use of comments?", options: ["Describe each line", "Explain why a non-obvious decision was made", "Never use them", "Repeat names"], answer: 1, explain: "Why, not what." },
  { topic: "Refactoring", q: "Untested legacy code you must change. First step?", options: ["Rewrite it", "Characterization tests of current behaviour", "Delete it", "Add comments"], answer: 1, explain: "Safety net first." },
  { topic: "Debugging", q: "First step for a bug report?", options: ["Change code", "Reproduce it reliably", "Restart servers", "Ask for a new feature"], answer: 1, explain: "No repro, no reliable fix." },
  { topic: "Debugging", q: "A bug appears only in production with Asian vessels. Likely area?", options: ["CSS", "Time zones / locale / environment differences", "Git", "Fonts"], answer: 1, explain: "Environment differences." },
  { topic: "Concurrency", q: "Safest stock decrement under load?", options: ["SELECT then UPDATE", "UPDATE … SET qty = qty - 1 WHERE qty > 0", "Cache it", "Retry until it works"], answer: 1, explain: "Atomic in the DB." },
  { topic: "Concurrency", q: "Can single-threaded Node have races?", options: ["No", "Yes, between awaits and across instances", "Only in tests", "Only with Redis"], answer: 1, explain: "Read → await → write." },
  { topic: "Performance", q: "Trace: 4.2 s in 300 queries, 40 ms in string building. Fix first?", options: ["String building", "The 300 queries (N+1)", "Both equally", "Neither"], answer: 1, explain: "Biggest measured cost." },
  { topic: "AI era", q: "Reviewing AI-written code, check first…", options: ["Formatting", "Correctness and edge cases, then safety", "Variable names", "Comment style"], answer: 1, explain: "Wrong/unsafe before ugly." }
] };
