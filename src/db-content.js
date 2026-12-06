/* ================= DB course content ================= */
const DATASET_SQL = `-- Fleet practice schema (PostgreSQL). MySQL notes are in the solutions where syntax differs.
CREATE TABLE vessels (
  id          SERIAL PRIMARY KEY,
  name        TEXT    NOT NULL,
  imo         CHAR(7) NOT NULL UNIQUE,
  type        TEXT    NOT NULL CHECK (type IN ('Bulk Carrier','Tanker','Container','LNG','General Cargo')),
  flag        CHAR(2) NOT NULL,
  built_year  INT     NOT NULL
);

CREATE TABLE crew (
  id           SERIAL PRIMARY KEY,
  full_name    TEXT    NOT NULL,
  rank         TEXT    NOT NULL,
  nationality  CHAR(2) NOT NULL
);

CREATE TABLE assignments (            -- a crew contract on a vessel
  id         SERIAL PRIMARY KEY,
  crew_id    INT  NOT NULL REFERENCES crew(id),
  vessel_id  INT  NOT NULL REFERENCES vessels(id),
  sign_on    DATE NOT NULL,
  sign_off   DATE                      -- NULL = still onboard
);

CREATE TABLE voyages (
  id           SERIAL PRIMARY KEY,
  vessel_id    INT  NOT NULL REFERENCES vessels(id),
  from_port    TEXT NOT NULL,
  to_port      TEXT NOT NULL,
  departed_at  TIMESTAMPTZ NOT NULL,
  arrived_at   TIMESTAMPTZ,
  distance_nm  NUMERIC(8,1)
);

CREATE TABLE maintenance_jobs (
  id         SERIAL PRIMARY KEY,
  vessel_id  INT  NOT NULL REFERENCES vessels(id),
  component  TEXT NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('OPEN','IN_PROGRESS','DONE')),
  due_date   DATE NOT NULL,
  done_date  DATE,
  cost_usd   NUMERIC(12,2) NOT NULL DEFAULT 0
);

CREATE TABLE spare_stock (
  vessel_id  INT  NOT NULL REFERENCES vessels(id),
  part_code  TEXT NOT NULL,
  qty        INT  NOT NULL CHECK (qty >= 0),
  PRIMARY KEY (vessel_id, part_code)
);`;

const DATASET_SQL_LOAD = `-- Bulk load: 500 vessels, 20k crew, 1M voyages, 200k jobs. Takes ~30-60 s on a laptop.
INSERT INTO vessels (name, imo, type, flag, built_year)
SELECT 'MV Vessel ' || g,
       (9000000 + g)::text,
       (ARRAY['Bulk Carrier','Tanker','Container','LNG','General Cargo'])[1 + g % 5],
       (ARRAY['PA','LR','MH','SG','IN'])[1 + g % 5],
       1995 + g % 30
FROM generate_series(1, 500) g;

INSERT INTO crew (full_name, rank, nationality)
SELECT 'Crew ' || g,
       (ARRAY['Master','Chief Officer','2nd Officer','Chief Engineer','AB','Oiler'])[1 + g % 6],
       (ARRAY['IN','PH','UA','MM','GR'])[1 + g % 5]
FROM generate_series(1, 20000) g;

-- Each crew member gets 3 past contracts and 1 current one
INSERT INTO assignments (crew_id, vessel_id, sign_on, sign_off)
SELECT c.id,
       1 + (random() * 499)::int,
       date '2022-01-01' + (k * 200) + (random() * 20)::int,
       CASE WHEN k = 3 THEN NULL ELSE date '2022-01-01' + (k * 200) + 150 END
FROM crew c CROSS JOIN generate_series(0, 3) k;

INSERT INTO voyages (vessel_id, from_port, to_port, departed_at, arrived_at, distance_nm)
SELECT 1 + (random() * 499)::int,
       (ARRAY['Mumbai','Singapore','Rotterdam','Houston','Shanghai'])[1 + (random() * 4)::int],
       (ARRAY['Mumbai','Singapore','Rotterdam','Houston','Shanghai'])[1 + (random() * 4)::int],
       d,
       d + (2 + random() * 20) * interval '1 day',
       round((300 + random() * 9000)::numeric, 1)
FROM (SELECT timestamptz '2022-01-01' + random() * interval '1400 days' AS d
      FROM generate_series(1, 1000000)) s;

INSERT INTO maintenance_jobs (vessel_id, component, status, due_date, done_date, cost_usd)
SELECT 1 + (random() * 499)::int,
       (ARRAY['Main Engine','Aux Engine','Purifier','Boiler','Steering Gear'])[1 + (random() * 4)::int],
       st, due,
       CASE WHEN st = 'DONE' THEN due - (random() * 10)::int END,
       round((random() * 20000)::numeric, 2)
FROM (SELECT (ARRAY['OPEN','IN_PROGRESS','DONE','DONE'])[1 + (random() * 3)::int] AS st,
             date '2023-01-01' + (random() * 1100)::int AS due
      FROM generate_series(1, 200000)) x;

INSERT INTO spare_stock (vessel_id, part_code, qty)
SELECT v.id, p, 5 + (random() * 40)::int
FROM vessels v CROSS JOIN unnest(ARRAY['FLT-220','GSK-110','BRG-340']) p;

ANALYZE;   -- refresh planner statistics after a bulk load`;

const DATASET_MONGO = `// mongosh: use fleet
const types = ["Bulk Carrier", "Tanker", "Container", "LNG", "General Cargo"];
const flags = ["PA", "LR", "MH", "SG", "IN"];
const DAY = 864e5;

const vessels = [];
for (let i = 1; i <= 500; i++) {
  vessels.push({
    _id: i,
    name: "MV Vessel " + i,
    imo: String(9000000 + i),
    type: types[i % 5],
    flag: flags[i % 5],
    builtYear: 1995 + (i % 30),
    specs: { dwt: 20000 + i * 150, gt: 12000 + i * 90 },
    certificates: [
      { name: "Safety Construction", expires: new Date(Date.now() + ((i % 400) - 30) * DAY) },
      { name: "IOPP",                expires: new Date(Date.now() + (i % 700) * DAY) }
    ]
  });
}
db.vessels.insertMany(vessels);

const ports = ["Mumbai", "Singapore", "Rotterdam", "Houston", "Shanghai"];
let batch = [];
for (let i = 0; i < 1000000; i++) {
  const dep = new Date(Date.UTC(2022, 0, 1) + Math.random() * 1400 * DAY);
  batch.push({
    vesselId: 1 + Math.floor(Math.random() * 500),
    from: ports[Math.floor(Math.random() * 5)],
    to: ports[Math.floor(Math.random() * 5)],
    departedAt: dep,
    arrivedAt: new Date(dep.getTime() + (2 + Math.random() * 20) * DAY),
    distanceNm: Math.round((300 + Math.random() * 9000) * 10) / 10
  });
  if (batch.length === 10000) { db.voyages.insertMany(batch); batch = []; }
}

const comps = ["Main Engine", "Aux Engine", "Purifier", "Boiler", "Steering Gear"];
const sts = ["OPEN", "IN_PROGRESS", "DONE", "DONE"];
batch = [];
for (let i = 0; i < 200000; i++) {
  batch.push({
    vesselId: 1 + Math.floor(Math.random() * 500),
    component: comps[Math.floor(Math.random() * 5)],
    status: sts[Math.floor(Math.random() * 4)],
    dueDate: new Date(Date.UTC(2023, 0, 1) + Math.floor(Math.random() * 1100) * DAY),
    costUsd: Math.round(Math.random() * 2000000) / 100
  });
  if (batch.length === 10000) { db.jobs.insertMany(batch); batch = []; }
}`;

/* ---------- Curriculum ---------- */
const RES = {
  luke: ["Use The Index, Luke", "https://use-the-index-luke.com/"],
  pgdocs: ["PostgreSQL docs", "https://www.postgresql.org/docs/current/"],
  pgwin: ["PG: window functions", "https://www.postgresql.org/docs/current/tutorial-window.html"],
  pgexplain: ["PG: using EXPLAIN", "https://www.postgresql.org/docs/current/using-explain.html"],
  pgmvcc: ["PG: concurrency control", "https://www.postgresql.org/docs/current/mvcc.html"],
  pgpart: ["PG: partitioning", "https://www.postgresql.org/docs/current/ddl-partitioning.html"],
  pgjson: ["PG: JSONB", "https://www.postgresql.org/docs/current/datatype-json.html"],
  mysql: ["MySQL 8 reference", "https://dev.mysql.com/doc/refman/8.0/en/"],
  pgex: ["pgexercises.com", "https://pgexercises.com/"],
  lc: ["LeetCode SQL 50", "https://leetcode.com/studyplan/top-sql-50/"],
  mu: ["MongoDB University", "https://learn.mongodb.com/"],
  mmodel: ["Mongo: data modeling", "https://www.mongodb.com/docs/manual/data-modeling/"],
  mindex: ["Mongo: indexes", "https://www.mongodb.com/docs/manual/indexes/"],
  magg: ["Mongo: aggregation", "https://www.mongodb.com/docs/manual/aggregation/"],
  mtx: ["Mongo: transactions", "https://www.mongodb.com/docs/manual/core/transactions/"],
  mshard: ["Mongo: sharding", "https://www.mongodb.com/docs/manual/sharding/"],
  ddia: ["Designing Data-Intensive Applications", "https://dataintensive.net/"]
};

const PHASES = ["Foundations", "Performance", "Internals & reliability", "Architecture"];

/* ---------- Theory: concepts explained per week ----------
   Each concept: h = heading, p = paragraphs (HTML allowed), d = optional diagram, t = optional table (first row = header) */
const THEORY = {
1: [
  { id: "t1-1", h: "The relational model: tables, keys, constraints",
    p: [`A relational database stores data in <b>tables</b> (relations). Each row is one fact about one thing; each column has one data type. The database doesn't care about row order. If you need an order, you ask for it with ORDER BY.`,
        `A <b>primary key</b> uniquely identifies a row and can never be NULL. A <b>foreign key</b> says "this value must exist as a primary key in another table", e.g. <code>voyages.vessel_id → vessels.id</code>. The database then refuses to create a voyage for a vessel that doesn't exist, or to delete a vessel that still has voyages (unless you say ON DELETE CASCADE).`,
        `Constraints (PRIMARY KEY, FOREIGN KEY, UNIQUE, NOT NULL, CHECK) are business rules the database enforces for every app, script, and person that touches the data. Validation in Node or Angular can be skipped; a constraint can't. Experts push as many rules as possible into constraints.`],
    d: `vessels                         voyages
+----+-------------+            +----+-----------+-----------+
| id | name        |            | id | vessel_id | to_port   |
+----+-------------+            +----+-----------+-----------+
|  1 | MV Aurora   | <------+---|  7 |     1     | Singapore |
|  2 | MV Borealis |        +---|  8 |     1     | Rotterdam |
+----+-------------+            |  9 |     2     | Houston   |
  PRIMARY KEY (id)              +----+-----------+-----------+
                                  FOREIGN KEY (vessel_id) REFERENCES vessels(id)` },
  { id: "t1-2", h: "Normalization: store each fact once",
    p: [`<b>The problem.</b> Imagine keeping all voyages in one big table, with the vessel's name and flag written on every voyage row. "MV Aurora, Panama" now appears on every one of its voyages. That repetition causes three kinds of trouble:`,
        `<b>1. Updating:</b> the vessel changes flag, so you must change every row. Miss one and the data contradicts itself. <b>2. Adding:</b> you can't add a new vessel until it has a voyage, because there's nowhere else to put it. <b>3. Deleting:</b> delete the vessel's last voyage and you lose the vessel's details too.`,
        `<b>The fix.</b> Give each "thing" its own table and link them with an id. Vessel details live in one row of <code>vessels</code>; each voyage only stores <code>vessel_id</code>. Change the flag once and every voyage sees the new value. That's all normalization is: <b>store each fact once</b>.`,
        `<b>The three rules in plain words.</b> <b>1NF: one value per cell.</b> Not <code>ports = 'Singapore, Rotterdam'</code>; use one row per port. <b>2NF: if the key has two columns, every other column must need both.</b> In <code>assignments(crew_id, vessel_id, sign_on, crew_name)</code>, crew_name depends only on crew_id, so it belongs in <code>crew</code>. <b>3NF: no column should depend on another non-key column.</b> In <code>vessels(id, name, flag_code, flag_country)</code>, flag_country depends on flag_code, not on the vessel, so move it to a <code>flags</code> table.`,
        `<b>Quick test for any column:</b> "Is this a fact about this row's thing, or about some other thing?" If it's about another thing, it goes in that thing's table.`,
        `<b>When to break the rule:</b> sometimes you copy data on purpose, e.g. an order's total amount, or the price at the time of purchase. That's fine when you do it knowingly.`],
    d: `BEFORE: one big table (vessel facts repeated)
voyage_id | vessel_name | vessel_flag | to_port
----------+-------------+-------------+-----------
    7     | MV Aurora   | Panama      | Singapore
    8     | MV Aurora   | Panama      | Rotterdam
    9     | MV Aurora   | Panama      | Houston

AFTER: one table per thing, linked by vessel_id
vessels                        voyages
id | name      | flag          id | vessel_id | to_port
---+-----------+-------        ---+-----------+-----------
 1 | MV Aurora | Panama         7 |     1     | Singapore
                                8 |     1     | Rotterdam
                                9 |     1     | Houston` },
  { id: "t1-3", h: "Join types",
    p: [`A join combines rows from two tables where a condition is true. Think of it as: for each row on the left, find matching rows on the right.`,
        `<b>INNER JOIN</b> keeps only rows that match on both sides. <b>LEFT JOIN</b> keeps every left row; where there's no match, the right-side columns are NULL. <b>FULL JOIN</b> keeps unmatched rows from both sides. <b>CROSS JOIN</b> pairs every row with every row (rarely needed, but useful for generating combinations).`,
        `Two patterns without their own keyword: a <b>semi-join</b> ("vessels that have at least one voyage", written with EXISTS) and an <b>anti-join</b> ("vessels with no voyages", written with NOT EXISTS or LEFT JOIN … WHERE right.id IS NULL).`],
    t: [["Join", "Vessel with 2 voyages", "Vessel with 0 voyages"],
        ["INNER JOIN voyages", "2 rows", "dropped"],
        ["LEFT JOIN voyages", "2 rows", "1 row, voyage columns NULL"],
        ["WHERE EXISTS (voyage)", "1 row", "dropped"],
        ["WHERE NOT EXISTS (voyage)", "dropped", "1 row"]] },
  { id: "t1-4", h: "How a query is evaluated, and the NULL trap",
    p: [`You write SELECT first, but the database evaluates clauses in this logical order: <b>FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT</b>. That's why WHERE can't see aliases defined in SELECT, but ORDER BY can.`,
        `NULL means "unknown", and SQL uses three-valued logic: TRUE, FALSE, UNKNOWN. <code>NULL = NULL</code> is UNKNOWN, not TRUE, so you must write <code>IS NULL</code>. WHERE keeps only rows where the condition is TRUE, so UNKNOWN rows silently disappear.`,
        `This is why <code>NOT IN (subquery)</code> is dangerous: <code>5 NOT IN (1, NULL)</code> means <code>5 &lt;&gt; 1 AND 5 &lt;&gt; NULL</code> → TRUE AND UNKNOWN → UNKNOWN, so no rows come back. NOT EXISTS doesn't have this problem.`] }
],
2: [
  { id: "t2-1", h: "GROUP BY and aggregate functions",
    p: [`GROUP BY collapses all rows with the same group key into one output row. After grouping, each column in SELECT must either be in the GROUP BY or wrapped in an aggregate (COUNT, SUM, AVG, MIN, MAX), because a group has many values and the database needs to know which one you want.`,
        `Aggregates ignore NULLs: <code>AVG(cost_usd)</code> averages only non-NULL costs, and <code>COUNT(column)</code> counts non-NULL values, while <code>COUNT(*)</code> counts rows. A common source of "wrong" numbers is forgetting this.`,
        `<b>WHERE</b> filters rows before grouping; <b>HAVING</b> filters groups after. Postgres also has <code>COUNT(*) FILTER (WHERE status = 'OPEN')</code> for conditional aggregates. Portable version: <code>SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END)</code>.`] },
  { id: "t2-2", h: "CTEs: naming steps of a query",
    p: [`A Common Table Expression (<code>WITH name AS (...)</code>) is a named subquery you can refer to later in the statement. It turns one long nested query into readable steps, like variables in code.`,
        `In PostgreSQL 12+ (and MySQL 8), a CTE used once is usually inlined by the optimizer, so it's as fast as a subquery. You can force it to be computed once with <code>AS MATERIALIZED</code>.`,
        `<b>Recursive CTEs</b> (<code>WITH RECURSIVE</code>) walk hierarchies: a component tree (engine → pump → seal), an org chart, or a category tree. They are the SQL answer to "parent_id" tables.`] },
  { id: "t2-3", h: "Window functions",
    p: [`A window function computes a value for each row using a "window" of related rows, <b>without collapsing them</b>. GROUP BY gives one row per group; a window function keeps every row and adds a column.`,
        `<code>OVER (PARTITION BY x ORDER BY y)</code>: PARTITION BY splits rows into independent groups (like GROUP BY, but without collapsing), and ORDER BY defines the order inside each partition.`,
        `Families: <b>ranking</b> (ROW_NUMBER, RANK, DENSE_RANK, NTILE), <b>offset</b> (LAG, LEAD, FIRST_VALUE, LAST_VALUE), and <b>aggregate</b> (SUM, AVG, COUNT … OVER) for running totals and moving averages.`],
    d: `SUM(cost) OVER (PARTITION BY vessel ORDER BY month) AS running

vessel | month | cost | running
-------+-------+------+--------
  A    |  Jan  | 100  |   100    <- partition A starts
  A    |  Feb  |  50  |   150
  A    |  Mar  |  70  |   220
  B    |  Jan  |  30  |    30    <- partition B restarts the total
  B    |  Feb  |  90  |   120
(all 5 rows kept, unlike GROUP BY)` },
  { id: "t2-4", h: "Window frames",
    p: [`With ORDER BY inside OVER, aggregate windows use a default <b>frame</b>: from the first row of the partition up to the current row. That's what makes <code>SUM() OVER (ORDER BY month)</code> a running total.`,
        `The default frame is <code>RANGE</code>, which treats rows with equal ORDER BY values as one. If two rows share the same month, both get the same running total. Use <code>ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code> when you want strictly row-by-row.`,
        `A 7-day moving average: <code>AVG(x) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)</code>.`] }
],
3: [
  { id: "t3-1", h: "Documents and BSON",
    p: [`MongoDB stores <b>documents</b>: JSON-like objects with nested objects and arrays, saved in a binary format called BSON. Documents live in <b>collections</b> (the rough equivalent of tables), and documents in one collection may have different fields.`,
        `BSON has richer types than JSON: <code>ObjectId</code> (12-byte id that embeds a timestamp), <code>Date</code>, <code>Decimal128</code> for money, and separate <code>int</code>, <code>long</code>, <code>double</code>. Type matters in queries: <code>{ imo: 9000042 }</code> (number) does not match <code>"9000042"</code> (string).`,
        `Every document has a unique <code>_id</code> (auto-created as an ObjectId if you don't set one) with an automatic index. A single document is capped at <b>16 MB</b>, which is the hard limit behind "don't let arrays grow forever".`] },
  { id: "t3-2", h: "Embed or reference?",
    p: [`The main rule: <b>data that is read together should be stored together</b>. If the app always shows a purchase order with its lines, embed the lines; one read fetches everything, and one write updates it atomically.`,
        `Reference (store an id and look it up separately) when the related data is large, grows without limit, is shared by many parents, or is often read on its own.`,
        `In SQL you design entities first and write queries later. In MongoDB you list your queries first and design documents to answer them. That's the biggest mindset shift from SQL.`],
    t: [["Relationship", "Example", "Usual choice"],
        ["One-to-one", "Vessel → specs", "Embed"],
        ["One-to-few (bounded)", "Vessel → certificates (~10)", "Embed array"],
        ["One-to-many (hundreds+)", "Vessel → maintenance jobs", "Reference: vesselId on each job"],
        ["One-to-squillions", "Vessel → sensor readings", "Reference from child, or time-series collection"],
        ["Many-to-many over time", "Crew ↔ vessels", "Separate collection (assignments)"]] },
  { id: "t3-3", h: "How arrays are queried",
    p: [`A query on an array field matches if <b>any element</b> matches: <code>{ "certificates.name": "IOPP" }</code> finds vessels where at least one certificate is named IOPP.`,
        `With several conditions on the same array, each condition may be satisfied by a <b>different</b> element. <code>$elemMatch</code> forces all conditions onto the same element.`,
        `To update array elements: <code>$</code> updates the first element matched by the query, <code>$[]</code> updates all elements, and <code>$[name]</code> with <code>arrayFilters</code> updates only elements that match a filter.`] },
  { id: "t3-4", h: "Atomicity and update operators",
    p: [`Any write to a <b>single document</b> is atomic, even if it changes many fields and nested arrays at once. Good MongoDB design keeps things that must change together in one document, so you rarely need multi-document transactions.`,
        `Use update operators (<code>$set</code>, <code>$inc</code>, <code>$push</code>, <code>$pull</code>, <code>$addToSet</code>) instead of read-modify-write in Node. <code>$inc: { qty: -1 }</code> is safe under concurrency; reading qty in Node and writing qty - 1 back is not (week 8).`] }
],
4: [
  { id: "t4-1", h: "How a table is stored, and what a full scan costs",
    p: [`On disk, a PostgreSQL table (the "heap") is a file of 8 KB <b>pages</b>, each holding many rows in no particular order. Without an index, the only way to find vessel 42's voyages is to read every page: a <b>sequential scan</b>.`,
        `Sequential scans are not always bad. Reading pages in order is fast, and if you need a large share of the table (roughly more than 5–10%), it beats an index. The problem is needing 20 rows and reading 1 million.`,
        `<b>MySQL InnoDB is different:</b> the table itself is stored as a B-tree ordered by the primary key (a <i>clustered index</i>). Secondary indexes store the primary key value, so a lookup goes secondary index → primary key → row. That's why InnoDB primary keys should be small and ideally increasing.`] },
  { id: "t4-2", h: "The B-tree index",
    p: [`A B-tree index is a <b>sorted</b> copy of the indexed columns, with each entry pointing to its row. It's arranged as a shallow tree: a root page, branch pages, and leaf pages. Even with millions of rows the tree is usually only 3–4 levels deep, so finding one value takes 3–4 page reads instead of thousands.`,
        `Leaf pages are linked to their neighbours, so after finding the first match the database can walk forward through a <b>range</b> (<code>BETWEEN</code>, <code>&gt;</code>, <code>ORDER BY … LIMIT</code>) without going back to the root.`,
        `Because entries are sorted, a B-tree helps with <code>=</code>, <code>&lt; &gt; BETWEEN</code>, <code>ORDER BY</code>, and <code>LIKE 'abc%'</code> (prefix). It can't help with <code>LIKE '%abc'</code>, or with a function applied to the column (unless you index that expression).`],
    d: `                       [ root:  250 | 500 ]
                      /          |          \\
          [ 80 | 160 ]     [ 330 | 410 ]     [ 600 | 750 ]        <- branch pages
          /    |    \\        ...               ...
   [1..79] <-> [80..159] <-> [160..249] <-> ...                  <- leaf pages (linked list)
      |           |
   row ptrs    row ptrs  --> heap pages (the actual rows)

Find vessel_id = 120: root -> branch -> leaf -> row   (4 page reads, not 10,000)` },
  { id: "t4-3", h: "Composite indexes and column order",
    p: [`A composite index on (a, b, c) is sorted by a, then by b within each a, then by c. Think of a phone book sorted by (last name, first name): easy to find "Sharma, Aarav" or every "Sharma", but useless for finding every "Aarav".`,
        `That's the <b>leftmost prefix rule</b>: (a, b, c) can serve queries on a, on a+b, and on a+b+c, but not on b or c alone.`,
        `Order the columns: <b>equality filters first, then the sort column, then range filters</b>. Once the index meets a range condition, the columns after it can no longer be used for seeking or sorting.`] },
  { id: "t4-4", h: "How the planner uses indexes, and what they cost",
    p: [`<b>Index Scan</b>: walk the index, fetch each matching row from the heap. Great for few rows. <b>Bitmap Index Scan + Bitmap Heap Scan</b>: collect all matching row locations first, then read heap pages in physical order. Used for a medium number of rows, or to combine two indexes. <b>Index Only Scan</b>: every needed column is in the index, so the heap is skipped.`,
        `<b>Selectivity</b> is the fraction of rows a condition matches. The planner estimates it from statistics and picks the cheapest plan, which is why an index on a column like <code>status</code> (3 values) is often ignored.`,
        `Indexes aren't free. Every INSERT, UPDATE, and DELETE must update every index on the table; they take disk and memory, and they compete for cache. Five well-chosen indexes beat fifteen random ones.`] }
],
5: [
  { id: "t5-1", h: "What happens when you run a query",
    p: [`<b>Parse</b> (check syntax) → <b>rewrite</b> (expand views, rules) → <b>plan</b> (choose how to execute) → <b>execute</b>. The planner is <b>cost-based</b>: it generates many possible plans, estimates the cost of each, and picks the cheapest.`,
        `Cost estimates come from <b>statistics</b> collected by ANALYZE (autovacuum runs it automatically): row counts, number of distinct values, the most common values, and histograms of value distribution per column.`,
        `When statistics are wrong (after a bulk load, or when columns are correlated, e.g. "type = LNG" and "built_year &gt; 2015"), estimates are wrong and the plan is bad. Run <code>ANALYZE table</code>, or create extended statistics with <code>CREATE STATISTICS</code>.`] },
  { id: "t5-2", h: "The three join algorithms",
    p: [`The planner chooses how to physically join two inputs. Knowing all three explains most plans you'll see.`],
    t: [["Algorithm", "How it works", "Good when"],
        ["Nested Loop", "For each outer row, look up matching inner rows (ideally via an index)", "Outer side is small and the inner side has an index on the join key"],
        ["Hash Join", "Build a hash table of the smaller input, then probe it with each row of the larger", "Large inputs, equality joins, no useful index"],
        ["Merge Join", "Sort both inputs by the join key, then walk them together", "Both inputs are already sorted (e.g. from indexes), or very large"]] },
  { id: "t5-3", h: "Reading EXPLAIN ANALYZE",
    p: [`<code>cost=0.42..8.44</code>: estimated startup cost .. total cost, in arbitrary units (only useful for comparing plans). <code>rows=</code> is the estimated row count. With ANALYZE you also get <code>actual time=</code> (ms) and actual <code>rows=</code>.`,
        `<code>loops=N</code> means the node ran N times; actual time and rows are <b>per loop</b>, so multiply. An inner Index Scan of 0.05 ms × 50,000 loops is 2.5 seconds.`,
        `<code>BUFFERS</code> shows pages: <code>shared hit</code> came from memory, <code>read</code> came from disk. A query that's fast the second time is often just reading from cache.`,
        `What to look for: the node with the largest actual time; a big gap between estimated and actual rows; Seq Scans on large tables with "Rows Removed by Filter" in the millions; Sort nodes spilling to disk ("external merge").`] },
  { id: "t5-4", h: "Why apps are slow: the usual causes",
    p: [`In order of how often you'll see them: (1) <b>missing or wrong index</b>; (2) <b>N+1 queries</b>: one query per row in a loop, often hidden by an ORM; (3) <b>fetching too much</b>: SELECT * with big columns, or no LIMIT; (4) <b>OFFSET pagination</b> deep into a table; (5) <b>non-sargable conditions</b> (functions on columns, implicit type casts); (6) <b>lock waits</b>: the query is fast but waits for another transaction.`,
        `Measure first, using pg_stat_statements or the slow log. Optimize the queries with the highest <i>total</i> time, not the ones that look ugliest.`] }
],
6: [
  { id: "t6-1", h: "MongoDB index types",
    p: [`MongoDB (WiredTiger storage engine) uses B-tree indexes, so everything from week 4 about sorted order, prefixes and ranges applies.`],
    t: [["Type", "Example", "Use for"],
        ["Single field", "{ imo: 1 }", "Lookups and sorts on one field"],
        ["Compound", "{ vesselId: 1, dueDate: 1 }", "Multi-field filters + sort (order matters)"],
        ["Multikey", "{ \"certificates.expires\": 1 }", "Automatic when the field is an array; one key per element"],
        ["Unique", "{ imo: 1 }, { unique: true }", "Enforcing no duplicates"],
        ["Partial", "partialFilterExpression: { status: \"OPEN\" }", "Index only the documents you query"],
        ["TTL", "{ ts: 1 }, { expireAfterSeconds: 86400 }", "Auto-delete old documents (sessions, logs)"],
        ["Hashed", "{ vesselId: \"hashed\" }", "Shard keys with even distribution"],
        ["Text / 2dsphere", "{ notes: \"text\" }, { position: \"2dsphere\" }", "Keyword search, geo queries (vessel positions)"]] },
  { id: "t6-2", h: "How the MongoDB query planner chooses",
    p: [`For a new query shape, MongoDB finds the candidate indexes, runs the candidate plans briefly <b>in parallel</b>, and picks the one that returns results with the least work. The winner is cached for that query shape and re-evaluated when performance changes.`,
        `Stages you'll see in explain(): <b>COLLSCAN</b> (full collection scan, the Seq Scan of Mongo), <b>IXSCAN</b> (index scan), <b>FETCH</b> (load the full document), <b>SORT</b> (in-memory sort, a sign the index doesn't provide the order), <b>PROJECTION_COVERED</b> (answered from the index alone).`,
        `The key ratio: <code>totalKeysExamined : totalDocsExamined : nReturned</code>. Ideal is close to 1 : 1 : 1. Examining 50,000 docs to return 20 means the index isn't selective enough.`] },
  { id: "t6-3", h: "Why the ESR rule works",
    p: [`<b>Equality</b> fields first: each equality narrows the index to one contiguous section. <b>Sort</b> field next: inside that section, entries are already in sort order, so no SORT stage is needed. <b>Range</b> fields last: a range spans many values, so if it came before the sort field, the results would no longer be in sort order.`,
        `This is the same logic as the SQL rule in week 4. Once you see it as "walking a sorted list", you can design indexes for any database.`] },
  { id: "t6-4", h: "Memory and the working set",
    p: [`MongoDB is fast when the <b>working set</b> (frequently used indexes and documents) fits in RAM. WiredTiger's cache defaults to about 50% of (RAM − 1 GB); the OS file cache helps beyond that.`,
        `Check index sizes with <code>db.collection.stats().indexSizes</code> or <code>db.collection.totalIndexSize()</code>. If indexes exceed RAM, every query risks disk reads. Remove unused indexes and avoid indexing fields you never filter on.`] }
],
7: [
  { id: "t7-1", h: "The pipeline model",
    p: [`An aggregation is a list of <b>stages</b>. Documents flow through them in order, each stage transforming the stream, like Unix pipes: <code>cat | grep | sort | uniq -c</code>.`,
        `Each stage only sees the output of the previous one. After <code>$group</code>, the original fields are gone unless you carried them through an accumulator.`],
    t: [["SQL", "Aggregation stage"],
        ["WHERE", "$match"],
        ["GROUP BY + aggregates", "$group with $sum, $avg, $min, $max, $push"],
        ["HAVING", "$match after $group"],
        ["SELECT columns / expressions", "$project, $addFields, $set"],
        ["ORDER BY / LIMIT / OFFSET", "$sort, $limit, $skip"],
        ["LEFT JOIN", "$lookup (+ $unwind)"],
        ["UNION ALL", "$unionWith"],
        ["Window functions", "$setWindowFields (5.0+)"]] },
  { id: "t7-2", h: "How pipelines are optimized",
    p: [`Only stages at the <b>start</b> of the pipeline can use indexes: a leading <code>$match</code>, <code>$sort</code>, or <code>$geoNear</code>. Once data passes through <code>$group</code> or <code>$project</code>, it's an in-memory stream with no indexes.`,
        `The optimizer helps: it moves <code>$match</code> earlier when it can, merges <code>$sort</code> + <code>$limit</code> into a top-N sort, and loads only the fields later stages need. Don't rely on it for big decisions; write the pipeline in a good order yourself.`,
        `Each stage can use up to 100 MB of RAM. Beyond that, it needs to spill to disk (<code>allowDiskUse</code>, on by default since 6.0), which is slower. Large <code>$group</code> and <code>$sort</code> stages hit this first.`] },
  { id: "t7-3", h: "$lookup: joins in MongoDB",
    p: [`<code>$lookup</code> is a left outer join: each input document gets an array of matching documents from another collection (empty if none). <code>$unwind</code> then turns that array into one document per element, much like a join's output rows.`,
        `For each input document, $lookup queries the other collection, so <b>always index the foreignField</b>. 1M input documents means 1M lookups. That's why you group or filter first, then look up.`,
        `If a $lookup runs on every request in a hot path, it's a schema design signal. Consider embedding or copying the needed fields (the extended reference pattern).`] }
],
8: [
  { id: "t8-1", h: "ACID",
    p: [`<b>Atomicity</b>: all statements in a transaction take effect, or none do. <b>Consistency</b>: a transaction moves the database from one valid state to another; constraints are never violated at commit. <b>Isolation</b>: concurrent transactions don't see each other's partial work (to a degree set by the isolation level). <b>Durability</b>: once COMMIT returns, the data survives a crash, because it has been written to the write-ahead log on disk.`,
        `Outside an explicit BEGIN … COMMIT, every statement is its own transaction (autocommit). In Node, all statements of one transaction must run on the <b>same connection</b>: use <code>const c = await pool.connect()</code>, not <code>pool.query()</code>, which may use a different connection each time.`] },
  { id: "t8-2", h: "Isolation levels and anomalies",
    p: [`Stronger isolation prevents more anomalies but causes more waiting or retries. The SQL standard defines four levels; real databases implement them slightly differently.`,
        `PostgreSQL defaults to <b>Read Committed</b>: each statement sees data committed before that statement started. MySQL InnoDB defaults to <b>Repeatable Read</b>: the whole transaction sees one snapshot, and InnoDB also takes "gap locks" to block phantoms for locking reads.`,
        `At <b>Serializable</b>, Postgres uses Serializable Snapshot Isolation: transactions run as if one after another, and if that's impossible, one fails with error <code>40001</code> and your code must retry it.`],
    t: [["Level", "Dirty read", "Non-repeatable read", "Phantom"],
        ["Read Uncommitted", "possible (never in PG)", "possible", "possible"],
        ["Read Committed (PG default)", "no", "possible", "possible"],
        ["Repeatable Read (MySQL default)", "no", "no", "possible by standard; no in PG"],
        ["Serializable", "no", "no", "no"]] },
  { id: "t8-3", h: "Locks",
    p: [`Writes take <b>row-level locks</b>: two transactions updating the same row means the second waits until the first commits or rolls back. Readers don't take row locks in Postgres or InnoDB (thanks to MVCC, week 9).`,
        `<code>SELECT … FOR UPDATE</code> locks rows you've read so nobody can change them until you commit. <code>FOR SHARE</code> allows other readers to lock too, but blocks writers. <code>NOWAIT</code> fails immediately instead of waiting; <code>SKIP LOCKED</code> skips locked rows.`,
        `A <b>deadlock</b> is a cycle of waits: A waits for B, B waits for A. The database detects it (Postgres checks after <code>deadlock_timeout</code>, default 1 s) and aborts one transaction.`] },
  { id: "t8-4", h: "Pessimistic vs. optimistic concurrency",
    p: [`<b>Pessimistic</b>: lock first, then work (<code>FOR UPDATE</code>). Safe and simple, but holds locks, so keep the transaction short and never wait on a user or an HTTP call while holding locks.`,
        `<b>Optimistic</b>: don't lock; detect conflicts at write time with a version number or updated_at check, and retry or show "someone else changed this". Best when conflicts are rare and edits are slow, e.g. a user editing a form for minutes, or a mobile app syncing offline changes.`] }
],
9: [
  { id: "t9-1", h: "MVCC: multiple row versions",
    p: [`Multi-Version Concurrency Control lets readers and writers work at the same time without blocking each other. Instead of overwriting a row, PostgreSQL writes a <b>new version</b> of it. Each version carries <code>xmin</code> (the transaction that created it) and <code>xmax</code> (the one that deleted or replaced it).`,
        `Each transaction or statement has a <b>snapshot</b>: the set of transactions that had committed when it started. A row version is visible if it was created by a transaction in your snapshot and not yet deleted by one. So a long report sees a consistent picture even while others update.`,
        `MySQL InnoDB does the same thing differently: it updates the row in place and keeps the old versions in an <b>undo log</b>, from which older snapshots are rebuilt.`],
    d: `UPDATE vessels SET flag = 'SG' WHERE id = 42;   -- run by transaction 901

heap page:
  (id=42, flag='PA')  xmin=500  xmax=901    <- old version: still visible to snapshots older than 901
  (id=42, flag='SG')  xmin=901  xmax=-      <- new version: visible after 901 commits

Once no running transaction needs the old version it is "dead", and VACUUM reclaims it.` },
  { id: "t9-2", h: "VACUUM, bloat, and long transactions",
    p: [`Dead row versions take space until <b>VACUUM</b> marks it reusable. <b>Autovacuum</b> does this automatically after enough rows change. If it can't keep up, tables and indexes <b>bloat</b>: they grow and queries read more pages.`,
        `VACUUM can't remove versions that some open transaction might still need. One session left "idle in transaction" for hours (a crashed script, a forgotten BEGIN in a GUI tool) blocks cleanup for the whole database. Find them with <code>SELECT pid, state, xact_start FROM pg_stat_activity WHERE state = 'idle in transaction'</code>.`,
        `Postgres can skip index updates when an UPDATE doesn't change any indexed column and the page has free space (a <b>HOT update</b>). Another reason not to index columns you update often.`] },
  { id: "t9-3", h: "The write-ahead log (WAL)",
    p: [`Before changing data pages, the database writes the change to a sequential <b>log</b> on disk (Postgres: WAL; MySQL: redo log + binlog; MongoDB: journal + oplog). COMMIT returns once the log is flushed. Data pages are written later, in batches, at <b>checkpoints</b>.`,
        `After a crash, the database replays the log to restore every committed change: that's the D in ACID. The same log is shipped to replicas (<b>replication</b>) and archived for <b>point-in-time recovery</b>. One mechanism powers durability, replication, and backups.`] },
  { id: "t9-4", h: "MongoDB replica sets and consistency",
    p: [`A <b>replica set</b> is one <b>primary</b> (accepts writes) and usually two or more <b>secondaries</b> that copy the primary's <b>oplog</b> (a log of operations). If the primary fails, the members hold an <b>election</b> and promote a secondary, usually within seconds.`,
        `Writes acknowledged only by the primary (<code>w: 1</code>) can be <b>rolled back</b> if the primary dies before secondaries copy them. <code>w: "majority"</code> waits until most members have the write, so it survives failover.`,
        `<b>Read preference</b> chooses which member serves reads (primary, secondary, nearest). <b>Read concern</b> chooses how durable the returned data must be (local, majority, snapshot).`,
        `Multi-document transactions (4.0+ on replica sets) use snapshot isolation. If two transactions write the same document, one gets a <b>WriteConflict</b> and is retried. Transactions should be short: the default limit is 60 seconds.`] }
],
10: [
  { id: "t10-1", h: "Two design philosophies",
    p: [`<b>Relational design</b> starts from entities and relationships, normalizes them, and trusts the query planner to answer any question with joins. The schema is query-neutral: new reports rarely need schema changes.`,
        `<b>Document design</b> starts from the application's access patterns and shapes documents so the most frequent operations touch one document. It's very fast for the patterns you designed for and awkward for ones you didn't.`,
        `Neither is "better". The questions to ask: How variable is the data's shape? How strict are the relationships and rules? Are the queries known up front or ad hoc? What volume and growth?`] },
  { id: "t10-2", h: "MongoDB design patterns",
    p: [`These patterns come up again and again. Learn the names; they make design discussions much faster.`],
    t: [["Pattern", "Idea", "Fleet example"],
        ["Extended reference", "Copy a few frequently read fields from the referenced document", "Store vessel name and type on each assignment"],
        ["Subset", "Embed only the most recent or most used items; keep the rest separate", "Last 5 inspections on the vessel; full history in its own collection"],
        ["Bucket", "Group many small items into one document by time or count", "One doc per vessel/sensor/hour of readings"],
        ["Computed", "Pre-compute values on write instead of on every read", "totalUsd stored on the purchase order"],
        ["Attribute", "Turn many optional fields into an array of {k, v} pairs that one index covers", "Vessel-type-specific attributes"],
        ["Outlier", "Handle rare huge cases separately, with an overflow flag", "A vessel with 10,000 documents attached"],
        ["Schema versioning", "Add schemaVersion and migrate documents lazily", "Changing the checklist format without downtime"]] },
  { id: "t10-3", h: "Denormalization and keeping copies in sync",
    p: [`Every copied field is a promise to update it everywhere. Options, from simplest: (1) accept that it's a <b>snapshot</b>, e.g. the vessel name at the time of the purchase order, which is often what the business wants anyway; (2) update copies in the same transaction; (3) update copies asynchronously from a <b>change stream</b> (Mongo) or an outbox table (SQL).`,
        `Copy fields that rarely change and are read often. Never copy fields that change constantly.`] },
  { id: "t10-4", h: "JSONB: documents inside PostgreSQL",
    p: [`<code>JSONB</code> stores JSON in a parsed binary form, so it can be indexed and queried efficiently (plain <code>JSON</code> stores the text). Operators: <code>-&gt;</code> returns JSON, <code>-&gt;&gt;</code> returns text, <code>@&gt;</code> tests containment, <code>?</code> tests whether a key exists.`,
        `A <b>GIN</b> index indexes the keys and values inside the document. <code>jsonb_ops</code> (default) supports more operators; <code>jsonb_path_ops</code> is smaller and faster but supports only <code>@&gt;</code>.`,
        `JSONB is great for genuinely variable data next to normal columns. If every row has the same fields, use real columns: you get types, constraints, better statistics, and smaller storage. MySQL has a <code>JSON</code> type too, indexed through generated columns or multi-valued indexes.`] }
],
11: [
  { id: "t11-1", h: "The scaling ladder",
    p: [`Scale in this order, because each step is more complex than the one before: (1) <b>fix queries and indexes</b>: often a 10–100x win for free; (2) <b>scale up</b>: more RAM so the working set fits; (3) <b>cache</b> hot reads (Redis, HTTP caching); (4) <b>read replicas</b> for read-heavy load; (5) <b>partition</b> big tables; (6) <b>shard</b> across servers when one machine can't handle the writes or the data size.`,
        `Most business applications, including large ERPs, live happily at steps 1–4. Know sharding well, but don't reach for it early.`] },
  { id: "t11-2", h: "Connections and pooling",
    p: [`PostgreSQL starts a separate <b>process</b> for every connection, using several MB of memory, and performance drops with too many active connections. MySQL uses a thread per connection, which is lighter but still limited. Opening a connection also costs a TCP + TLS + authentication handshake.`,
        `A <b>pool</b> keeps a few connections open and lends them to requests. Size it small: a good starting point for total active connections is roughly 2–4 × the database server's CPU cores, shared across <i>all</i> app instances. More connections usually means more contention, not more throughput.`,
        `<b>PgBouncer</b> sits between apps and Postgres and multiplexes thousands of client connections onto a small number of server connections. In transaction mode, session features like prepared statements and SET need care.`] },
  { id: "t11-3", h: "Replication and replica lag",
    p: [`With <b>asynchronous replication</b> (the default in Postgres streaming replication, MySQL binlog replication, and MongoDB), the primary commits without waiting for replicas, which apply changes a little later. That delay is <b>replica lag</b>: usually milliseconds, but seconds or minutes under heavy load.`,
        `Lag causes "read your own writes" bugs: the user saves, the next read goes to a replica, and the old value appears. Fixes: read from the primary right after a write, sticky sessions, or causally consistent sessions in MongoDB.`,
        `<b>Synchronous replication</b> waits for a replica before COMMIT returns. No data loss on failover, at the cost of write latency.`] },
  { id: "t11-4", h: "Partitioning vs. sharding",
    p: [`<b>Partitioning</b> splits one table into smaller tables <i>on the same server</i>, by range (dates), list (region), or hash. Benefits: <b>partition pruning</b> (queries skip irrelevant partitions), and dropping old data by dropping a partition. It doesn't add hardware.`,
        `<b>Sharding</b> splits data across <i>multiple servers</i>. In MongoDB, a <code>mongos</code> router sends each query to the shard(s) holding the matching <b>shard key</b> range; data is split into chunks that a balancer moves between shards.`,
        `A good shard key has <b>high cardinality</b> (many distinct values), <b>even frequency</b> (no single hot value), and is <b>not monotonically increasing</b> (otherwise all inserts hit one shard). It should also appear in most queries, so they are <b>targeted</b> to one shard instead of <b>scatter-gather</b> to all.`],
    d: `Targeted query (filter includes shard key)       Scatter-gather (no shard key in filter)

   app -> mongos -> shard B                        app -> mongos -> shard A
                                                                 -> shard B
                                                                 -> shard C   (waits for the slowest)` }
],
12: [
  { id: "t12-1", h: "Backup types, RPO and RTO",
    p: [`<b>Logical backups</b> (pg_dump, mysqldump, mongodump) export data as SQL or BSON. They're portable across versions and good for single databases or tables, but slow to restore for large datasets.`,
        `<b>Physical backups</b> (pg_basebackup, Percona XtraBackup, filesystem or cloud snapshots) copy the data files themselves. They're faster to restore for big databases and are the base for point-in-time recovery.`,
        `Two numbers define your backup strategy: <b>RPO</b> (Recovery Point Objective): how much data you can afford to lose, e.g. 5 minutes. <b>RTO</b> (Recovery Time Objective): how long you can be down, e.g. 1 hour. A nightly dump means an RPO of up to 24 hours. Is that acceptable for crew payroll?`] },
  { id: "t12-2", h: "Point-in-time recovery",
    p: [`PITR = a <b>base backup</b> + every <b>log record</b> since then (Postgres WAL, MySQL binlog, MongoDB oplog). To restore to 14:32 yesterday: restore the base backup, then replay the log up to 14:31:59. This recovers from "someone ran DELETE without a WHERE" with only seconds of data lost.`,
        `Managed services (AWS RDS, Azure Database, MongoDB Atlas) do this for you with a retention window. Know how to trigger a restore before you need it in an emergency.`] },
  { id: "t12-3", h: "What to monitor",
    p: [`<b>Cache hit ratio</b>: should be above ~99% for OLTP workloads (<code>SELECT sum(blks_hit) * 100.0 / sum(blks_hit + blks_read) FROM pg_stat_database</code>). <b>Connections</b> vs. the limit. <b>Replication lag</b>. <b>Slow queries</b> (top by total time). <b>Lock waits and deadlocks</b>. <b>Disk usage and table/index bloat</b>. <b>Long-running transactions</b>.`,
        `MongoDB: <code>db.serverStatus()</code> (connections, opcounters, WiredTiger cache), <code>db.currentOp()</code> for running operations, the profiler for slow operations, and <code>rs.status()</code> for replica health and lag.`] },
  { id: "t12-4", h: "Safe schema changes in production",
    p: [`Some changes lock a table while they run. On a busy table, that means downtime. Safe habits for Postgres: <code>CREATE INDEX CONCURRENTLY</code> (doesn't block writes); adding a column with a constant default is instant since PG 11; add <code>NOT NULL</code> or foreign keys as <code>NOT VALID</code> first, then <code>VALIDATE CONSTRAINT</code> separately; set a <code>lock_timeout</code> so a migration fails fast instead of queueing behind a long query and blocking everyone.`,
        `For renames and type changes, use <b>expand → migrate → contract</b>: add the new column, write to both, backfill in batches, switch reads, then drop the old column in a later release. This matters even more when mobile app versions in the field still call old APIs.`] }
]
};

const WEEKS = [
/* ===== WEEK 1 ===== */
{
  n: 1, phase: 0, title: "SQL joins and schema design", engine: "SQL",
  summary: "Get fluent with relational thinking: keys, constraints, and every join type. Most slow or wrong queries start with a join that does something you didn't expect.",
  goals: [
    "Explain 1NF, 2NF, 3NF with an example from your own product",
    "Write INNER, LEFT, and anti-joins (NOT EXISTS) without looking anything up",
    "Know the logical order a query runs in: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY",
    "Spot the 'LEFT JOIN silently became INNER JOIN' bug"
  ],
  tasks: ["Load the practice dataset (Practice dataset tab)", "Read the PostgreSQL tutorial chapters on joins and constraints", "Do 10 join problems on pgexercises.com", "At work: draw the ER diagram for one module your team owns"],
  res: [RES.pgex, RES.lc, RES.pgdocs],
  example: {
    title: "Who is onboard each vessel right now?",
    lang: "sql",
    code: `SELECT v.name     AS vessel,
       c.full_name,
       c.rank,
       a.sign_on
FROM vessels v
JOIN assignments a ON a.vessel_id = v.id
                  AND a.sign_off IS NULL      -- open contract = currently onboard
JOIN crew c        ON c.id = a.crew_id
ORDER BY v.name, c.rank;`,
    why: [
      "The join condition carries the business rule (<code>sign_off IS NULL</code>). Putting it in <code>ON</code> or <code>WHERE</code> gives the same result for an INNER JOIN, but not for a LEFT JOIN. That difference is this week's most important lesson.",
      "Always join on keys (<code>vessel_id = v.id</code>). If you ever join on names or text, the schema probably needs a foreign key."
    ]
  },
  ex: [
    { id: "1a", level: "easy", engine: "PostgreSQL", title: "Vessels older than 20 years",
      prompt: "List each vessel older than 20 years with its age in years, oldest first. Show name, type, built_year, and age.",
      hint: "You can't use the alias <code>age</code> inside WHERE, because WHERE runs before SELECT.",
      solution: `SELECT name, type, built_year,
       EXTRACT(YEAR FROM CURRENT_DATE)::int - built_year AS age
FROM vessels
WHERE built_year <= EXTRACT(YEAR FROM CURRENT_DATE) - 20
ORDER BY built_year;`,
      why: ["Logical order: FROM → WHERE → SELECT → ORDER BY. ORDER BY may use the alias; WHERE may not.", "MySQL: use <code>YEAR(CURDATE()) - built_year</code>."] },
    { id: "1b", level: "medium", engine: "PostgreSQL", title: "Voyages per vessel in 2025, including vessels with none",
      prompt: "For every vessel, show the number of voyages that departed in 2025 and the total distance. Vessels with zero voyages must still appear with 0.",
      hint: "If you put the date filter in WHERE, vessels with no 2025 voyages disappear. Where else can the filter go?",
      solution: `SELECT v.name,
       COUNT(vo.id)                     AS voyages_2025,
       COALESCE(SUM(vo.distance_nm), 0) AS total_nm
FROM vessels v
LEFT JOIN voyages vo
       ON vo.vessel_id = v.id
      AND vo.departed_at >= '2025-01-01'
      AND vo.departed_at <  '2026-01-01'
GROUP BY v.id, v.name
ORDER BY total_nm DESC;`,
      why: ["<b>Trap 1:</b> <code>WHERE vo.departed_at ...</code> removes the NULL rows produced by the LEFT JOIN, turning it into an INNER JOIN.", "<b>Trap 2:</b> <code>COUNT(*)</code> would count 1 for a vessel with no voyages, because the NULL-filled row still exists. <code>COUNT(vo.id)</code> skips NULLs.", "The half-open range <code>&gt;= start AND &lt; next start</code> is index-friendly and correct for timestamps."] },
    { id: "1c", level: "medium", engine: "PostgreSQL", title: "Vessels with no Master onboard",
      prompt: "Find vessels that currently have no crew member with rank 'Master' onboard. This is a safety-compliance report.",
      hint: "This is an anti-join. Think NOT EXISTS.",
      solution: `SELECT v.id, v.name
FROM vessels v
WHERE NOT EXISTS (
  SELECT 1
  FROM assignments a
  JOIN crew c ON c.id = a.crew_id
  WHERE a.vessel_id = v.id
    AND a.sign_off IS NULL
    AND c.rank = 'Master'
);`,
      why: ["NOT EXISTS stops at the first match per vessel, and the planner turns it into an efficient anti-join.", "Avoid <code>NOT IN (subquery)</code>: if the subquery returns even one NULL, NOT IN returns no rows at all."] },
    { id: "1d", level: "hard", engine: "PostgreSQL", title: "Experienced crew who never sailed on a tanker",
      prompt: "Find crew who have served on at least 3 different vessels and have never served on a Tanker. Show the number of distinct vessels.",
      hint: "Combine GROUP BY / HAVING COUNT(DISTINCT ...) with a correlated NOT EXISTS.",
      solution: `SELECT c.id, c.full_name,
       COUNT(DISTINCT a.vessel_id) AS vessels_served
FROM crew c
JOIN assignments a ON a.crew_id = c.id
WHERE NOT EXISTS (
  SELECT 1
  FROM assignments a2
  JOIN vessels v2 ON v2.id = a2.vessel_id
  WHERE a2.crew_id = c.id
    AND v2.type = 'Tanker'
)
GROUP BY c.id, c.full_name
HAVING COUNT(DISTINCT a.vessel_id) >= 3
ORDER BY vessels_served DESC;`,
      why: ["A common wrong answer is <code>WHERE v.type &lt;&gt; 'Tanker'</code>. That only drops the tanker rows, so someone with 3 bulk carriers + 1 tanker still qualifies.", "\"Never did X\" means a condition on the whole set of rows for that person, so it needs NOT EXISTS (or a HAVING with a conditional count: <code>HAVING COUNT(*) FILTER (WHERE v.type='Tanker') = 0</code>)."] }
  ]
},
/* ===== WEEK 2 ===== */
{
  n: 2, phase: 0, title: "Aggregation, CTEs, and window functions", engine: "SQL",
  summary: "GROUP BY collapses rows; window functions keep them. Once window functions click, many reports that used to need app code become one query.",
  goals: [
    "Know when to use WHERE vs HAVING",
    "Write readable multi-step queries with CTEs (WITH)",
    "Use ROW_NUMBER, RANK, LAG/LEAD, and running SUM",
    "Solve 'latest row per group' in two different ways"
  ],
  tasks: ["Read the PostgreSQL window functions tutorial", "Do the Aggregates section on pgexercises.com", "Rewrite one report query at work using a CTE", "At work: find a report built in Node loops that could be one SQL query"],
  res: [RES.pgwin, RES.pgex, RES.lc],
  example: {
    title: "Rank vessels by maintenance spend within each vessel type",
    lang: "sql",
    code: `WITH cost AS (
  SELECT v.id, v.name, v.type, SUM(j.cost_usd) AS total_cost
  FROM vessels v
  JOIN maintenance_jobs j ON j.vessel_id = v.id
  GROUP BY v.id, v.name, v.type
)
SELECT name, type, total_cost,
       RANK() OVER (PARTITION BY type ORDER BY total_cost DESC) AS rank_in_type
FROM cost
ORDER BY type, rank_in_type;`,
    why: [
      "The CTE does the GROUP BY (one row per vessel). The window function then ranks those rows without collapsing them.",
      "<code>PARTITION BY</code> restarts the ranking for each type. <code>RANK</code> leaves gaps after ties (1,1,3); <code>DENSE_RANK</code> doesn't (1,1,2); <code>ROW_NUMBER</code> never ties."
    ]
  },
  ex: [
    { id: "2a", level: "easy", engine: "PostgreSQL", title: "Vessels that spent more than $50,000",
      prompt: "Using only completed jobs (status = 'DONE'), list vessel_ids whose total maintenance cost is above 50,000, highest first.",
      hint: "One filter applies to rows, the other to groups.",
      solution: `SELECT vessel_id, SUM(cost_usd) AS spent
FROM maintenance_jobs
WHERE status = 'DONE'            -- row filter, before grouping
GROUP BY vessel_id
HAVING SUM(cost_usd) > 50000     -- group filter, after grouping
ORDER BY spent DESC;`,
      why: ["Put every filter you can in WHERE: it shrinks the data before the expensive grouping step and can use indexes."] },
    { id: "2b", level: "medium", engine: "PostgreSQL", title: "Latest voyage for every vessel",
      prompt: "Return the most recent voyage (by departed_at) for each vessel. Write it two ways.",
      hint: "One portable way uses ROW_NUMBER. Postgres has a shortcut: DISTINCT ON.",
      solution: `-- Portable (PostgreSQL, MySQL 8+, SQL Server)
SELECT *
FROM (
  SELECT vo.*,
         ROW_NUMBER() OVER (PARTITION BY vessel_id ORDER BY departed_at DESC) AS rn
  FROM voyages vo
) t
WHERE rn = 1;

-- PostgreSQL shortcut
SELECT DISTINCT ON (vessel_id) *
FROM voyages
ORDER BY vessel_id, departed_at DESC;

-- Helps both:
CREATE INDEX idx_voyages_vessel_dep ON voyages (vessel_id, departed_at DESC);`,
      why: ["'Top-N per group' is one of the most common interview and real-world queries.", "With 500 vessels and 1M voyages, a LATERAL join (<code>FROM vessels v CROSS JOIN LATERAL (SELECT ... WHERE vessel_id = v.id ORDER BY departed_at DESC LIMIT 1)</code>) can be fastest: 500 tiny index lookups instead of sorting 1M rows. Try all three with EXPLAIN ANALYZE."] },
    { id: "2c", level: "hard", engine: "PostgreSQL", title: "Longest idle gap per vessel",
      prompt: "A vessel is idle between arriving from one voyage and departing on the next. For each vessel, find its single longest idle period (from, to, duration).",
      hint: "LAG(arrived_at) over voyages ordered by departed_at gives you the previous arrival on the same row.",
      solution: `WITH ordered AS (
  SELECT vessel_id, departed_at,
         LAG(arrived_at) OVER (PARTITION BY vessel_id ORDER BY departed_at) AS prev_arrival
  FROM voyages
),
gaps AS (
  SELECT vessel_id,
         prev_arrival           AS idle_from,
         departed_at            AS idle_to,
         departed_at - prev_arrival AS idle
  FROM ordered
  WHERE prev_arrival IS NOT NULL
)
SELECT DISTINCT ON (vessel_id) vessel_id, idle_from, idle_to, idle
FROM gaps
ORDER BY vessel_id, idle DESC;`,
      why: ["LAG/LEAD let you compare a row with its neighbour without a self-join.", "With the random practice data, some gaps are negative (voyages overlap). In real data that's a data-quality alert. Add <code>WHERE idle &lt; interval '0'</code> to find them; that's a useful query in its own right."] },
    { id: "2d", level: "hard", engine: "PostgreSQL", title: "Monthly spend with running total and month-over-month change",
      prompt: "For completed jobs, show per month: spend, running total since the start, change vs. previous month, and % change.",
      hint: "Aggregate per month in a CTE first, then apply SUM() OVER and LAG() over the monthly rows.",
      solution: `WITH monthly AS (
  SELECT date_trunc('month', done_date) AS month,
         SUM(cost_usd)                  AS spend
  FROM maintenance_jobs
  WHERE status = 'DONE'
  GROUP BY 1
)
SELECT month,
       spend,
       SUM(spend) OVER (ORDER BY month)            AS running_total,
       spend - LAG(spend) OVER (ORDER BY month)    AS change_vs_prev,
       ROUND(100.0 * (spend - LAG(spend) OVER (ORDER BY month))
             / NULLIF(LAG(spend) OVER (ORDER BY month), 0), 1) AS pct_change
FROM monthly
ORDER BY month;`,
      why: ["<code>SUM() OVER (ORDER BY ...)</code> is a running total because the default window frame is 'from the start to the current row'.", "<code>NULLIF(x, 0)</code> avoids division-by-zero errors.", "MySQL: replace date_trunc with <code>DATE_FORMAT(done_date, '%Y-%m-01')</code>."] }
  ]
},
/* ===== WEEK 3 ===== */
{
  n: 3, phase: 0, title: "MongoDB document modeling", engine: "MongoDB",
  summary: "In MongoDB, schema design decides performance. The core question is always: embed or reference? Answer it from how the data is read, not how it looks.",
  goals: [
    "Decide embed vs. reference using read patterns and growth",
    "Query arrays correctly ($elemMatch vs. dot notation)",
    "Use update operators ($set, $inc, $push with $each/$sort/$slice)",
    "Know the 16 MB document limit and why unbounded arrays are an anti-pattern"
  ],
  tasks: ["Complete MongoDB University: Data Modeling path", "Read the 'Data modeling' section of the Mongo manual", "Load the Mongo practice data", "At work: list the 5 most frequent reads of one Mongo collection your team uses"],
  res: [RES.mu, RES.mmodel],
  example: {
    title: "Certificates that expire in the next 30 days",
    lang: "js",
    code: `const now  = new Date();
const in30 = new Date(Date.now() + 30 * 864e5);

db.vessels.find(
  { certificates: { $elemMatch: { expires: { $gte: now, $lte: in30 } } } },
  { name: 1, imo: 1, "certificates.$": 1 }   // return only the matching certificate
);`,
    why: [
      "<code>$elemMatch</code> requires <b>one</b> array element to satisfy both conditions.",
      "The tempting version <code>{ \"certificates.expires\": { $gte: now, $lte: in30 } }</code> can match a vessel where one certificate expired last year and another expires in 5 years, because each condition can be met by a different element. This bug is common in production code."
    ]
  },
  ex: [
    { id: "3a", level: "easy", engine: "MongoDB", title: "Panama or Liberia bulk carriers built since 2010",
      prompt: "Return name, imo, and flag (no _id) for Bulk Carriers flagged PA or LR and built in 2010 or later, newest first.",
      hint: "$in for the flag list, a range on builtYear, and a projection.",
      solution: `db.vessels.find(
  { type: "Bulk Carrier", flag: { $in: ["PA", "LR"] }, builtYear: { $gte: 2010 } },
  { _id: 0, name: 1, imo: 1, flag: 1 }
).sort({ builtYear: -1 });`,
      why: ["Multiple fields in one filter object are an implicit AND."] },
    { id: "3b", level: "medium", engine: "MongoDB", title: "Record an inspection and keep only the last 5",
      prompt: "In a single update on vessel 42: add an inspection { at, by, deficiencies }, keep only the 5 most recent inspections, increment inspectionCount, and set lastInspectedAt.",
      hint: "$push supports $each, $sort, and $slice modifiers together.",
      solution: `db.vessels.updateOne(
  { _id: 42 },
  {
    $push: {
      inspections: {
        $each:  [{ at: new Date(), by: "PSC Singapore", deficiencies: 2 }],
        $sort:  { at: -1 },
        $slice: 5
      }
    },
    $inc: { inspectionCount: 1 },
    $set: { lastInspectedAt: new Date() }
  }
);`,
      why: ["One update on one document is atomic, so you don't need a transaction.", "Bounded arrays keep documents small. Full inspection history belongs in its own collection; the vessel keeps only a 'recent' summary. This is the <b>subset pattern</b>."] },
    { id: "3c", level: "hard", engine: "MongoDB", title: "Design crew assignments",
      prompt: "Model crew contracts on vessels in MongoDB. It must be fast for both: (1) who is onboard vessel X right now, and (2) the full career history of crew member Y. Write the schema, indexes, and both queries. Justify embed vs. reference.",
      hint: "Crew ↔ vessel is many-to-many over time and grows forever. What happens if you embed it on either side?",
      solution: `// Separate collection + "extended reference" (copy the few fields you display)
{
  _id: ObjectId(),
  crewId: 1201,
  vesselId: 42,
  crew:   { name: "Ravi Kumar", rank: "Chief Engineer" },
  vessel: { name: "MV Vessel 42", type: "Tanker" },
  signOn:  ISODate("2026-06-01"),
  signOff: null                       // null = onboard
}

db.assignments.createIndex({ vesselId: 1, signOff: 1 });
db.assignments.createIndex({ crewId: 1, signOn: -1 });

// (1) Who is onboard vessel 42 now?
db.assignments.find({ vesselId: 42, signOff: null });

// (2) Career history of crew 1201, newest first
db.assignments.find({ crewId: 1201 }).sort({ signOn: -1 });`,
      why: ["Embedding in the vessel grows without limit, and query (2) would need to scan every vessel.", "Embedding in the crew doc makes query (1) a multikey search across all crew, and the history still grows.", "Copying name/rank avoids a $lookup on every read. The cost: if a name changes, you update it in two places. That's fine for data that rarely changes.", "Note: <code>{ signOff: null }</code> also matches documents where the field is missing. Be consistent about writing <code>null</code>."] }
  ]
},
/* ===== WEEK 4 ===== */
{
  n: 4, phase: 1, title: "SQL indexing in depth", engine: "SQL",
  summary: "An index is a sorted copy of some columns with pointers back to the rows. Once you picture that sorted list, you can predict which queries it helps.",
  goals: [
    "Picture a B-tree and explain why column order in a composite index matters",
    "Know the rule: equality columns first, then range or sort",
    "Write 'sargable' predicates that can use an index",
    "Use partial, expression, and covering (INCLUDE) indexes"
  ],
  tasks: ["Read Use The Index, Luke chapters 1–3", "Run every example this week with EXPLAIN ANALYZE before and after", "Drop and recreate one index to see the plan change", "At work: list the indexes on your 3 biggest tables and what each is for"],
  res: [RES.luke, RES.pgexplain],
  example: {
    title: "One composite index removes both the scan and the sort",
    lang: "sql",
    code: `EXPLAIN ANALYZE
SELECT * FROM maintenance_jobs
WHERE vessel_id = 42 AND status = 'OPEN'
ORDER BY due_date;
-- Before: Seq Scan on maintenance_jobs → Filter → Sort   (reads all 200k rows)

CREATE INDEX idx_jobs_vessel_status_due
  ON maintenance_jobs (vessel_id, status, due_date);

EXPLAIN ANALYZE
SELECT * FROM maintenance_jobs
WHERE vessel_id = 42 AND status = 'OPEN'
ORDER BY due_date;
-- After: Index Scan using idx_jobs_vessel_status_due   (no Sort node)`,
    why: [
      "Inside the index, rows for (42, 'OPEN') sit next to each other and are already ordered by due_date. Postgres jumps to that section and reads it in order, so it doesn't need to sort.",
      "The index also serves <code>WHERE vessel_id = 42</code> alone (leftmost prefix), but <b>not</b> <code>WHERE status = 'OPEN'</code> alone."
    ]
  },
  ex: [
    { id: "4a", level: "easy", engine: "PostgreSQL", title: "Why isn't my index used?",
      prompt: "There is an index on vessels(name), yet <code>SELECT * FROM vessels WHERE lower(name) = 'mv vessel 7'</code> does a Seq Scan. Why, and how do you fix it?",
      hint: "The index stores <code>name</code>, not <code>lower(name)</code>.",
      solution: `-- Index the expression you actually filter on
CREATE INDEX idx_vessels_lower_name ON vessels (lower(name));

-- MySQL 8.0.13+: functional index (note the double parentheses)
CREATE INDEX idx_vessels_lower_name ON vessels ((lower(name)));`,
      why: ["Applying any function to an indexed column hides it from a normal index. Either index the expression, or store the value in a normalized form.", "Postgres alternative: the <code>citext</code> type, or a case-insensitive collation."] },
    { id: "4b", level: "medium", engine: "PostgreSQL", title: "Index for an overdue-jobs dashboard",
      prompt: "The dashboard runs: <code>SELECT id, vessel_id, component, due_date FROM maintenance_jobs WHERE status = 'OPEN' AND due_date &lt; CURRENT_DATE ORDER BY due_date LIMIT 20</code>. About 25% of jobs are OPEN. Design the best index.",
      hint: "You only ever query OPEN rows. Can the index contain only those?",
      solution: `CREATE INDEX idx_jobs_open_due
  ON maintenance_jobs (due_date)
  INCLUDE (vessel_id, component)
  WHERE status = 'OPEN';`,
      why: ["<b>Partial</b> (<code>WHERE status = 'OPEN'</code>): ~4x smaller, and it stays small as DONE jobs pile up.", "<b>Ordered by due_date</b>: Postgres reads the first 20 entries and stops; no sort.", "<b>INCLUDE</b>: all selected columns are in the index, so it can be an Index Only Scan (if the table is vacuumed).", "MySQL has no partial indexes. Use <code>(status, due_date)</code> there."] },
    { id: "4c", level: "hard", engine: "PostgreSQL", title: "Make these predicates sargable",
      prompt: "An index exists on voyages(departed_at) and another on voyages(from_port). Rewrite or fix each so an index can be used: (1) <code>WHERE date(departed_at) = '2025-03-01'</code> (2) <code>WHERE EXTRACT(YEAR FROM departed_at) = 2025</code> (3) <code>WHERE from_port LIKE '%pore'</code>. Then: for <code>WHERE vessel_id = 42 AND departed_at &gt;= now() - interval '90 days'</code>, is (vessel_id, departed_at) or (departed_at, vessel_id) better?",
      hint: "Turn functions on the column into a range on the raw column. A leading wildcard can't use a B-tree at all.",
      solution: `-- (1) one day as a half-open range
WHERE departed_at >= '2025-03-01' AND departed_at < '2025-03-02'

-- (2) one year as a half-open range
WHERE departed_at >= '2025-01-01' AND departed_at < '2026-01-01'

-- (3) leading wildcard → trigram index
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_voyages_from_trgm ON voyages USING gin (from_port gin_trgm_ops);

-- (4) equality first, range second
CREATE INDEX idx_voyages_vessel_dep ON voyages (vessel_id, departed_at);`,
      why: ["(4) With (vessel_id, departed_at), Postgres jumps to vessel 42 and reads just its last 90 days.", "With (departed_at, vessel_id), it must walk the last 90 days of <b>all 500 vessels</b> and filter. That's about 500x more index entries.", "Rule of thumb: <b>equality → sort → range</b>. MongoDB uses the same rule (week 6)."] }
  ]
},
/* ===== WEEK 5 ===== */
{
  n: 5, phase: 1, title: "Reading query plans and tuning", engine: "SQL",
  summary: "EXPLAIN tells you what the database actually does. Learning to read it turns slow-query fixing from guessing into a routine.",
  goals: [
    "Read EXPLAIN ANALYZE from the innermost node outwards",
    "Compare estimated vs. actual rows and know what a big mismatch means",
    "Find the slowest queries with pg_stat_statements / the MySQL slow log",
    "Fix N+1 queries and slow OFFSET pagination"
  ],
  tasks: ["Read the PostgreSQL 'Using EXPLAIN' chapter", "Enable pg_stat_statements locally", "Paste 3 plans into explain.depesz.com and read them", "At work: find the 5 slowest queries on staging and write down why each is slow"],
  res: [RES.pgexplain, ["explain.depesz.com", "https://explain.depesz.com/"], RES.luke],
  example: {
    title: "Reading a plan (illustrative output)",
    lang: "sql",
    code: `EXPLAIN (ANALYZE, BUFFERS)
SELECT v.name, COUNT(*)
FROM voyages vo
JOIN vessels v ON v.id = vo.vessel_id
WHERE vo.departed_at >= '2025-01-01'
GROUP BY v.name;

HashAggregate  (rows=500) (actual rows=500 loops=1)
  ->  Hash Join  (rows=250000) (actual rows=248731 loops=1)
        Hash Cond: (vo.vessel_id = v.id)
        ->  Seq Scan on voyages vo  (rows=250000) (actual rows=248731 loops=1)
              Filter: (departed_at >= '2025-01-01')
              Rows Removed by Filter: 751269
        ->  Hash  (rows=500)
              ->  Seq Scan on vessels v  (rows=500) (actual rows=500 loops=1)`,
    why: [
      "Read from the most-indented node up. Here: scan voyages, scan vessels, build a hash of vessels, join, then aggregate.",
      "Estimated rows (250000) ≈ actual (248731): statistics are healthy. A 10x+ mismatch usually means stale stats (run ANALYZE) or correlated columns.",
      "'Rows Removed by Filter: 751269' looks bad, but the query needs 25% of the table. A sequential scan is the right choice there. Indexes help when you need a small fraction of the rows."
    ]
  },
  ex: [
    { id: "5a", level: "easy", engine: "PostgreSQL", title: "Find your top 5 most expensive queries",
      prompt: "Write the query that lists the 5 statements with the highest total execution time, with call count and mean time.",
      hint: "pg_stat_statements has total_exec_time and mean_exec_time (PostgreSQL 13+).",
      solution: `-- postgresql.conf: shared_preload_libraries = 'pg_stat_statements'  (then restart)
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

SELECT query,
       calls,
       round(total_exec_time)       AS total_ms,
       round(mean_exec_time::numeric, 1) AS mean_ms,
       rows
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 5;`,
      why: ["Sort by <b>total</b> time, not mean: a 5 ms query called 2 million times costs more than a 3 s query run twice.", "MySQL: <code>performance_schema.events_statements_summary_by_digest</code>, or the slow query log with <code>long_query_time = 0.5</code>."] },
    { id: "5b", level: "medium", engine: "Node.js + SQL", title: "Kill the N+1",
      prompt: "This Node handler is slow for 500 vessels. Explain why and rewrite it as one query.",
      code: `const vessels = (await pool.query('SELECT id, name FROM vessels')).rows;
for (const v of vessels) {
  const r = await pool.query(
    'SELECT COUNT(*) FROM maintenance_jobs WHERE vessel_id = $1 AND status = $2',
    [v.id, 'OPEN']);
  v.openJobs = Number(r.rows[0].count);
}`,
      hint: "1 query + 500 queries = 501 network round trips. Let the database join instead.",
      solution: `SELECT v.id, v.name, COUNT(j.id) AS open_jobs
FROM vessels v
LEFT JOIN maintenance_jobs j
       ON j.vessel_id = v.id AND j.status = 'OPEN'
GROUP BY v.id, v.name
ORDER BY v.name;`,
      why: ["Each round trip costs ~0.5–2 ms even when the query itself is instant. 501 trips ≈ 0.5–1 s.", "ORMs hide this: a Sequelize/TypeORM/Prisma loop that touches a relation per row is the same problem. Turn on SQL logging in dev and count the queries per request."] },
    { id: "5c", level: "hard", engine: "PostgreSQL", title: "Replace OFFSET pagination with keyset pagination",
      prompt: "The voyage history screen uses <code>ORDER BY departed_at DESC, id DESC OFFSET 100000 LIMIT 20</code> and gets slower on every page. Rewrite it with keyset (seek) pagination and give the supporting index.",
      hint: "Instead of 'skip N rows', say 'give me rows that come after the last one I showed'. The client sends back the last row's (departed_at, id).",
      solution: `CREATE INDEX idx_voyages_dep_id ON voyages (departed_at DESC, id DESC);

-- First page
SELECT id, vessel_id, departed_at
FROM voyages
ORDER BY departed_at DESC, id DESC
LIMIT 20;

-- Next page: pass the last row of the previous page
SELECT id, vessel_id, departed_at
FROM voyages
WHERE (departed_at, id) < ('2025-03-14 08:00:00+00', 734221)
ORDER BY departed_at DESC, id DESC
LIMIT 20;

-- MySQL-friendly equivalent of the row comparison:
-- WHERE departed_at < :d OR (departed_at = :d AND id < :id)`,
      why: ["OFFSET 100000 still reads and throws away 100,000 rows. Keyset reads exactly 20 index entries, however deep you go.", "<code>id</code> is the tie-breaker. Without it, two voyages with the same timestamp can be skipped or repeated between pages.", "Trade-off: you can't jump straight to page 5000. Infinite scroll and 'Load more' (which mobile apps use) fit keyset perfectly."] }
  ]
},
/* ===== WEEK 6 ===== */
{
  n: 6, phase: 1, title: "MongoDB indexes and explain()", engine: "MongoDB",
  summary: "The same B-tree logic applies in MongoDB, with a well-known rule for compound indexes: Equality, Sort, Range (ESR).",
  goals: [
    "Apply the ESR rule to compound indexes",
    "Read explain('executionStats'): keys examined, docs examined, returned",
    "Understand multikey indexes and the 'parallel arrays' limit",
    "Write covered queries (totalDocsExamined: 0)"
  ],
  tasks: ["Read the Mongo manual: Indexes and the ESR guideline", "Run every query this week with explain('executionStats')", "Use hint() to compare two indexes on the same query", "At work: run $indexStats on one collection and find unused indexes"],
  res: [RES.mindex, RES.mu],
  example: {
    title: "ESR in action",
    lang: "js",
    code: `// Open jobs on vessel 42 costing over $5,000, soonest due first
// E = vesselId, status   S = dueDate   R = costUsd
db.jobs.createIndex({ vesselId: 1, status: 1, dueDate: 1, costUsd: 1 });

const s = db.jobs.find({ vesselId: 42, status: "OPEN", costUsd: { $gt: 5000 } })
                 .sort({ dueDate: 1 })
                 .explain("executionStats").executionStats;

printjson({
  returned:     s.nReturned,
  keysExamined: s.totalKeysExamined,
  docsExamined: s.totalDocsExamined,
  ms:           s.executionTimeMillis
});`,
    why: [
      "Healthy plan: winningPlan has IXSCAN → FETCH and <b>no SORT stage</b>, and docsExamined is close to returned.",
      "If you put costUsd before dueDate, the range breaks the sort order and Mongo adds an in-memory SORT."
    ]
  },
  ex: [
    { id: "6a", level: "easy", engine: "MongoDB", title: "Unique IMO lookup",
      prompt: "Make <code>db.vessels.find({ imo: \"9000042\" })</code> use an index, and make it impossible to insert two vessels with the same IMO. Verify the plan.",
      hint: "createIndex takes an options object.",
      solution: `db.vessels.createIndex({ imo: 1 }, { unique: true });

db.vessels.find({ imo: "9000042" })
  .explain("executionStats")
  .queryPlanner.winningPlan;      // expect IXSCAN on imo_1`,
      why: ["A unique index is both a performance tool and a data-integrity constraint, and it's the only uniqueness guarantee MongoDB has."] },
    { id: "6b", level: "medium", engine: "MongoDB", title: "Make a query covered",
      prompt: "Make this query return results from the index alone, so totalDocsExamined is 0: <code>db.jobs.find({ vesselId: 42, status: \"OPEN\" }, { dueDate: 1 }).sort({ dueDate: 1 })</code>",
      hint: "Every field in the filter, sort, and projection must be in the index, and _id is returned by default.",
      solution: `db.jobs.createIndex({ vesselId: 1, status: 1, dueDate: 1 });

db.jobs.find(
  { vesselId: 42, status: "OPEN" },
  { _id: 0, dueDate: 1 }               // exclude _id
).sort({ dueDate: 1 })
 .explain("executionStats");
// expect: PROJECTION_COVERED, totalDocsExamined: 0`,
      why: ["Forgetting <code>_id: 0</code> is the classic reason a query isn't covered.", "Multikey (array) fields can't cover a query."] },
    { id: "6c", level: "medium", engine: "MongoDB", title: "Index an array field",
      prompt: "Index certificates.expires so the week-3 expiry query is fast. Then try creating <code>{ \"certificates.expires\": 1, \"inspections.at\": 1 }</code>. What happens and why?",
      hint: "A multikey index has one entry per array element.",
      solution: `db.vessels.createIndex({ "certificates.expires": 1 });   // multikey index

db.vessels.createIndex({ "certificates.expires": 1, "inspections.at": 1 });
// Fails on documents where both are arrays: "cannot index parallel arrays"`,
      why: ["A compound index may include at most one array field per document. Two arrays would need the cross product of their elements as index keys.", "If you need both, model one of them as a separate collection."] },
    { id: "6d", level: "hard", engine: "MongoDB", title: "Pick the right compound index",
      prompt: "Query: <code>db.vessels.find({ flag: \"PA\", builtYear: { $gte: 2010 } }).sort({ name: 1 })</code>. Candidates: A {flag, builtYear, name}, B {flag, name, builtYear}, C {builtYear, flag, name}. Which is best, and when could another one win? Prove it with explain().",
      hint: "Classify each field as E, S, or R.",
      solution: `// flag = Equality, name = Sort, builtYear = Range → ESR says B
db.vessels.createIndex({ flag: 1, name: 1, builtYear: 1 });

// Compare plans by forcing each index
for (const idx of [
  { flag: 1, builtYear: 1, name: 1 },
  { flag: 1, name: 1, builtYear: 1 },
  { builtYear: 1, flag: 1, name: 1 }
]) {
  db.vessels.createIndex(idx);
  const e = db.vessels.find({ flag: "PA", builtYear: { $gte: 2010 } })
              .sort({ name: 1 }).hint(idx).explain("executionStats");
  printjson({ idx, keys: e.executionStats.totalKeysExamined,
              docs: e.executionStats.totalDocsExamined,
              ms:   e.executionStats.executionTimeMillis });
}`,
      why: ["<b>A</b>: the range on builtYear comes before name, so results aren't in name order and Mongo adds an in-memory SORT.", "<b>C</b>: starts with a range, so it walks every flag for 2010+ and still has to sort.", "<b>B</b>: returns PA vessels already in name order and filters builtYear from the index keys. No sort.", "When A can win: if the range is extremely selective (say 2 matching docs out of 100k PA vessels), sorting 2 docs in memory is cheaper than scanning the whole PA section of B. ESR is the default; explain() is the judge."] }
  ]
},
/* ===== WEEK 7 ===== */
{
  n: 7, phase: 1, title: "MongoDB aggregation pipeline", engine: "MongoDB",
  summary: "The aggregation pipeline is MongoDB's reporting engine. Stage order is performance: filter early, shrink early, join late.",
  goals: [
    "Write pipelines with $match, $group, $project, $sort, $unwind",
    "Join with $lookup and know when it's a smell",
    "Use $facet and $bucket for dashboard-style results",
    "Keep $match first so the pipeline can use indexes"
  ],
  tasks: ["Read the Mongo manual: Aggregation pipeline + optimization", "Rebuild one week-2 SQL report as a pipeline", "Use explain() on a pipeline and find the IXSCAN", "At work: find one report that loads documents into Node and aggregates in JS; move it into a pipeline"],
  res: [RES.magg, RES.mu],
  example: {
    title: "Distance sailed per vessel per month in 2025",
    lang: "js",
    code: `db.voyages.aggregate([
  { $match: { departedAt: { $gte: ISODate("2025-01-01"), $lt: ISODate("2026-01-01") } } },
  { $group: {
      _id: {
        vesselId: "$vesselId",
        month: { $dateTrunc: { date: "$departedAt", unit: "month" } }   // MongoDB 5.0+
      },
      voyages:    { $sum: 1 },
      distanceNm: { $sum: "$distanceNm" }
  } },
  { $sort: { "_id.vesselId": 1, "_id.month": 1 } }
]);`,
    why: [
      "<code>$match</code> first: it can use an index on departedAt and cuts 1M docs to ~250k before grouping.",
      "This is the same shape as SQL's <code>GROUP BY vessel_id, date_trunc('month', departed_at)</code>. Mapping between the two will make you fluent in both."
    ]
  },
  ex: [
    { id: "7a", level: "easy", engine: "MongoDB", title: "Jobs by status per vessel",
      prompt: "Count jobs per (vesselId, status), sorted by vesselId then status.",
      hint: "Group on a compound _id.",
      solution: `db.jobs.aggregate([
  { $group: { _id: { vesselId: "$vesselId", status: "$status" }, count: { $sum: 1 } } },
  { $sort: { "_id.vesselId": 1, "_id.status": 1 } }
]);`,
      why: ["Bonus: pivot it into one doc per vessel with <code>{ $group: { _id: \"$_id.vesselId\", counts: { $push: { k: \"$_id.status\", v: \"$count\" } } } }</code> then <code>{ $replaceWith: { $mergeObjects: [ { vesselId: \"$_id\" }, { $arrayToObject: \"$counts\" } ] } }</code>."] },
    { id: "7b", level: "medium", engine: "MongoDB", title: "Top 3 vessels by distance within each type",
      prompt: "For voyages departing in 2025, find the top 3 vessels by total distance within each vessel type. The type lives on the vessels collection.",
      hint: "Group voyages by vesselId first (1M → 500), then $lookup the vessel. Joining before grouping would do 1M lookups.",
      solution: `db.voyages.aggregate([
  { $match: { departedAt: { $gte: ISODate("2025-01-01"), $lt: ISODate("2026-01-01") } } },
  { $group: { _id: "$vesselId", distanceNm: { $sum: "$distanceNm" } } },
  { $lookup: { from: "vessels", localField: "_id", foreignField: "_id", as: "vessel" } },
  { $unwind: "$vessel" },
  { $group: {
      _id: "$vessel.type",
      top3: { $topN: {                      // MongoDB 5.2+
        n: 3,
        sortBy: { distanceNm: -1 },
        output: { name: "$vessel.name", distanceNm: "$distanceNm" }
      } }
  } },
  { $sort: { _id: 1 } }
]);`,
      why: ["Order of stages is the whole lesson: <b>filter → shrink → join</b>.", "Before 5.2: <code>$sort</code> by distanceNm desc, <code>$group</code> with <code>$push</code>, then <code>$project: { top3: { $slice: [\"$all\", 3] } }</code>.", "If you run this $lookup on every request, consider storing <code>vesselType</code> on each voyage (extended reference) and dropping the join."] },
    { id: "7c", level: "hard", engine: "MongoDB", title: "One-query vessel dashboard with $facet",
      prompt: "For vessel 42, return in a single aggregation: (1) job counts by status, (2) jobs grouped into cost bands 0–1k, 1k–5k, 5k–10k, 10k+ with count and total, (3) the 10 most overdue unfinished jobs with days overdue.",
      hint: "$match the vessel first (index), then $facet with three sub-pipelines. $bucket handles the bands; $dateDiff gives days.",
      solution: `const today = new Date();
db.jobs.aggregate([
  { $match: { vesselId: 42 } },                  // uses an index; stages inside $facet cannot
  { $facet: {
      byStatus: [
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ],
      costBands: [
        { $bucket: {
            groupBy: "$costUsd",
            boundaries: [0, 1000, 5000, 10000, 1e9],
            default: "unknown",
            output: { count: { $sum: 1 }, total: { $sum: "$costUsd" } }
        } }
      ],
      overdue: [
        { $match: { status: { $ne: "DONE" }, dueDate: { $lt: today } } },
        { $sort: { dueDate: 1 } },
        { $limit: 10 },
        { $project: {
            _id: 0, component: 1, dueDate: 1,
            daysOverdue: { $dateDiff: { startDate: "$dueDate", endDate: today, unit: "day" } }
        } }
      ]
  } }
]);`,
      why: ["One round trip instead of three is a real win for mobile dashboards on slow ship connections.", "Two limits to remember: sub-pipelines in $facet can't use indexes (so <code>$match</code> before $facet), and the whole $facet output is one document, so it must stay under 16 MB."] }
  ]
},
/* ===== WEEK 8 ===== */
{
  n: 8, phase: 2, title: "Transactions, isolation, and concurrency", engine: "SQL",
  summary: "Bugs that only appear when two users click at the same time are the hardest to reproduce. This week you learn to prevent them by design.",
  goals: [
    "Explain ACID in your own words",
    "Know dirty read, non-repeatable read, phantom, and lost update",
    "Know the default isolation in Postgres (Read Committed) and MySQL InnoDB (Repeatable Read)",
    "Use atomic updates, SELECT … FOR UPDATE, and SKIP LOCKED"
  ],
  tasks: ["Read PostgreSQL docs: Transaction Isolation", "Open two psql sessions and reproduce a lost update by hand", "Reproduce a deadlock on purpose and read the error", "At work: find one read-then-write in Node code that could race"],
  res: [RES.pgmvcc, RES.mysql, RES.ddia],
  example: {
    title: "Move spare parts between vessels, all or nothing",
    lang: "sql",
    code: `BEGIN;

UPDATE spare_stock
SET qty = qty - 4
WHERE vessel_id = 10 AND part_code = 'FLT-220';      -- CHECK (qty >= 0) fails if not enough

INSERT INTO spare_stock (vessel_id, part_code, qty)
VALUES (27, 'FLT-220', 4)
ON CONFLICT (vessel_id, part_code)
DO UPDATE SET qty = spare_stock.qty + EXCLUDED.qty;   -- creates the row if vessel 27 has none

COMMIT;`,
    why: [
      "If anything fails between BEGIN and COMMIT, nothing is applied. Stock is never lost in transit.",
      "The CHECK constraint is your safety net. Business rules enforced by the database can't be bypassed by a buggy service.",
      "MySQL: <code>INSERT ... ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty)</code>."
    ]
  },
  ex: [
    { id: "8a", level: "easy", engine: "SQL", title: "Name the anomaly",
      prompt: "Match each to its name: (1) you read a row another transaction changed but never committed; (2) you read the same row twice in one transaction and get different values; (3) you run the same WHERE twice and get new rows the second time; (4) two transactions read qty = 10, both write qty - 1, final value is 9.",
      hint: "Four classic names: dirty read, non-repeatable read, phantom read, lost update.",
      solution: `-- (1) Dirty read          → prevented at Read Committed and above
-- (2) Non-repeatable read → prevented at Repeatable Read and above
-- (3) Phantom read        → prevented at Serializable
--                           (Postgres's Repeatable Read also prevents it)
-- (4) Lost update         → prevented by atomic UPDATE, FOR UPDATE locks,
--                           or a version column (optimistic locking)

-- Check your current level:
SHOW transaction_isolation;            -- PostgreSQL
SELECT @@transaction_isolation;        -- MySQL`,
      why: ["Postgres never allows dirty reads, even if you ask for Read Uncommitted.", "Lost updates are the one you will meet most often in real Node code."] },
    { id: "8b", level: "medium", engine: "Node.js + SQL", title: "Fix the lost update",
      prompt: "Two crew members use spare filters at the same moment. This code sometimes loses a decrement. Give three fixes.",
      code: `const { rows } = await pool.query(
  'SELECT qty FROM spare_stock WHERE vessel_id = $1 AND part_code = $2', [10, 'FLT-220']);
await pool.query(
  'UPDATE spare_stock SET qty = $1 WHERE vessel_id = $2 AND part_code = $3',
  [rows[0].qty - 1, 10, 'FLT-220']);`,
      hint: "The bug is computing the new value in Node. Let the database do it, or lock, or detect the conflict.",
      solution: `-- Fix 1 (best): atomic update, the database does the math
UPDATE spare_stock
SET qty = qty - 1
WHERE vessel_id = 10 AND part_code = 'FLT-220' AND qty >= 1
RETURNING qty;                    -- 0 rows returned = out of stock

-- Fix 2: pessimistic lock (when you need app logic between read and write)
BEGIN;
SELECT qty FROM spare_stock
WHERE vessel_id = 10 AND part_code = 'FLT-220'
FOR UPDATE;                       -- second transaction waits here
UPDATE spare_stock SET qty = qty - 1 WHERE vessel_id = 10 AND part_code = 'FLT-220';
COMMIT;

-- Fix 3: optimistic lock with a version column
UPDATE spare_stock
SET qty = 9, version = version + 1
WHERE vessel_id = 10 AND part_code = 'FLT-220' AND version = 7;
-- 0 rows updated → someone else changed it; reload and retry`,
      why: ["MongoDB equivalent of fix 1: <code>updateOne({ vesselId: 10, partCode: \"FLT-220\", qty: { $gte: 1 } }, { $inc: { qty: -1 } })</code>.", "Fix 3 suits mobile apps that sync offline edits: the version tells you the server copy changed while the device was offline."] },
    { id: "8c", level: "hard", engine: "PostgreSQL", title: "Concurrent workers without double-processing",
      prompt: "Five Node workers pick OPEN maintenance jobs to process (send notifications, create work orders). No job may be taken twice, and workers must not wait on each other. Write the claim query.",
      hint: "FOR UPDATE makes workers queue behind each other. Add SKIP LOCKED.",
      solution: `UPDATE maintenance_jobs
SET status = 'IN_PROGRESS'
WHERE id = (
  SELECT id
  FROM maintenance_jobs
  WHERE status = 'OPEN'
  ORDER BY due_date
  LIMIT 1
  FOR UPDATE SKIP LOCKED
)
RETURNING id, vessel_id, component;

-- Supporting index (from week 4):
-- CREATE INDEX ON maintenance_jobs (due_date) WHERE status = 'OPEN';`,
      why: ["Each worker locks one row, and other workers skip locked rows instead of waiting. This is how many production job queues (e.g. pg-boss, graphile-worker) work.", "MySQL 8 supports <code>FOR UPDATE SKIP LOCKED</code> too, but can't UPDATE a table using a subquery on the same table. Do the SELECT … FOR UPDATE SKIP LOCKED and the UPDATE as two statements in one transaction."] },
    { id: "8d", level: "hard", engine: "PostgreSQL", title: "Diagnose and prevent a deadlock",
      prompt: "Transaction A moves parts 10 → 27 while transaction B moves parts 27 → 10, at the same time. One fails with 'deadlock detected'. Explain why and fix it.",
      hint: "A locks row 10 then wants 27; B locks 27 then wants 10. What if everyone locked in the same order?",
      solution: `BEGIN;
-- Lock both rows up front, always in the same order (lowest vessel_id first)
SELECT vessel_id, qty
FROM spare_stock
WHERE part_code = 'FLT-220' AND vessel_id IN (10, 27)
ORDER BY vessel_id
FOR UPDATE;

UPDATE spare_stock SET qty = qty - 4 WHERE vessel_id = 10 AND part_code = 'FLT-220';
UPDATE spare_stock SET qty = qty + 4 WHERE vessel_id = 27 AND part_code = 'FLT-220';
COMMIT;`,
      why: ["Deadlocks need a cycle. A consistent lock order makes a cycle impossible.", "Still wrap the transaction in a retry: Postgres SQLSTATE <code>40P01</code>, MySQL error <code>1213</code>. The database kills one side on purpose so the other can finish; retrying is the expected response."] }
  ]
},
/* ===== WEEK 9 ===== */
{
  n: 9, phase: 2, title: "MVCC internals and MongoDB consistency", engine: "SQL + MongoDB",
  summary: "Understand what the database does under the hood when you UPDATE, and what 'saved' really means in a replicated MongoDB cluster.",
  goals: [
    "Explain MVCC: why readers don't block writers, and why tables bloat",
    "Know what VACUUM/autovacuum does and why long transactions hurt",
    "Use MongoDB writeConcern and readConcern deliberately",
    "Write a multi-document MongoDB transaction in Node"
  ],
  tasks: ["Read PostgreSQL docs: MVCC intro + Routine Vacuuming", "Read Mongo manual: Transactions + Read/Write concern", "Run a Mongo transaction against a single-node replica set", "At work: check dead tuples and autovacuum on your busiest Postgres table"],
  res: [RES.pgmvcc, RES.mtx, RES.ddia],
  example: {
    title: "See MVCC leftovers: dead rows per table",
    lang: "sql",
    code: `SELECT relname,
       n_live_tup,
       n_dead_tup,
       round(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 1) AS dead_pct,
       last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;

-- Try it: UPDATE maintenance_jobs SET cost_usd = cost_usd + 0;
-- then run the query again and watch n_dead_tup jump by 200k.`,
    why: [
      "In Postgres an UPDATE writes a <b>new row version</b> and marks the old one dead. Old versions stay so running transactions can still see their snapshot. That's why readers never block writers.",
      "VACUUM reclaims dead rows. A transaction left open for hours (e.g. a forgotten BEGIN in a script) stops cleanup across the whole database, and tables and indexes bloat."
    ]
  },
  ex: [
    { id: "9a", level: "easy", engine: "MongoDB", title: "What does 'saved' mean?",
      prompt: "Your API writes a crew sign-off. Explain <code>w: 1</code> vs <code>w: \"majority\"</code>, and <code>readConcern: \"local\"</code> vs <code>\"majority\"</code>. Which do you use for crew records?",
      hint: "Think about what happens if the primary crashes right after acknowledging.",
      solution: `// w: 1          → acknowledged once the primary has it.
//                 If the primary dies before replicating, the write can be rolled back.
// w: "majority"  → acknowledged once most replica-set members have it.
//                 Survives a failover. Default since MongoDB 5.0.

// readConcern "local"    → may return data that is later rolled back
// readConcern "majority" → only data acknowledged by a majority

const client = new MongoClient(uri, {
  writeConcern: { w: "majority" },
  readConcern:  { level: "majority" }
});`,
      why: ["For crew, payroll, and compliance records: majority. For high-volume telemetry where losing a few points is acceptable, <code>w: 1</code> trades safety for speed."] },
    { id: "9b", level: "medium", engine: "Node.js + MongoDB", title: "Transfer stock in a MongoDB transaction",
      prompt: "Implement the week-8 spare-parts transfer in MongoDB with the Node driver. Abort if vessel 10 doesn't have enough stock.",
      hint: "session.withTransaction() retries transient errors for you. Throw inside the callback to abort.",
      solution: `const stock = client.db("fleet").collection("stock");
const session = client.startSession();
try {
  await session.withTransaction(async () => {
    const out = await stock.updateOne(
      { vesselId: 10, partCode: "FLT-220", qty: { $gte: 4 } },
      { $inc: { qty: -4 } },
      { session }
    );
    if (out.modifiedCount === 0) throw new Error("Not enough FLT-220 on vessel 10");

    await stock.updateOne(
      { vesselId: 27, partCode: "FLT-220" },
      { $inc: { qty: 4 } },
      { session, upsert: true }
    );
  });
} finally {
  await session.endSession();
}`,
      why: ["Transactions require a replica set (a single-node one is fine for development, see the dataset tab).", "Every operation must pass <code>{ session }</code>. Forgetting it on one call silently runs that call outside the transaction.", "Prefer schema designs where one document update is enough. Use transactions when you truly need multiple documents."] },
    { id: "9c", level: "hard", engine: "PostgreSQL + MongoDB", title: "Block overlapping crew contracts",
      prompt: "A crew member must never have two assignments whose date ranges overlap, even when two admins save at the same instant. Enforce this in Postgres at the database level, then in MongoDB.",
      hint: "Postgres has exclusion constraints over ranges. MongoDB has nothing equivalent, so you need a transaction that forces a write conflict.",
      solution: `-- PostgreSQL: the database guarantees it
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE assignments
  ADD CONSTRAINT no_overlapping_contracts
  EXCLUDE USING gist (
    crew_id WITH =,
    daterange(sign_on, sign_off, '[)') WITH &&      -- NULL sign_off = open-ended
  );

// MongoDB: transaction + write conflict on the crew document
await session.withTransaction(async () => {
  // Touching the crew doc makes concurrent transactions for the same crew conflict
  await crew.updateOne({ _id: crewId }, { $inc: { assignmentVersion: 1 } }, { session });

  const end = newSignOff ?? new Date("9999-12-31");
  const clash = await assignments.findOne({
    crewId,
    signOn: { $lt: end },
    $or: [{ signOff: null }, { signOff: { $gt: newSignOn } }]
  }, { session });
  if (clash) throw new Error("Overlaps assignment " + clash._id);

  await assignments.insertOne(
    { crewId, vesselId, signOn: newSignOn, signOff: newSignOff ?? null }, { session });
});`,
      why: ["Two ranges overlap when <code>startA &lt; endB AND endA &gt; startB</code>. Memorise it.", "A check in application code alone (\"SELECT, then INSERT if clear\") has a race: both admins see no clash, both insert.", "In Mongo, both transactions write the same crew doc, so one gets a WriteConflict, withTransaction retries it, and the retry sees the first insert.", "MySQL has no exclusion constraints: lock the crew row with <code>SELECT ... FOR UPDATE</code>, then check and insert in the same transaction."] }
  ]
},
/* ===== WEEK 10 ===== */
{
  n: 10, phase: 3, title: "Schema patterns: SQL vs. MongoDB", engine: "SQL + MongoDB",
  summary: "Learn the main design patterns and when each database fits. By the end you should be able to defend a choice in a design review.",
  goals: [
    "Design the same feature relationally and as documents",
    "Use MongoDB schema validation ($jsonSchema)",
    "Know the bucket, subset, extended-reference, and attribute patterns",
    "Know when Postgres JSONB gives you 'Mongo inside SQL'"
  ],
  tasks: ["Read Mongo manual: Schema design patterns", "Read PostgreSQL docs: JSON types + GIN indexes", "Read DDIA chapter 2 (data models)", "At work: write a one-page note on which DB each of your team's modules uses and why"],
  res: [RES.mmodel, RES.pgjson, RES.ddia],
  example: {
    title: "Purchase orders, designed both ways",
    lang: "sql",
    code: `-- Relational: header + lines
CREATE TABLE purchase_orders (
  id          SERIAL PRIMARY KEY,
  vessel_id   INT NOT NULL REFERENCES vessels(id),
  status      TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE po_lines (
  po_id       INT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  line_no     INT NOT NULL,
  part_code   TEXT NOT NULL,
  qty         INT NOT NULL CHECK (qty > 0),
  unit_price  NUMERIC(12,2) NOT NULL,
  PRIMARY KEY (po_id, line_no)
);

// MongoDB: lines embedded (always read together, bounded in size)
{
  _id: ObjectId(),
  vesselId: 42,
  status: "APPROVED",
  createdAt: ISODate("2026-11-17T09:00:00Z"),
  lines: [
    { partCode: "FLT-220", qty: 4,  unitPrice: NumberDecimal("85.50") },
    { partCode: "GSK-110", qty: 10, unitPrice: NumberDecimal("12.00") }
  ],
  totalUsd: NumberDecimal("462.00")
}`,
    why: [
      "Embedding fits: lines are always shown with their PO, a PO has tens of lines (bounded), and the whole PO is saved atomically.",
      "SQL fits better when finance needs flexible cross-cutting reports (spend by part across all vessels, joined to suppliers and budgets) and strict constraints.",
      "Money: use <code>NUMERIC</code> in SQL and <code>Decimal128</code> in Mongo, never floating point."
    ]
  },
  ex: [
    { id: "10a", level: "easy", engine: "MongoDB", title: "Add schema validation to vessels",
      prompt: "Require name, imo, type, flag, builtYear. imo must be 7 digits, type one of the five allowed values, builtYear a number between 1950 and 2030.",
      hint: "Use collMod on an existing collection. bsonType \"number\" accepts int and double.",
      solution: `db.runCommand({
  collMod: "vessels",
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["name", "imo", "type", "flag", "builtYear"],
    properties: {
      imo:       { bsonType: "string", pattern: "^[0-9]{7}$" },
      type:      { enum: ["Bulk Carrier", "Tanker", "Container", "LNG", "General Cargo"] },
      flag:      { bsonType: "string", minLength: 2, maxLength: 2 },
      builtYear: { bsonType: "number", minimum: 1950, maximum: 2030 }
    }
  } },
  validationLevel: "moderate",   // existing invalid docs are left alone; new writes are checked
  validationAction: "error"
});

db.vessels.insertOne({ name: "Bad", imo: "12", type: "Yacht", flag: "PA", builtYear: 2020 });
// → MongoServerError: Document failed validation`,
      why: ["'Schemaless' is a myth in production. Validation catches bad writes from any service, not just the one with good code."] },
    { id: "10b", level: "medium", engine: "MongoDB", title: "Store engine sensor readings",
      prompt: "500 vessels each send exhaust temperature every minute (720k readings/day). Queries: last 24 h for one vessel, hourly min/max/avg. Design the storage two ways: manual bucket pattern and a time-series collection.",
      hint: "One document per reading means 720k docs/day, each with its own _id and index entries. Group readings into documents.",
      solution: `// Option A: time-series collection (MongoDB 5.0+) does bucketing for you
db.createCollection("engine_readings", {
  timeseries: { timeField: "ts", metaField: "meta", granularity: "minutes" },
  expireAfterSeconds: 60 * 60 * 24 * 365        // keep one year
});
db.engine_readings.insertOne({
  ts: new Date(), meta: { vesselId: 42, sensor: "ME_EXH_TEMP" }, value: 342.5
});

// Option B: manual bucket, one doc per vessel/sensor/hour with pre-computed stats
db.engine_buckets.updateOne(
  { vesselId: 42, sensor: "ME_EXH_TEMP", hour: ISODate("2026-11-17T09:00:00Z"), count: { $lt: 60 } },
  {
    $push: { readings: { ts: new Date(), v: 342.5 } },
    $inc:  { count: 1, sum: 342.5 },
    $min:  { min: 342.5 },
    $max:  { max: 342.5 }
  },
  { upsert: true }
);
db.engine_buckets.createIndex({ vesselId: 1, sensor: 1, hour: -1 });`,
      why: ["Bucketing cuts document and index count by ~60x and keeps the hourly stats ready without aggregation.", "Prefer the built-in time-series collection unless you need custom per-bucket fields.", "Relevant for vessels: devices buffer readings offline and upload in bursts. Bulk-insert them with <code>insertMany(..., { ordered: false })</code>."] },
    { id: "10c", level: "hard", engine: "PostgreSQL", title: "Flexible attributes with JSONB",
      prompt: "Different vessel types have different attributes (ice class, scrubber, tank count, reefer plugs…). Store them in Postgres without a column per attribute, and make both containment queries and a numeric range query fast.",
      hint: "JSONB column + GIN index for @>. A range on a JSON value needs an expression B-tree index.",
      solution: `ALTER TABLE vessels ADD COLUMN attrs JSONB NOT NULL DEFAULT '{}';

UPDATE vessels
SET attrs = '{"iceClass": "1A", "scrubber": true, "tanks": 12}'
WHERE id = 42;

-- Containment queries (exact matches on keys/values)
CREATE INDEX idx_vessels_attrs ON vessels USING gin (attrs jsonb_path_ops);
SELECT name FROM vessels WHERE attrs @> '{"iceClass": "1A", "scrubber": true}';

-- Range on a numeric attribute
CREATE INDEX idx_vessels_tanks ON vessels (((attrs ->> 'tanks')::int));
SELECT name FROM vessels WHERE (attrs ->> 'tanks')::int >= 10;`,
      why: ["You get document-style flexibility while keeping joins, transactions, and foreign keys for the rest of the row.", "Rule of thumb: if you filter or join on an attribute all the time, promote it to a real column.", "MongoDB equivalent: the <b>attribute pattern</b> <code>attrs: [{ k: \"iceClass\", v: \"1A\" }]</code> with an index on <code>{ \"attrs.k\": 1, \"attrs.v\": 1 }</code>."] },
    { id: "10d", level: "hard", engine: "Design", title: "Pick the database for four modules",
      prompt: "For each, choose Postgres/MySQL, MongoDB, or both, and give two reasons: (1) crew payroll and wage accounts (2) vessel inspection checklists whose questions change per vessel type and year (3) engine telemetry at one reading per minute (4) the purchasing workflow (requisition → quote → PO → invoice).",
      hint: "Ask for each: how strict are the relationships and money rules, how variable is the shape, how big and append-only is the volume?",
      solution: `-- (1) Payroll → SQL
--     Money + strict constraints + audit; many joins (crew, contracts, currencies, ledgers).
-- (2) Inspection checklists → MongoDB (or Postgres JSONB)
--     Each template has a different shape; a completed checklist is read and written as one unit.
-- (3) Telemetry → MongoDB time-series, or Postgres partitioned tables / TimescaleDB
--     Append-only, high volume, time-range queries, needs automatic expiry.
-- (4) Purchasing → SQL
--     Multi-step workflow with foreign keys between stages, approval states,
--     and finance reports joining across suppliers, budgets and vessels.`,
      why: ["No single answer is 'right'. What matters is that you can name the access patterns and constraints that drive the choice. That's what makes you the go-to person in design reviews.", "Running two databases has a real cost (ops, backups, skills). Only split when the benefit is clear."] }
  ]
},
/* ===== WEEK 11 ===== */
{
  n: 11, phase: 3, title: "Scaling: pooling, partitioning, replicas, sharding", engine: "SQL + MongoDB",
  summary: "Most apps never need sharding, but every app needs correct connection pooling. Learn the scaling tools in the order you're likely to need them.",
  goals: [
    "Size connection pools correctly for Node services",
    "Partition a large time-based table in Postgres",
    "Understand replica lag and read-your-own-writes",
    "Choose a MongoDB shard key and explain the trade-offs"
  ],
  tasks: ["Read PostgreSQL docs: Table partitioning", "Read Mongo manual: Choose a shard key", "Read DDIA chapters 5–6 (replication, partitioning)", "At work: count total DB connections across all your Node instances vs. max_connections"],
  res: [RES.pgpart, RES.mshard, RES.ddia],
  example: {
    title: "Partition noon reports by month",
    lang: "sql",
    code: `CREATE TABLE noon_reports (
  vessel_id    INT NOT NULL,
  reported_at  TIMESTAMPTZ NOT NULL,
  lat          NUMERIC(8,5),
  lon          NUMERIC(8,5),
  speed_kn     NUMERIC(4,1),
  fuel_mt      NUMERIC(6,2),
  PRIMARY KEY (vessel_id, reported_at)          -- must include the partition key
) PARTITION BY RANGE (reported_at);

CREATE TABLE noon_reports_2026_11 PARTITION OF noon_reports
  FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
CREATE TABLE noon_reports_2026_12 PARTITION OF noon_reports
  FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

EXPLAIN SELECT * FROM noon_reports
WHERE reported_at >= '2026-11-10' AND reported_at < '2026-11-20';
-- Only noon_reports_2026_11 appears in the plan → partition pruning

-- Removing a month of old data is instant, with no huge DELETE and no bloat:
-- DROP TABLE noon_reports_2024_01;`,
    why: [
      "Partitioning helps when queries almost always filter on the partition key, and when you delete data in large time chunks.",
      "It doesn't make every query faster. A query without a date filter now has to visit every partition."
    ]
  },
  ex: [
    { id: "11a", level: "easy", engine: "Node.js", title: "Set up the pool correctly",
      prompt: "Write the Postgres pool setup for an Express service. Then: you run 8 instances with max: 20 each, and Postgres max_connections is 100. What happens?",
      hint: "Create one pool per process at startup, not per request.",
      solution: `// db.js: created once when the process starts
const { Pool } = require("pg");
const pool = new Pool({
  max: 10,                        // per process
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000   // fail fast instead of hanging forever
});
module.exports = pool;

// route
app.get("/vessels/:id", async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM vessels WHERE id = $1", [req.params.id]);
  res.json(rows[0] ?? null);
});

// 8 × 20 = 160 possible connections > 100 → "too many clients" errors under load.
// Fix: lower max per instance (8 × 10 = 80) or put PgBouncer in front.`,
      why: ["Opening a connection costs a TCP + TLS + auth handshake (often 20–50 ms). Pools reuse them.", "MongoDB: create one <code>MongoClient</code> per process and reuse it. It manages its own pool (<code>maxPoolSize</code>, default 100)."] },
    { id: "11b", level: "medium", engine: "MongoDB", title: "Choose a shard key for telemetry",
      prompt: "The engine_readings collection is too big for one replica set. Evaluate these shard keys: { _id: \"hashed\" }, { ts: 1 }, { vesselId: \"hashed\" }, { vesselId: 1, ts: 1 }. Most queries are 'one vessel, a time range'.",
      hint: "Judge each on three things: write distribution, whether queries can target one shard, and cardinality.",
      solution: `// { ts: 1 }               → BAD: always-increasing; every new write hits the last chunk (hot shard)
// { _id: "hashed" }        → writes spread evenly, but every vessel query hits ALL shards
// { vesselId: "hashed" }   → writes spread; vessel queries target one shard;
//                            but all of one vessel's data must fit in one chunk range
// { vesselId: 1, ts: 1 }   → GOOD: writes spread across 500 vessels, vessel+time queries
//                            target one shard, and ts lets a busy vessel's data split across chunks

sh.shardCollection("fleet.engine_readings", { vesselId: 1, ts: 1 });`,
      why: ["The shard key should match your most common query filter.", "Changing a shard key later is possible (reshardCollection, 5.0+) but expensive. This is a decision to get right in design review."] },
    { id: "11c", level: "hard", engine: "MongoDB + Node.js", title: "\"I saved it, but it shows the old value\"",
      prompt: "Reads go to secondaries to offload the primary. Users report that after editing a vessel's flag, the next screen shows the old flag for a second or two. Explain and fix without sending all reads to the primary.",
      hint: "Replication is asynchronous. MongoDB's causally consistent sessions guarantee you read your own writes, even from a secondary.",
      solution: `const fleet = client.db("fleet");
const vesselsPrimary = fleet.collection("vessels");
const vesselsSecondary = fleet.collection("vessels", {
  readPreference: "secondaryPreferred",
  readConcern: { level: "majority" }
});

const session = client.startSession({ causalConsistency: true });
try {
  await vesselsPrimary.updateOne(
    { _id: 42 }, { $set: { flag: "SG" } },
    { session, writeConcern: { w: "majority" } });

  // The secondary waits until it has applied the write above before answering
  const v = await vesselsSecondary.findOne({ _id: 42 }, { session });
} finally {
  await session.endSession();
}`,
      why: ["Causal consistency needs majority read and write concerns to be guaranteed.", "Simpler alternative used in many apps: for N seconds after a user writes, route that user's reads to the primary.", "Postgres equivalent: read from the primary after a write, or compare the replica's <code>pg_last_wal_replay_lsn()</code> with the LSN returned after the write."] }
  ]
},
/* ===== WEEK 12 ===== */
{
  n: 12, phase: 3, title: "Operations and capstone", engine: "SQL + MongoDB",
  summary: "Experts are trusted with production. This week covers backups, index housekeeping, and a capstone that pulls all 12 weeks together.",
  goals: [
    "Back up and restore Postgres, MySQL, and MongoDB, and prove the restore works",
    "Know point-in-time recovery (WAL archiving / oplog)",
    "Find unused and redundant indexes",
    "Deliver a side-by-side SQL vs. MongoDB benchmark and design note"
  ],
  tasks: ["Do a full backup → restore drill for each database locally", "Run the unused-index queries on staging", "Complete the capstone", "At work: present the capstone in a 15-minute team session"],
  res: [RES.pgdocs, RES.mysql, RES.mu, RES.ddia],
  example: {
    title: "Backup and restore commands",
    lang: "bash",
    code: `# PostgreSQL: custom format allows parallel and selective restore
pg_dump -Fc -d fleet -f fleet.dump
createdb fleet_restore
pg_restore -d fleet_restore --jobs 4 fleet.dump

# MySQL: consistent snapshot without locking InnoDB tables
mysqldump --single-transaction --routines --triggers fleet > fleet.sql
mysql -e "CREATE DATABASE fleet_restore" && mysql fleet_restore < fleet.sql

# MongoDB
mongodump    --uri "mongodb://localhost:27017/fleet" --gzip --archive=fleet.archive.gz
mongorestore --uri "mongodb://localhost:27017" --gzip --archive=fleet.archive.gz \\
             --nsFrom "fleet.*" --nsTo "fleet_restore.*"`,
    why: [
      "A backup you have never restored is a hope, not a backup. Schedule restore drills.",
      "Logical dumps are point-in-time snapshots. For 'restore to 14:32 yesterday' you need WAL archiving (Postgres), binlogs (MySQL), or oplog-based backups (MongoDB), usually through your cloud provider."
    ]
  },
  ex: [
    { id: "12a", level: "easy", engine: "PostgreSQL", title: "Verify a restore",
      prompt: "After restoring fleet into fleet_restore, write a quick check that row counts match for every table.",
      hint: "Exact counts with count(*) per table; run in both databases and compare.",
      solution: `SELECT 'vessels' AS t, count(*) FROM vessels
UNION ALL SELECT 'crew', count(*) FROM crew
UNION ALL SELECT 'assignments', count(*) FROM assignments
UNION ALL SELECT 'voyages', count(*) FROM voyages
UNION ALL SELECT 'maintenance_jobs', count(*) FROM maintenance_jobs
UNION ALL SELECT 'spare_stock', count(*) FROM spare_stock;

-- Run in fleet and fleet_restore, diff the output.
-- Also check constraints and indexes came across:
-- \\d+ voyages`,
      why: ["<code>pg_stat_user_tables.n_live_tup</code> is only an estimate. Use count(*) for verification."] },
    { id: "12b", level: "medium", engine: "PostgreSQL + MongoDB", title: "Find unused and redundant indexes",
      prompt: "Every index slows down writes and uses memory. List non-unique Postgres indexes that have never been scanned, and do the same for MongoDB. Then explain why an index on (vessel_id) is redundant next to (vessel_id, status, due_date).",
      hint: "pg_stat_user_indexes.idx_scan and the $indexStats aggregation stage.",
      solution: `-- PostgreSQL
SELECT s.relname        AS table_name,
       s.indexrelname   AS index_name,
       s.idx_scan,
       pg_size_pretty(pg_relation_size(s.indexrelid)) AS size
FROM pg_stat_user_indexes s
JOIN pg_index i ON i.indexrelid = s.indexrelid
WHERE s.idx_scan = 0
  AND NOT i.indisunique          -- unique indexes enforce rules even if never scanned
ORDER BY pg_relation_size(s.indexrelid) DESC;

// MongoDB
db.jobs.aggregate([
  { $indexStats: {} },
  { $project: { name: 1, ops: "$accesses.ops", since: "$accesses.since" } },
  { $sort: { ops: 1 } }
]);`,
      why: ["(vessel_id) is redundant because (vessel_id, status, due_date) can serve any query on vessel_id alone (leftmost prefix).", "Stats reset on restart (and per replica). Check over a full business cycle, including month-end reports, before dropping an index."] },
    { id: "12c", level: "hard", engine: "Capstone", title: "Same module, two databases, real numbers",
      prompt: "Build a 'crew & assignments' module twice: Postgres + Node and MongoDB + Node. Load 1M assignments. Implement 5 endpoints: onboard list per vessel, crew career history, vessels missing a Master, monthly sign-ons per rank, and create an assignment with overlap protection. Measure p50/p95 latency for each, with and without your indexes. Write a one-page design note.",
      hint: "Reuse your solutions from weeks 1, 3, 5, 6, 9. Use autocannon or k6 for load, and EXPLAIN / explain() to justify every index.",
      solution: `Deliverables checklist

1. Schema + indexes for both databases, each index with a one-line reason
2. Seed scripts (1M assignments, 20k crew, 500 vessels)
3. Five endpoints per database, same JSON response shape
4. Benchmark table:  endpoint | PG p50/p95 | Mongo p50/p95 | without indexes
5. EXPLAIN / explain() output for the slowest endpoint, before and after tuning
6. Overlap protection proven with a concurrent test (fire 20 parallel creates)
7. One-page note: where each database won, where it lost, and what you'd
   recommend for your team's real modules

npx autocannon -c 50 -d 20 http://localhost:3000/vessels/42/onboard`,
      why: ["This becomes your proof of expertise: real measurements on realistic data, plus a recommendation others can act on.", "Present it to your team. Teaching it is the final step to owning it."] }
  ]
}
];



const SQL_DATA = {
  vessels: [
    { id: 1, name: "MV Aurora", imo: "9000001", vessel_type: "Tanker", flag: "PA", built_year: 2005 },
    { id: 2, name: "MV Borealis", imo: "9000002", vessel_type: "Container", flag: "SG", built_year: 2015 },
    { id: 3, name: "MV Coral", imo: "9000003", vessel_type: "Tanker", flag: "LR", built_year: 2019 },
    { id: 4, name: "MV Delphin", imo: "9000004", vessel_type: "Bulk Carrier", flag: "PA", built_year: 2011 },
    { id: 5, name: "MV Everest", imo: "9000005", vessel_type: "LNG", flag: "MH", built_year: 2021 },
    { id: 6, name: "MV Falcon", imo: "9000006", vessel_type: "Bulk Carrier", flag: "IN", built_year: 1999 },
    { id: 7, name: "MV Galaxy", imo: "9000007", vessel_type: "Container", flag: "LR", built_year: 2008 },
    { id: 8, name: "MV Harbor Star", imo: "9000008", vessel_type: "General Cargo", flag: "IN", built_year: 2017 }
  ],
  crew: [
    { id: 1, full_name: "Ravi Kumar", role: "Master", nationality: "IN" },
    { id: 2, full_name: "Anna Petrova", role: "Chief Engineer", nationality: "UA" },
    { id: 3, full_name: "Jose Santos", role: "Chief Officer", nationality: "PH" },
    { id: 4, full_name: "Arjun Mehta", role: "Master", nationality: "IN" },
    { id: 5, full_name: "Liam Chen", role: "2nd Officer", nationality: "SG" },
    { id: 6, full_name: "Maria Cruz", role: "AB", nationality: "PH" },
    { id: 7, full_name: "Nikos Pappas", role: "Master", nationality: "GR" },
    { id: 8, full_name: "Tin Aung", role: "Oiler", nationality: "MM" },
    { id: 9, full_name: "Sara Ali", role: "Chief Engineer", nationality: "IN" },
    { id: 10, full_name: "Oleg Ivanov", role: "AB", nationality: "UA" }
  ],
  assignments: [
    { id: 1, crew_id: 1, vessel_id: 1, sign_on: "2026-06-01", sign_off: null },
    { id: 2, crew_id: 2, vessel_id: 1, sign_on: "2026-05-15", sign_off: null },
    { id: 3, crew_id: 3, vessel_id: 2, sign_on: "2026-07-01", sign_off: null },
    { id: 4, crew_id: 4, vessel_id: 2, sign_on: "2026-04-10", sign_off: null },
    { id: 5, crew_id: 5, vessel_id: 3, sign_on: "2026-08-01", sign_off: null },
    { id: 6, crew_id: 6, vessel_id: 3, sign_on: "2026-08-01", sign_off: null },
    { id: 7, crew_id: 7, vessel_id: 4, sign_on: "2026-03-01", sign_off: null },
    { id: 8, crew_id: 8, vessel_id: 5, sign_on: "2026-09-01", sign_off: null },
    { id: 9, crew_id: 9, vessel_id: 5, sign_on: "2026-09-01", sign_off: null },
    { id: 10, crew_id: 10, vessel_id: 6, sign_on: "2026-02-01", sign_off: null },
    { id: 11, crew_id: 1, vessel_id: 4, sign_on: "2025-06-01", sign_off: "2025-12-01" },
    { id: 12, crew_id: 4, vessel_id: 1, sign_on: "2025-01-10", sign_off: "2025-07-10" },
    { id: 13, crew_id: 7, vessel_id: 7, sign_on: "2025-05-01", sign_off: "2025-11-01" },
    { id: 14, crew_id: 2, vessel_id: 3, sign_on: "2025-02-01", sign_off: "2025-08-01" }
  ],
  voyages: [
    [1, 1, "Mumbai", "Singapore", "2025-01-05", "2025-01-14", 2440], [2, 1, "Singapore", "Rotterdam", "2025-02-01", "2025-02-25", 8290],
    [3, 1, "Rotterdam", "Houston", "2025-04-02", "2025-04-18", 5010], [4, 2, "Shanghai", "Singapore", "2025-01-10", "2025-01-16", 2200],
    [5, 2, "Singapore", "Mumbai", "2025-03-01", "2025-03-09", 2440], [6, 2, "Mumbai", "Rotterdam", "2025-05-03", "2025-05-24", 6340],
    [7, 2, "Rotterdam", "Shanghai", "2025-07-01", "2025-07-30", 10520], [8, 3, "Houston", "Rotterdam", "2025-02-11", "2025-02-24", 5010],
    [9, 3, "Rotterdam", "Mumbai", "2025-06-15", "2025-07-06", 6340], [10, 4, "Singapore", "Shanghai", "2024-11-20", "2024-11-27", 2200],
    [11, 4, "Shanghai", "Mumbai", "2025-08-02", "2025-08-15", 4250], [12, 5, "Houston", "Shanghai", "2025-03-20", "2025-04-22", 10050],
    [13, 6, "Mumbai", "Singapore", "2024-12-01", "2024-12-10", 2440], [14, 7, "Rotterdam", "Houston", "2025-09-05", "2025-09-20", 5010],
    [15, 7, "Houston", "Rotterdam", "2025-10-01", "2025-10-16", 5010], [16, 4, "Mumbai", "Singapore", "2025-10-10", "2025-10-19", 2440]
  ].map(function (r) { return { id: r[0], vessel_id: r[1], from_port: r[2], to_port: r[3], departed_at: r[4], arrived_at: r[5], distance_nm: r[6] }; }),
  maintenance_jobs: [
    [1, 1, "Main Engine", "DONE", "2025-03-01", "2025-02-27", 18500], [2, 1, "Purifier", "OPEN", "2026-12-10", null, 2200],
    [3, 1, "Boiler", "DONE", "2025-06-01", "2025-05-30", 6400], [4, 2, "Main Engine", "OPEN", "2026-11-30", null, 15000],
    [5, 2, "Aux Engine", "DONE", "2025-04-15", "2025-04-10", 3100], [6, 3, "Steering Gear", "IN_PROGRESS", "2026-11-25", null, 4800],
    [7, 3, "Purifier", "DONE", "2025-09-01", "2025-08-28", 1900], [8, 4, "Boiler", "OPEN", "2026-10-01", null, 7300],
    [9, 4, "Main Engine", "DONE", "2025-07-20", "2025-07-18", 21000], [10, 5, "Aux Engine", "OPEN", "2027-01-15", null, 2600],
    [11, 6, "Main Engine", "OPEN", "2026-09-15", null, 12500], [12, 6, "Boiler", "DONE", "2025-02-01", "2025-01-29", 5200],
    [13, 7, "Purifier", "DONE", "2025-05-05", "2025-05-01", 1700], [14, 8, "Steering Gear", "OPEN", "2026-12-20", null, 3900]
  ].map(function (r) { return { id: r[0], vessel_id: r[1], component: r[2], status: r[3], due_date: r[4], done_date: r[5], cost_usd: r[6] }; })
};
const CERTS = {
  1: [["IOPP", "2026-12-01"], ["Safety", "2028-01-01"]], 2: [["IOPP", "2028-03-01"], ["Safety", "2026-12-10"]],
  3: [["IOPP", "2029-01-01"], ["Safety", "2029-01-01"]], 4: [["IOPP", "2026-11-30"], ["Safety", "2027-06-01"]],
  5: [], 6: [["IOPP", "2027-04-01"], ["Safety", "2026-12-31"]], 7: [["IOPP", "2027-09-09"]], 8: [["Safety", "2027-02-02"]]
};
const MONGO_DATA = {
  vessels: SQL_DATA.vessels.map(function (v) {
    return { _id: v.id, name: v.name, imo: v.imo, type: v.vessel_type, flag: v.flag, builtYear: v.built_year, specs: { dwt: 20000 + v.id * 4500, gt: 12000 + v.id * 2600 },
      certificates: CERTS[v.id].map(function (c) { return { name: c[0], expires: c[1] }; }) };
  }),
  jobs: SQL_DATA.maintenance_jobs.map(function (j) { return { _id: j.id, vesselId: j.vessel_id, component: j.component, status: j.status, dueDate: j.due_date, costUsd: j.cost_usd }; }),
  voyages: SQL_DATA.voyages.map(function (v) { return { _id: v.id, vesselId: v.vessel_id, from: v.from_port, to: v.to_port, departedAt: v.departed_at, distanceNm: v.distance_nm }; })
};

/* ---------- playground helpers ---------- */
function sqlEngine() { return typeof window !== "undefined" && window.alasql ? window.alasql : null; }
function freshDb() {
  const A = sqlEngine();
  if (!A) throw new Error("The SQL engine couldn't load. Check that the vendor folder is next to this course (or that you're online). You can still reveal the answer below.");
  const db = new A.Database();
  Object.keys(SQL_DATA).forEach(function (t) {
    db.exec("CREATE TABLE " + t);
    db.tables[t].data = SQL_DATA[t].map(function (r) { return Object.assign({}, r); });
  });
  return db;
}
function sqlRunWrite(code, check) {
  const db = freshDb();
  const stmts = String(code).split(/;\s*(?:\n|$)/).map(function (x) { return x.trim(); }).filter(Boolean);
  if (!stmts.length) throw new Error("Type a statement first.");
  const ret = stmts.map(function (st) {
    if (!/^(insert|update|delete|select)\b/i.test(st)) throw new Error("This challenge accepts INSERT, UPDATE, DELETE (and SELECT) statements.");
    return db.exec(st);
  });
  return { ret: ret, after: db.exec(check) };
}
function sqlRun(code) {
  const db = freshDb();
  const src = String(code).trim().replace(/;\s*$/, "");
  if (!/^\s*(select|with)\b/i.test(src)) throw new Error("This playground runs SELECT queries only. Start your query with SELECT.");
  if (/;\s*\S/.test(src)) throw new Error("Run one query at a time (remove the extra ;).");
  return db.exec(src);
}
function normRows(rows, ordered) {
  if (!Array.isArray(rows)) return JSON.stringify(rows);
  const list = rows.map(function (r) {
    if (r === null || typeof r !== "object") return JSON.stringify(r);
    return JSON.stringify(Object.keys(r).map(function (k) { const v = r[k]; return typeof v === "number" ? Math.round(v * 100) / 100 : v === undefined ? null : v; }));
  });
  if (!ordered) list.sort();
  return JSON.stringify(list);
}
function resultTable(rows) {
  if (!Array.isArray(rows)) return '<pre class="json">' + esc(JSON.stringify(rows, null, 2)) + "</pre>";
  if (!rows.length) return '<p class="muted" style="padding:10px 12px;margin:0">No rows returned.</p>';
  if (rows.some(function (r) { return r && typeof r === "object" && Object.values(r).some(function (v) { return v && typeof v === "object"; }); })) {
    return '<pre class="json">' + esc(rows.map(function (r) { return JSON.stringify(r); }).join("\n")) + "</pre>";
  }
  const cols = [];
  rows.forEach(function (r) { Object.keys(r || {}).forEach(function (k) { if (cols.indexOf(k) < 0) cols.push(k); }); });
  return '<table class="rt"><thead><tr>' + cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
    rows.slice(0, 200).map(function (r) { return "<tr>" + cols.map(function (c) { const v = r[c]; return "<td>" + (v === null || v === undefined ? '<span class="muted">NULL</span>' : esc(v)) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
}
function playground(b, ctx, kind) {
  const st = ctx.ui[b.id] = ctx.ui[b.id] || { code: b.starter, out: null, err: null, hint: false, ans: false, wrong: false };
  const solved = !!ctx.S.solved[b.id];
  let inner = '<div class="pg"><label class="muted" for="pg-' + b.id + '" style="font-size:13px">Your ' + (kind === "sql" ? "SQL" : "MongoDB") + ' query (Ctrl+Enter to run)</label><textarea id="pg-' + b.id + '" spellcheck="false" data-act="pg" data-id="' + b.id + '" data-kind="' + kind + '">' + esc(st.code) + "</textarea></div>";
  inner += '<div class="row"><button type="button" class="btn primary" data-act="pg-run" data-id="' + b.id + '" data-kind="' + kind + '">▶ Run</button><button type="button" class="btn" data-act="pg-hint" data-id="' + b.id + '">' + (st.hint ? "Hide hint" : "Hint") + '</button><button type="button" class="btn" data-act="pg-ans" data-id="' + b.id + '">' + (st.ans ? "Hide answer" : "Show answer") + '</button><button type="button" class="btn" data-act="pg-reset" data-id="' + b.id + '">Reset</button></div>';
  if (st.hint) inner += '<div class="fb info"><p><b>Hint:</b> ' + b.hint + "</p></div>";
  if (st.ans) inner += ctx.codeBlock(b.solution, kind === "sql" ? "sql" : "mongo") + (b.why ? '<div class="fb info"><p>' + b.why + "</p></div>" : "");
  if (st.err) inner += '<div class="fb bad"><p class="err">' + esc(st.err) + "</p></div>";
  if (st.out !== null) {
    if (st.match) inner += '<div class="fb good"><p><b>' + (solved && !st.justSolved ? "Correct." : "Correct! +20 XP.") + "</b> " + (b.win || "That's exactly the right result.") + "</p></div>";
    else if (st.wrong) inner += '<div class="fb bad"><p><b>It ran, but the result isn’t quite what the challenge asks for.</b> Compare with the task, or try the hint.</p></div>';
    if (b.mode === "write") inner += '<p class="muted" style="margin:0;font-size:13.5px">' + (st.ret ? "Ran " + st.ret.length + " statement" + (st.ret.length > 1 ? "s" : "") + ". " : "") + "Then the checker ran <code>" + esc(b.check) + "</code> and got:</p>";
    inner += '<div class="result">' + resultTable(st.out) + "</div>";
  }
  return inner;
}
function runPg(id, kind, ctx) {
  const b = findBlock(id), st = ctx.ui[id];
  st.err = null; st.out = null; st.match = false; st.wrong = false; st.justSolved = false;
  try {
    const runIt = function (code) {
      if (b.mode === "write") return kind === "sql" ? sqlRunWrite(code, b.check) : MiniMongo.runWrite(code, b.check, MONGO_DATA);
      return { after: kind === "sql" ? sqlRun(code) : MiniMongo.run(code, MONGO_DATA) };
    };
    const mine = runIt(st.code);
    const out = mine.after;
    st.out = out; st.ret = mine.ret || null;
    if (b.solution && !b.free) {
      const exp = runIt(b.solution).after;
      if (normRows(out, b.ordered) === normRows(exp, b.ordered)) { st.match = true; if (!ctx.S.solved[id]) { st.justSolved = true; ctx.solve(id); } }
      else st.wrong = true;
    } else if (b.free) { st.match = true; if (!ctx.S.solved[id]) { st.justSolved = true; ctx.solve(id); } }
  } catch (e) { st.err = e && e.message ? e.message : String(e); }
  ctx.rerender();
  const ta = document.getElementById("pg-" + id); if (ta) ta.focus();
}

const COURSE = {
  key: "db-course",
  title: "DB Mastery",
  tagline: "SQL + MongoDB from zero to confident, one 12-minute lesson at a time",
  accent: ["#1f62a3", "#e2edf8", "#6fa9df", "#1a2c3d"],
  head: '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>DB Mastery Tracker</title>\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">\n<script src="https://cdn.jsdelivr.net/npm/alasql@4.21.0/dist/alasql.min.js"><\/script>',
  stateDefaults: { ex: {}, notes: {}, log: [], theory: {} },
  heroEyebrow: "Welcome aboard, future DB expert",
  heroTitle: "Learn databases like a ship learns the sea",
  heroText: "Every lesson uses one small fleet: 8 vessels, their crew, voyages and maintenance jobs. You'll type <b>real SQL and MongoDB queries</b> right here in the page, play quick games, and earn XP from Deckhand to Captain.",
  cheers: ["Fair winds! Another lesson in the logbook.", "Smooth sailing. Your DB skills just levelled up.", "Anchors aweigh! On to the next one.", "That's how captains are made."],
  levels: [{ name: "Deckhand", xp: 0 }, { name: "Ordinary Seaman", xp: 120 }, { name: "Able Seaman", xp: 300 }, { name: "Bosun", xp: 550 }, { name: "Third Officer", xp: 850 }, { name: "Second Officer", xp: 1200 }, { name: "Chief Officer", xp: 1600 }, { name: "Captain", xp: 2100 }, { name: "Commodore", xp: 2800 }],
  xpExtra: function (S) {
    let x = 0;
    Object.keys(S.ex || {}).forEach(function (k) { if (S.ex[k] === "solved") x += 15; });
    Object.keys(S.theory || {}).forEach(function (k) { if (S.theory[k]) x += 5; });
    Object.keys(S.tasks || {}).forEach(function (k) { if (/^\d+-\d+$/.test(k) && S.tasks[k]) x += 5; });
    return x;
  },
  shuffleQuizzes: true,
  widgets: {},
  acts: {},
  units: [
/* ======================= UNIT 1 ======================= */
{ id: "u1", title: "Unit 1 · Foundations", name: "Speak SQL and MongoDB", blurb: "Tables, joins, grouping, and documents. The everyday 80%.", badge: "First Voyage",
  lessons: [
  { id: "db1", title: "Tables, rows and keys", sub: "SQL basics + your first query", minutes: 12, goal: "By the end you'll run SELECT, WHERE, ORDER BY and your first JOIN.",
    blocks: [
      { t: "story", title: "The ship's paperwork", text: [
        "Picture the fleet office with two binders. The <b>Ship Register</b> has one page per ship: name, flag, year built. The <b>Voyage Logbook</b> has one line per voyage: from, to, date, distance.",
        "The logbook never copies the ship's details. It just writes the ship's number, like <i>\"ship #2 sailed Mumbai → Rotterdam\"</i>. Need the ship's name? Look up #2 in the register.",
        "That's a relational database. Binders are <b>tables</b>, pages or lines are <b>rows</b>, the headings are <b>columns</b>, and the ship number that links them is a <b>key</b>." ] },
      { t: "table", title: "The words you just learned", head: ["Word", "Meaning", "In our fleet"], rows: [
        ["Table", "A list of one kind of thing", "<code>vessels</code>, <code>voyages</code>, <code>crew</code>"],
        ["Row", "One thing in that list", "MV Aurora"],
        ["Column", "One property every row has", "<code>flag</code>, <code>built_year</code>"],
        ["Primary key", "A unique ID for each row; never repeats, never empty", "<code>vessels.id</code>"],
        ["Foreign key", "A column that points to another table's primary key", "<code>voyages.vessel_id → vessels.id</code>"]] },
      { t: "w", w: "sql", id: "db1-q1", title: "Your first query", prompt: "Press <b>Run</b> to see every vessel. Then try replacing <code>*</code> with <code>name, flag</code> and run again.", starter: "SELECT * FROM vessels;", solution: "SELECT * FROM vessels;", free: true, hint: "Just press Run! <code>*</code> means \"all columns\".", win: "You just talked to a database. Now try picking columns instead of <code>*</code>." },
      { t: "w", w: "sql", id: "db1-q2", title: "Filter and sort", prompt: "Show the <b>name</b> and <b>built_year</b> of all <b>Tankers</b>, oldest first.", starter: "SELECT name, built_year\nFROM vessels\nWHERE ...\nORDER BY ...;", solution: "SELECT name, built_year\nFROM vessels\nWHERE vessel_type = 'Tanker'\nORDER BY built_year;", ordered: true, hint: "Text values go in single quotes: <code>WHERE vessel_type = 'Tanker'</code>. Oldest first = smallest year first = <code>ORDER BY built_year</code>.", why: "<code>WHERE</code> keeps only matching rows; <code>ORDER BY</code> sorts them (smallest first by default, add <code>DESC</code> for largest first)." },
      { t: "w", w: "sql", id: "db1-q3", title: "Your first JOIN", prompt: "Show each voyage's <b>destination</b> (<code>to_port</code>) next to the <b>vessel's name</b>. The name lives in <code>vessels</code>; the voyage lives in <code>voyages</code>.", starter: "SELECT v.name, vo.to_port\nFROM voyages vo\nJOIN vessels v ON ...;", solution: "SELECT v.name, vo.to_port\nFROM voyages vo\nJOIN vessels v ON v.id = vo.vessel_id;", hint: "Connect the foreign key to the primary key: <code>ON v.id = vo.vessel_id</code>. The short names <code>v</code> and <code>vo</code> are aliases.", why: "A JOIN is the logbook-to-register lookup: for each voyage, find the vessel whose <code>id</code> equals the voyage's <code>vessel_id</code>." },
      { t: "sort", id: "db1-s1", title: "Which binder does it belong in?", prompt: "Each fact should live in exactly one table. Put each one where it belongs.", buckets: ["vessels table", "voyages table"], short: ["vessels", "voyages"], items: [
        ["Vessel name", 0, "The name describes the ship, so it lives in vessels."], ["Flag", 0, "Flag belongs to the ship."], ["Year built", 0, "A ship is built once, so this is a vessel fact."],
        ["Destination port", 1, "Each voyage has its own destination."], ["Departure date", 1, "Dates change per voyage."], ["Distance sailed", 1, "Distance is per voyage."], ["IMO number", 0, "IMO identifies the ship forever."]],
        explain: "That's <b>normalization</b>: store each fact once, in the table it describes. Change a ship's flag in one place and every voyage \"sees\" it." },
      { t: "quiz", id: "db1-x1", q: "Why does the voyages table store <code>vessel_id</code> instead of the vessel's name?", options: ["It's shorter to type", "So the vessel's details live in one place and can't get out of sync", "SQL doesn't allow text in two tables", "It makes the table load faster on mobile"], answer: 1, explain: "If the name were copied into every voyage, renaming the ship would mean updating many rows, and missing one means the data contradicts itself." },
      { t: "quiz", id: "db1-x2", q: "Which statement about a <b>primary key</b> is true?", options: ["It can repeat if two rows are similar", "It can be empty for new rows", "It uniquely identifies each row and is never empty", "Every column is a primary key"], answer: 2, explain: "A primary key is the row's unique ID, like an IMO number for ships." },
      { t: "quiz", id: "db1-x3", q: "What does this return? <code>SELECT name FROM vessels WHERE flag = 'IN'</code>", options: ["All vessels", "The names of vessels flagged IN", "The flag of each vessel", "An error, because IN is a keyword"], answer: 1, explain: "WHERE keeps the rows where flag equals 'IN' (in our data: MV Falcon and MV Harbor Star). Quotes make it a text value, so it's not the IN keyword." },
      { t: "points", items: ["Tables hold one kind of thing; rows are the things; columns are their properties.", "Primary key = unique ID. Foreign key = a pointer to another table's ID.", "<code>SELECT … FROM … WHERE … ORDER BY …</code> is 80% of daily SQL.", "JOIN connects tables through their keys."] },
      { t: "task", id: "db1-t", text: "At work: open one table in your project's database and find its primary key and one foreign key. Write them in your notes." }
    ] },
  { id: "db2", title: "Counting and grouping", sub: "GROUP BY, HAVING, LEFT JOIN", minutes: 14, goal: "Answer questions like \"how many voyages per ship?\" in one query.",
    blocks: [
      { t: "story", title: "Piles of paper on the bridge", text: [
        "The captain asks: <i>\"How many voyages did each ship make?\"</i> You'd take the logbook pages, make <b>one pile per ship</b>, then count each pile.",
        "That's exactly <code>GROUP BY</code>: make piles. <code>COUNT</code>, <code>SUM</code> and <code>AVG</code> count or add up each pile.",
        "Two filters, two moments: <code>WHERE</code> throws away single pages <b>before</b> you make piles. <code>HAVING</code> throws away whole piles <b>after</b> counting (\"only show ships with more than 3 voyages\")." ] },
      { t: "w", w: "sql", id: "db2-q1", title: "Voyages per vessel", prompt: "Count the voyages for each <code>vessel_id</code>. Name the count column <code>voyages</code>.", starter: "SELECT vessel_id, COUNT(*) AS voyages\nFROM voyages\n...;", solution: "SELECT vessel_id, COUNT(*) AS voyages\nFROM voyages\nGROUP BY vessel_id;", hint: "Add <code>GROUP BY vessel_id</code> to make one pile per vessel.", why: "Every column in SELECT must be either in GROUP BY or inside an aggregate like COUNT." },
      { t: "w", w: "sql", id: "db2-q2", title: "Big spenders", prompt: "For each vessel_id, add up <code>cost_usd</code> from <code>maintenance_jobs</code>. Show only vessels whose total is <b>more than 10000</b>.", starter: "SELECT vessel_id, SUM(cost_usd) AS total\nFROM maintenance_jobs\nGROUP BY vessel_id\n...;", solution: "SELECT vessel_id, SUM(cost_usd) AS total\nFROM maintenance_jobs\nGROUP BY vessel_id\nHAVING SUM(cost_usd) > 10000;", hint: "The filter is on the <b>total</b> (a pile), not on single rows, so you need HAVING, not WHERE.", why: "HAVING filters groups after they're counted. You should get 4 vessels: 1, 2, 4 and 6." },
      { t: "w", w: "sql", id: "db2-q3", title: "Don't forget the quiet ship", prompt: "List <b>every</b> vessel's name with its number of voyages, <b>including vessels with zero</b>. (MV Harbor Star has none!)", starter: "SELECT v.name, COUNT(vo.id) AS voyages\nFROM vessels v\n... JOIN voyages vo ON vo.vessel_id = v.id\nGROUP BY v.name;", solution: "SELECT v.name, COUNT(vo.id) AS voyages\nFROM vessels v\nLEFT JOIN voyages vo ON vo.vessel_id = v.id\nGROUP BY v.name;", hint: "A normal JOIN drops vessels with no match. A <code>LEFT JOIN</code> keeps every row from the left table.", why: "<code>COUNT(vo.id)</code> counts only real voyages, so Harbor Star shows 0. <code>COUNT(*)</code> would wrongly show 1, because the empty joined row still counts as a row." },
      { t: "order", id: "db2-o1", title: "The secret order SQL runs in", prompt: "You <i>write</i> SELECT first, but the database <i>runs</i> the clauses in a different order. Arrange them in the order they actually run.", steps: ["FROM / JOIN: get the tables", "WHERE: drop rows that don't match", "GROUP BY: make the piles", "HAVING: drop piles that don't match", "SELECT: pick and compute columns", "ORDER BY: sort the result", "LIMIT: keep the first N"], hint: "You can't make piles before you've removed the unwanted rows.", explain: "This is why WHERE can't use an alias from SELECT (it doesn't exist yet), but ORDER BY can." },
      { t: "text", title: "Bonus: window functions (keep every row)", text: ["GROUP BY squashes rows into one per pile. Sometimes you want to keep every row and still add a group number, such as a ranking. That's a <b>window function</b>:"], code: "SELECT name, vessel_type, built_year,\n       RANK() OVER (PARTITION BY vessel_type ORDER BY built_year DESC) AS newest_rank\nFROM vessels;", lang: "sql", after: ["Read it as: \"within each vessel type, rank ships from newest to oldest\". You'll go deeper in the Go deeper section."] },
      { t: "quiz", id: "db2-x1", q: "You want vessels whose <b>average job cost</b> is above 5000. Where does the condition go?", options: ["WHERE AVG(cost_usd) > 5000", "HAVING AVG(cost_usd) > 5000", "ORDER BY AVG(cost_usd) > 5000", "GROUP BY AVG(cost_usd) > 5000"], answer: 1, explain: "Conditions on aggregates (counts, sums, averages) go in HAVING, because they only exist after grouping." },
      { t: "quiz", id: "db2-x2", q: "After a LEFT JOIN, a vessel with no voyages appears in one row with NULLs. What does <code>COUNT(*)</code> give it?", options: ["0", "1", "NULL", "An error"], answer: 1, explain: "COUNT(*) counts rows, and that NULL-filled row is still a row. Use COUNT(some_column) to get 0." },
      { t: "quiz", id: "db2-x3", q: "Which query lists vessels with <b>no voyages</b>?", options: ["SELECT name FROM vessels v JOIN voyages vo ON vo.vessel_id = v.id", "SELECT name FROM vessels v WHERE NOT EXISTS (SELECT 1 FROM voyages vo WHERE vo.vessel_id = v.id)", "SELECT name FROM vessels WHERE voyages = 0", "SELECT name FROM voyages WHERE vessel_id IS NULL"], answer: 1, explain: "NOT EXISTS means \"there is no matching voyage\". It's called an anti-join, and it's very common in real reports." },
      { t: "points", items: ["GROUP BY = make piles; COUNT/SUM/AVG = measure each pile.", "WHERE filters rows before grouping; HAVING filters groups after.", "LEFT JOIN keeps every row from the left table, even with no match.", "Window functions (OVER …) add group info without squashing rows."] },
      { t: "task", id: "db2-t", text: "At work: find one report or API endpoint that loops in Node to count or sum things. Write down how one GROUP BY query could replace the loop." }
    ] },
  { id: "db3", title: "MongoDB: documents", sub: "Embed or reference?", minutes: 13, goal: "Write find() queries and decide what goes inside a document.",
    blocks: [
      { t: "story", title: "One folder per ship", text: [
        "MongoDB doesn't use binders of separate pages. It gives each ship a <b>folder</b> with everything about it inside: specs, certificates, maybe the last few inspections. Grab one folder and you have the full picture. One read, no lookups.",
        "But you'd never stuff 10 years of engine sensor readings into that folder. It would get impossibly fat (MongoDB's hard limit is <b>16 MB per document</b>), and you'd carry it all around just to read the ship's name.",
        "The main skill in MongoDB is deciding <b>what goes inside the folder (embed)</b> and <b>what gets its own collection (reference)</b>." ] },
      { t: "code", title: "What a vessel document looks like", code: '{\n  _id: 1,\n  name: "MV Aurora",\n  type: "Tanker",\n  flag: "PA",\n  builtYear: 2005,\n  specs: { dwt: 24500, gt: 14600 },            // embedded object\n  certificates: [                              // embedded array\n    { name: "IOPP",   expires: "2026-12-01" },\n    { name: "Safety", expires: "2028-01-01" }\n  ]\n}', lang: "json", note: "Collections in this playground: <code>vessels</code>, <code>jobs</code>, <code>voyages</code>. Dates are simple \"YYYY-MM-DD\" strings to keep things easy." },
      { t: "w", w: "mongo", id: "db3-q1", title: "Find the tankers", prompt: "Find all vessels whose <code>type</code> is <code>\"Tanker\"</code>.", starter: 'db.vessels.find({  })', solution: 'db.vessels.find({ type: "Tanker" })', hint: "Put the field and value inside the braces: <code>{ type: \"Tanker\" }</code>.", why: "In MongoDB the filter is just an object that looks like the documents you want." },
      { t: "w", w: "mongo", id: "db3-q2", title: "Operators and projection", prompt: "Find vessels flagged <b>PA or LR</b> and built in <b>2010 or later</b>. Return only the <code>name</code>, without <code>_id</code>.", starter: 'db.vessels.find(\n  { flag: { $in: [ ] }, builtYear: {  } },\n  { _id: 0, name: 1 }\n)', solution: 'db.vessels.find(\n  { flag: { $in: ["PA", "LR"] }, builtYear: { $gte: 2010 } },\n  { _id: 0, name: 1 }\n)', hint: "<code>$in</code> takes a list; <code>$gte</code> means \"greater than or equal\". The second object is the projection (which fields to return).", why: "Operators start with <code>$</code>: $gt, $gte, $lt, $lte, $in, $ne. Two fields in one filter object means AND." },
      { t: "w", w: "mongo", id: "db3-q3", title: "The array trap", prompt: "Find vessels whose <b>IOPP certificate</b> expires <b>before 2027-01-01</b>. First try the obvious query in the editor: it returns too many ships! Then fix it.", starter: 'db.vessels.find(\n  { "certificates.name": "IOPP", "certificates.expires": { $lt: "2027-01-01" } },\n  { name: 1 }\n)', solution: 'db.vessels.find(\n  { certificates: { $elemMatch: { name: "IOPP", expires: { $lt: "2027-01-01" } } } },\n  { name: 1 }\n)', hint: "The starter query lets <i>one</i> certificate match the name and a <i>different</i> certificate match the date. <code>$elemMatch</code> forces both conditions onto the same certificate.", why: "MV Borealis and MV Falcon sneak into the wrong query because their <i>Safety</i> certificate expires soon, not their IOPP. This bug happens in real production code!" },
      { t: "sort", id: "db3-s1", title: "Inside the folder, or its own collection?", prompt: "For a vessel document, decide what to embed and what to keep in a separate collection.", buckets: ["Embed in the vessel", "Separate collection"], short: ["Embed", "Separate"], items: [
        ["Specs (DWT, GT, engine model)", 0, "Specs are small, fixed, and always shown with the vessel, so they belong inside."],
        ["Up to ~10 certificates", 0, "A small, bounded list read with the vessel: embed it."],
        ["Every engine sensor reading for 10 years", 1, "Millions of readings would blow past 16 MB. Use a separate (time-series) collection."],
        ["Crew contract history", 1, "It grows forever and is queried by crew member too, so give it its own collection."],
        ["The last 5 inspections", 0, "A small \"recent\" summary is fine to embed (the subset pattern)."],
        ["All maintenance jobs ever", 1, "Hundreds or thousands that keep growing: reference them with vesselId."]],
        explain: "The rule of thumb: <b>embed what's small and read together; separate what grows without limit or is read on its own.</b>" },
      { t: "quiz", id: "db3-x1", q: "What's the maximum size of a single MongoDB document?", options: ["1 MB", "16 MB", "1 GB", "No limit"], answer: 1, explain: "16 MB is a hard limit, which is why arrays that grow forever are dangerous to embed." },
      { t: "quiz", id: "db3-x2", q: "What does <code>$elemMatch</code> do?", options: ["Matches documents with exactly one array element", "Requires all conditions to match the same array element", "Sorts array elements", "Counts array elements"], answer: 1, explain: "Without $elemMatch, each condition can be satisfied by a different element of the array." },
      { t: "quiz", id: "db3-x3", q: "The app always shows a purchase order together with its ~20 line items. Best design?", options: ["Embed the line items in the order document", "One collection per line item", "Store line items in a text field", "Put all orders in one giant document"], answer: 0, explain: "Read together, bounded in size, saved together: classic embedding. One read gets everything, and one write updates it atomically." },
      { t: "points", items: ["Documents can hold nested objects and arrays.", "<code>find(filter, projection)</code>: the filter picks documents, the projection picks fields.", "Embed small things you read together; separate things that grow forever.", "Two conditions on one array element → <code>$elemMatch</code>."] },
      { t: "task", id: "db3-t", text: "At work: pick one MongoDB collection and write down its 3 most common queries. Does the document shape fit those queries?" }
    ] }
  ] },
/* ======================= UNIT 2 ======================= */
{ id: "u2", title: "Unit 2 · Performance", name: "Make it fast", blurb: "Indexes, query plans, and the MongoDB pipeline.", badge: "Speed Demon",
  lessons: [
  { id: "db4", title: "Indexes: the book's index", sub: "Why some queries are 1000× faster", minutes: 12, goal: "Understand what an index is and when it helps.",
    blocks: [
      { t: "story", title: "Finding \"Rotterdam\" in a 600-page book", text: [
        "Option 1: read every page from the start until you find it. Option 2: flip to the <b>index at the back</b>, see \"Rotterdam … p. 412\", and jump straight there.",
        "A database without an index has to do option 1: a <b>full table scan</b>, checking every row. An <b>index</b> is a sorted list of values with pointers to the rows, just like the book's index. Your phone's contacts list, sorted A–Z, works the same way.",
        "Indexes aren't free, though. Every time you add or change a row, the database must also update every index, just as a book index must be redone when pages change." ] },
      { t: "w", w: "indexrace", id: "db4-r1", title: "Race: table scan vs index", prompt: "Our table has <b>1,000,000</b> voyages. Pick a voyage to find and race the two methods." },
      { t: "text", title: "Indexes on two columns: the phone book rule", text: [
        "An index can cover several columns, like a phone book sorted by <b>(last name, first name)</b>. It's great for finding \"Sharma\", or \"Sharma, Aarav\". But it's useless for finding everyone named \"Aarav\", because first names are scattered everywhere.",
        "So an index on <code>(vessel_id, departed_at)</code> helps queries that start with <code>vessel_id</code>, but not queries on <code>departed_at</code> alone. This is called the <b>leftmost prefix rule</b>."], code: "CREATE INDEX idx_voyages_vessel_date\n  ON voyages (vessel_id, departed_at);", lang: "sql" },
      { t: "sort", id: "db4-s1", title: "Can the index (vessel_id, departed_at) help?", prompt: "Decide whether each query can use this index.", buckets: ["Yes, it helps", "No, it can't help"], short: ["Helps", "Can't help"], items: [
        ["WHERE vessel_id = 42", 0, "vessel_id is the first column, so the index can jump straight to it."],
        ["WHERE vessel_id = 42 AND departed_at > '2025-01-01'", 0, "This uses both columns in order. A perfect fit."],
        ["WHERE departed_at > '2025-01-01'", 1, "Skipping the first column is like searching a phone book by first name."],
        ["WHERE vessel_id = 42 ORDER BY departed_at", 0, "Inside vessel 42's section, dates are already sorted, so there's no extra sort."],
        ["WHERE to_port = 'Mumbai'", 1, "to_port isn't in this index at all."]],
        explain: "Picture the sorted phone book every time. You'll be able to predict index use for any query." },
      { t: "quiz", id: "db4-x1", q: "A query needs <b>60% of all rows</b> in a table. Will an index help much?", options: ["Yes, indexes always make queries faster", "Probably not; reading the whole table in order is often cheaper", "Only if the table is small", "Only in MongoDB"], answer: 1, explain: "Indexes shine when you need a small fraction of rows. For a big fraction, jumping back and forth costs more than one straight read." },
      { t: "quiz", id: "db4-x2", q: "What's the downside of adding lots of indexes?", options: ["Reads get slower", "Inserts and updates get slower, and they use disk and memory", "The table can't have a primary key", "Nothing, more is always better"], answer: 1, explain: "Every write must update every index. Add indexes for real, frequent queries, not \"just in case\"." },
      { t: "quiz", id: "db4-x3", q: "Index exists on <code>name</code>. Why might <code>WHERE lower(name) = 'mv aurora'</code> still scan the whole table?", options: ["lower() is not valid SQL", "The index stores name, not lower(name), so the database can't use it", "Indexes only work on numbers", "Because of the quotes"], answer: 1, explain: "Wrapping a column in a function hides it from a normal index. Fix: index the expression, e.g. <code>CREATE INDEX ON vessels (lower(name))</code>." },
      { t: "points", items: ["An index is a sorted copy of some columns with pointers to rows.", "Without one, the database checks every row (a full scan).", "Multi-column indexes follow the phone-book (leftmost prefix) rule.", "Indexes speed up reads but slow down writes; choose them on purpose."] },
      { t: "task", id: "db4-t", text: "At work: list the indexes on your biggest table (Postgres: <code>\\d table_name</code>; MySQL: <code>SHOW INDEX FROM table_name</code>; MongoDB: <code>db.coll.getIndexes()</code>). Can you guess which query each one is for?" }
    ] },
  { id: "db5", title: "How the database plans a query", sub: "EXPLAIN in plain words", minutes: 12, goal: "Read a query plan and spot the usual slow-query causes.",
    blocks: [
      { t: "story", title: "The database is Google Maps", text: [
        "When you ask Google Maps for a route, it looks at traffic data and picks the fastest road. The database does the same for every query: its <b>planner</b> looks at statistics about your data and picks a plan (scan the table? use an index? which join method?).",
        "<code>EXPLAIN</code> means \"show me the route you'd take\". <code>EXPLAIN ANALYZE</code> means \"actually drive it and tell me how long each part took\".",
        "If the traffic data is old, Maps picks a bad route. If the database's statistics are stale (say, right after loading a million rows), it can pick a bad plan too. Running <code>ANALYZE</code> refreshes them." ] },
      { t: "code", title: "A plan, explained line by line", code: "EXPLAIN ANALYZE\nSELECT * FROM voyages WHERE vessel_id = 42;\n\nSeq Scan on voyages  (rows=2000) (actual time=0.02..95.1 rows=1980)\n  Filter: (vessel_id = 42)\n  Rows Removed by Filter: 998020\n\n-- Seq Scan              → it read the WHOLE table\n-- Rows Removed 998,020  → it threw away almost everything it read\n-- 95 ms                 → slow for 1,980 rows. An index on vessel_id would fix it.", lang: "sql" },
      { t: "match", id: "db5-m1", title: "Plan words → plain English", prompt: "Match each plan step with what it means.", pairs: [
        ["Seq Scan", "Read every row of the table"], ["Index Scan", "Use the index to jump to matches, then fetch the rows"], ["Index Only Scan", "Answer straight from the index, no table visit"],
        ["Nested Loop", "For each row on one side, look up matches on the other"], ["Hash Join", "Build a lookup table from the smaller side, then probe it"], ["Sort", "Order rows in memory because nothing gave them in order"]],
        explain: "These six cover most plans you'll ever read." },
      { t: "scenario", id: "db5-c1", title: "The slow vessel screen", prompt: "The vessel history API takes 2 seconds. EXPLAIN shows <b>Seq Scan on voyages</b> with <b>Rows Removed by Filter: 999,980</b> to return 20 rows. What do you do first?", choices: [
        ["Add an index on the column used in the WHERE clause", true, "The plan says the database read a million rows to keep 20. An index lets it jump to those 20 directly. Check EXPLAIN again afterwards to confirm the Index Scan."],
        ["Ask for a bigger database server", false, "More hardware might shave a little off, but the real problem is reading a million rows to keep 20. Fix the access path first. It's free."],
        ["Load all voyages into Node and filter there", false, "That moves even more data over the network and makes it slower. Let the database filter."],
        ["Add a cache and hope", false, "Caching hides the problem until the cache misses. Fix the query first, then consider caching."]] },
      { t: "scenario", id: "db5-c2", title: "501 queries for one page", prompt: "Your logs show the vessels page runs <b>1 query for the list + 500 queries</b> (one per vessel) to count open jobs. What's the fix?", choices: [
        ["Run the 500 queries in parallel with Promise.all", false, "Faster than one by one, but still 501 round trips hammering the database. The real fix removes the loop."],
        ["Replace the loop with one query: LEFT JOIN + GROUP BY", true, "This is the famous <b>N+1 problem</b>. One query with a JOIN and GROUP BY returns every vessel with its count in a single round trip. ORMs hide this, so watch your SQL logs."],
        ["Add an index on vessels.name", false, "The problem isn't any single query; it's running 501 of them."]] },
      { t: "quiz", id: "db5-x1", q: "EXPLAIN ANALYZE shows <b>estimated rows = 10</b> but <b>actual rows = 500,000</b>. What's the likely cause?", options: ["The query has a typo", "Statistics are stale, so the planner guessed wrong. Run ANALYZE", "The table has too many columns", "The server is out of disk"], answer: 1, explain: "Big gaps between estimated and actual rows mean the planner is working from bad information, and it may have chosen a bad plan because of that." },
      { t: "quiz", id: "db5-x2", q: "Page 5,000 of a list uses <code>OFFSET 100000 LIMIT 20</code> and is slow. Why?", options: ["LIMIT is broken", "The database still reads and throws away 100,000 rows", "OFFSET only works in MongoDB", "20 is too many rows"], answer: 1, explain: "OFFSET skips rows by reading them. \"Keyset\" pagination (WHERE id &lt; last_seen_id) reads only the 20 you need. It's great for mobile infinite scroll." },
      { t: "points", items: ["The planner is like Google Maps; statistics are its traffic data.", "EXPLAIN = the plan; EXPLAIN ANALYZE = the plan with real timings.", "Red flags: Seq Scan on a big table returning few rows, a big estimated vs actual gap, N+1 query loops, deep OFFSET."] },
      { t: "task", id: "db5-t", text: "At work: take the slowest query you know and run EXPLAIN (or EXPLAIN ANALYZE on a test database). Find the most expensive step." }
    ] },
  { id: "db6", title: "MongoDB indexes & ESR", sub: "Equality, Sort, Range", minutes: 11, goal: "Design a MongoDB compound index with the ESR rule.",
    blocks: [
      { t: "story", title: "The well-organised spare-parts store", text: [
        "The store keeps parts on shelves sorted by <b>vessel → status → due date</b>. You're asked: <i>\"vessel 42's OPEN jobs, soonest due first, costing over $5,000\"</i>.",
        "Because shelves are sorted that way, you walk to vessel 42, then to its OPEN section, and the jobs are <b>already in due-date order</b>. You just skip the cheap ones as you go. No re-sorting on the floor!",
        "That's the <b>ESR rule</b> for compound indexes: <b>E</b>quality fields first (exact matches), then the <b>S</b>ort field, then <b>R</b>ange fields (&gt;, &lt;, between)." ] },
      { t: "order", id: "db6-o1", title: "Build the index with ESR", prompt: "Query: <code>db.jobs.find({ status: \"OPEN\", costUsd: { $gt: 5000 } }).sort({ dueDate: 1 })</code>. Put the index fields in the best order.", steps: ["status (Equality: exact match)", "dueDate (Sort)", "costUsd (Range: $gt)"], hint: "Exact matches first. Then whatever you sort by. Ranges go last.", explain: "<code>db.jobs.createIndex({ status: 1, dueDate: 1, costUsd: 1 })</code>. If the range came before the sort field, results would come out in cost order and MongoDB would need an in-memory SORT." },
      { t: "code", title: "Check it with explain()", code: 'db.jobs.find({ status: "OPEN", costUsd: { $gt: 5000 } })\n       .sort({ dueDate: 1 })\n       .explain("executionStats")\n\n// Look for:\n//   IXSCAN            → the index was used (COLLSCAN = scanned everything)\n//   no SORT stage     → the index gave the order for free\n//   totalDocsExamined close to nReturned → little wasted work', lang: "js" },
      { t: "match", id: "db6-m1", title: "explain() words → meaning", prompt: "Match each explain() term to its meaning.", pairs: [
        ["COLLSCAN", "Read every document in the collection"], ["IXSCAN", "Used an index to find matches"], ["SORT stage", "Sorting in memory: the index didn't give the order"],
        ["totalDocsExamined", "How many documents were loaded"], ["nReturned", "How many documents came back"]],
        explain: "Healthy query: IXSCAN, no SORT, and docs examined ≈ docs returned." },
      { t: "quiz", id: "db6-x1", q: "explain() shows <b>totalDocsExamined: 50,000</b> and <b>nReturned: 20</b>. What does that tell you?", options: ["Perfect, nothing to do", "The index isn't selective enough: lots of wasted reads", "The query returned too few results", "MongoDB is broken"], answer: 1, explain: "Reading 50,000 documents to return 20 is a sign the index doesn't match the query well. Revisit the field order (ESR)." },
      { t: "quiz", id: "db6-x2", q: "To make a query <b>covered</b> (answered from the index alone), what do you often forget?", options: ["To add a sort", "To exclude _id in the projection (<code>_id: 0</code>)", "To use $elemMatch", "To restart MongoDB"], answer: 1, explain: "_id is returned by default. If it isn't in the index, MongoDB has to fetch the documents anyway." },
      { t: "quiz", id: "db6-x3", q: "You index an <b>array</b> field like <code>certificates.expires</code>. What happens?", options: ["It fails, since arrays can't be indexed", "MongoDB makes a multikey index with one entry per array element", "Only the first element is indexed", "The array is converted to a string"], answer: 1, explain: "Multikey indexes are automatic. One limit: a compound index can include at most one array field per document." },
      { t: "points", items: ["Same idea as SQL: an index is a sorted list.", "ESR: Equality → Sort → Range.", "explain(\"executionStats\") is your truth-teller: IXSCAN good, COLLSCAN or SORT suspicious."] },
      { t: "task", id: "db6-t", text: "At work: run <code>db.collection.aggregate([{ $indexStats: {} }])</code> on one collection and find an index that is never used." }
    ] },
  { id: "db7", title: "The aggregation pipeline", sub: "MongoDB's conveyor belt", minutes: 14, goal: "Build $match → $group → $sort pipelines and join with $lookup.",
    blocks: [
      { t: "story", title: "A factory conveyor belt", text: [
        "Documents ride a conveyor belt through a row of stations. Station 1 <b>throws out</b> what you don't need ($match). Station 2 <b>sorts things into boxes</b> and counts them ($group). Station 3 <b>lines the boxes up</b> ($sort). Station 4 <b>keeps the top few</b> ($limit).",
        "Each station only sees what the previous station passed on. Put the \"throw out\" station first, and every later station has less work to do." ] },
      { t: "w", w: "mongo", id: "db7-q1", title: "Total cost per vessel", prompt: "Using <code>db.jobs</code>, add up <code>costUsd</code> per <code>vesselId</code> into a field called <code>total</code>, sorted from biggest to smallest.", starter: 'db.jobs.aggregate([\n  { $group: { _id: "$vesselId", total: {  } } },\n  { $sort: {  } }\n])', solution: 'db.jobs.aggregate([\n  { $group: { _id: "$vesselId", total: { $sum: "$costUsd" } } },\n  { $sort: { total: -1 } }\n])', ordered: true, hint: "<code>{ $sum: \"$costUsd\" }</code> adds up the field (note the $ in front of the field name). Sort with <code>-1</code> for biggest first.", why: "This is SQL's <code>SELECT vessel_id, SUM(cost_usd) … GROUP BY vessel_id ORDER BY total DESC</code>." },
      { t: "w", w: "mongo", id: "db7-q2", title: "Open jobs per component", prompt: "Count how many <b>OPEN</b> jobs there are per <code>component</code>. Put the count in a field called <code>count</code>.", starter: 'db.jobs.aggregate([\n  { $match: {  } },\n  { $group: { _id: "$component", count: {  } } }\n])', solution: 'db.jobs.aggregate([\n  { $match: { status: "OPEN" } },\n  { $group: { _id: "$component", count: { $sum: 1 } } }\n])', hint: "Filter first with <code>{ status: \"OPEN\" }</code>. To count, add 1 per document: <code>{ $sum: 1 }</code>.", why: "$match first means the $group stage only handles open jobs, and the $match can use an index." },
      { t: "w", w: "mongo", id: "db7-q3", title: "Join with $lookup", prompt: "For OPEN jobs, show the <code>component</code> and the vessel's name as <code>vessel</code> (no _id). The name lives in <code>vessels</code>.", starter: 'db.jobs.aggregate([\n  { $match: { status: "OPEN" } },\n  { $lookup: { from: "vessels", localField: "vesselId", foreignField: "_id", as: "v" } },\n  { $unwind: "$v" },\n  { $project: {  } }\n])', solution: 'db.jobs.aggregate([\n  { $match: { status: "OPEN" } },\n  { $lookup: { from: "vessels", localField: "vesselId", foreignField: "_id", as: "v" } },\n  { $unwind: "$v" },\n  { $project: { _id: 0, component: 1, vessel: "$v.name" } }\n])', hint: "In $project, <code>vessel: \"$v.name\"</code> creates a new field from the looked-up vessel.", why: "$lookup attaches matching vessels as an array; $unwind turns that one-item array into a plain object you can read from." },
      { t: "order", id: "db7-o1", title: "Top 3 vessels by distance in 2025", prompt: "Put the pipeline stages in the most efficient order.", steps: ["$match: only 2025 voyages", "$group: sum distance per vessel", "$sort: biggest total first", "$limit: keep 3", "$lookup: fetch the 3 vessel names"], hint: "Shrink first, join last: look up names for 3 vessels, not 1,000,000 voyages.", explain: "Filter → shrink → join. Doing $lookup last means 3 lookups instead of one per voyage." },
      { t: "match", id: "db7-m1", title: "SQL ↔ pipeline", prompt: "Match each SQL clause to its pipeline stage.", pairs: [["WHERE", "$match"], ["GROUP BY + SUM", "$group with $sum"], ["ORDER BY", "$sort"], ["LIMIT", "$limit"], ["LEFT JOIN", "$lookup"]], explain: "If you know one, you can quickly learn the other." },
      { t: "quiz", id: "db7-x1", q: "Why put <code>$match</code> at the start of a pipeline?", options: ["It's required by syntax", "It can use an index and shrinks the data for every later stage", "It makes $group work", "It sorts the results"], answer: 1, explain: "Only the first stages can use indexes. After that, everything is processed in memory." },
      { t: "points", items: ["Pipeline = stations on a belt; each sees only the previous output.", "Order matters: filter → shrink → join.", "\"$field\" (with a dollar) means \"the value of that field\"."] },
      { t: "task", id: "db7-t", text: "At work: find a place where Node loads many Mongo documents just to count or sum them, and sketch the pipeline that would do it in the database." }
    ] }
  ] },
/* ======================= UNIT 3 ======================= */
{ id: "u3", title: "Unit 3 · Reliability", name: "Keep data correct", blurb: "Transactions, concurrency, MVCC, replicas.", badge: "Safe Harbour",
  lessons: [
  { id: "db8", title: "Transactions: all or nothing", sub: "When two people click at once", minutes: 13, goal: "Use transactions and avoid the lost update bug.",
    blocks: [
      { t: "story", title: "Moving spare filters between ships", text: [
        "You move 4 filters from Vessel A to Vessel B. That's two steps: <b>remove 4 from A</b>, <b>add 4 to B</b>. If the server crashes between them, 4 filters vanish from the books.",
        "A <b>transaction</b> wraps both steps: either both happen, or neither does. Like a bank transfer, money never disappears halfway.",
        "A second story: two engineers both see <b>1 filter left</b> and click \"Use\" at the same moment. Both apps read 1, both write 0, and two filters were used from a stock of one. That's the <b>lost update</b>, the concurrency bug you'll meet most in real Node code." ] },
      { t: "code", title: "A transaction in SQL", code: "BEGIN;\n  UPDATE spare_stock SET qty = qty - 4 WHERE vessel_id = 10 AND part_code = 'FLT-220';\n  UPDATE spare_stock SET qty = qty + 4 WHERE vessel_id = 27 AND part_code = 'FLT-220';\nCOMMIT;   -- both changes become permanent together\n-- if anything fails before COMMIT: ROLLBACK, and nothing changed", lang: "sql" },
      { t: "match", id: "db8-m1", title: "ACID in plain words", prompt: "The four promises of a transaction. Match each letter with what it means.", pairs: [["Atomicity", "All steps happen, or none do"], ["Consistency", "Rules (constraints) are never broken"], ["Isolation", "Others don't see your half-finished work"], ["Durability", "Once committed, it survives a crash"]], explain: "ACID is what makes databases trustworthy for money, stock, and crew records." },
      { t: "scenario", id: "db8-c1", title: "Fix the lost update", prompt: "Your Node code does: read qty → compute qty - 1 in JavaScript → write it back. Two clicks at once lose a decrement. Best fix?", choices: [
        ["Let the database do the maths: UPDATE … SET qty = qty - 1 WHERE … AND qty >= 1", true, "One atomic statement: the database handles concurrent requests one after another and never goes below zero. If 0 rows were updated, you know it's out of stock. (MongoDB: <code>updateOne({…, qty: {$gte: 1}}, {$inc: {qty: -1}})</code>.)"],
        ["Add a 100 ms sleep before writing", false, "Sleeping makes the race rarer and harder to debug, but doesn't remove it."],
        ["Check the quantity in Node again just before writing", false, "Another request can still sneak in between your check and your write. The check must happen inside the database statement."],
        ["Tell users not to click at the same time", false, "Users (and retries, and mobile apps syncing offline) will always collide eventually."]] },
      { t: "quiz", id: "db8-x1", q: "Transaction A locks row 1 then wants row 2. Transaction B locks row 2 then wants row 1. What happens?", options: ["Both finish normally", "A deadlock: the database kills one so the other can finish", "Both wait forever", "The rows are merged"], answer: 1, explain: "Fix: always lock rows in the same order (e.g. lowest id first), and retry the transaction that was killed." },
      { t: "quiz", id: "db8-x2", q: "A mobile app lets crew edit a form offline for hours, then syncs. How do you stop it overwriting someone else's newer change?", options: ["Lock the row for hours", "Optimistic locking: save a version number and only update if it hasn't changed", "Always let the last save win", "Disable offline mode"], answer: 1, explain: "<code>UPDATE … SET …, version = version + 1 WHERE id = ? AND version = 7</code>. If 0 rows were updated, someone else changed it, so show a conflict to the user." },
      { t: "quiz", id: "db8-x3", q: "In Node with the <code>pg</code> library, why must all statements of one transaction use the same client from <code>pool.connect()</code>?", options: ["It's faster", "A transaction belongs to one connection; pool.query() may use a different connection each time", "pool.query() can't run UPDATE", "It isn't necessary"], answer: 1, explain: "BEGIN on connection 1 and UPDATE on connection 2 means the UPDATE isn't in your transaction at all." },
      { t: "points", items: ["Transaction = all or nothing (BEGIN … COMMIT).", "Lost update: read-then-write in app code. Fix: atomic UPDATE, or a lock, or a version check.", "Deadlocks: lock in a consistent order and retry."] },
      { t: "task", id: "db8-t", text: "At work: search your Node code for a \"read a value, change it in JS, save it back\" pattern. Could two requests race there?" }
    ] },
  { id: "db9", title: "Copies, versions and replicas", sub: "MVCC and replica sets", minutes: 12, goal: "Understand why readers don't wait, and what \"saved\" really means.",
    blocks: [
      { t: "story", title: "Photocopies of the duty roster", text: [
        "When someone updates the roster, PostgreSQL doesn't rub out the old one. It writes a <b>new copy</b> and keeps the old copy for anyone still reading it. Readers never wait for writers. This is <b>MVCC</b> (multi-version concurrency control).",
        "Old copies pile up, so a cleaner called <b>VACUUM</b> throws away the ones nobody needs. If someone leaves a transaction open for hours, the cleaner can't throw anything away and the database gets bloated.",
        "MongoDB keeps several full copies of your data on different servers: a <b>replica set</b>. One <b>primary</b> takes the writes; <b>secondaries</b> copy them. If the primary's server dies, the others vote and promote a secondary." ] },
      { t: "scenario", id: "db9-c1", title: "\"Saved\"… or was it?", prompt: "Your API saves a crew sign-off and returns ✓. One second later, the MongoDB primary crashes. Which write setting makes sure the sign-off isn't lost?", choices: [
        ["w: 1 (only the primary confirms)", false, "If the primary dies before the secondaries copy the write, it can be rolled back. Your ✓ was a lie."],
        ["w: \"majority\" (most servers confirm)", true, "The write is on most members before you get ✓, so it survives the crash. It's the default since MongoDB 5.0. Keep it for crew, payroll and compliance data."],
        ["No write concern at all", false, "Fire-and-forget gives you no guarantee at all."]] },
      { t: "sort", id: "db9-s1", title: "Problem or fine?", prompt: "Sort these situations.", buckets: ["Fine", "A problem"], short: ["Fine", "Problem"], items: [
        ["A report reads a table while another user updates it", 0, "Thanks to MVCC, readers and writers don't block each other."],
        ["A session sitting \"idle in transaction\" for 6 hours", 1, "It blocks VACUUM cleanup for the whole database. Close it!"],
        ["Autovacuum running in the background", 0, "That's the cleaner doing its job."],
        ["w: 1 for crew payroll records", 1, "Important data should use w: \"majority\"."],
        ["Reading from a secondary right after a write and seeing old data", 1, "That's replica lag. Read from the primary right after a write, or use causal consistency."]],
        explain: "Knowing these by sight makes you the person who spots production issues early." },
      { t: "quiz", id: "db9-x1", q: "Why don't readers block writers in PostgreSQL?", options: ["Reads are cached", "Writers create new row versions; readers keep seeing their snapshot", "Reads are disabled during writes", "Writers wait for readers"], answer: 1, explain: "Each transaction sees a consistent snapshot, and new versions don't disturb it." },
      { t: "quiz", id: "db9-x2", q: "What do MongoDB multi-document transactions require?", options: ["Sharding", "A replica set (even a single-node one for development)", "MongoDB Atlas only", "Nothing special"], answer: 1, explain: "That's why the practice dataset starts MongoDB with <code>--replSet rs0</code>." },
      { t: "points", items: ["MVCC: updates make new row versions; VACUUM cleans old ones.", "Long-open transactions are bad for health.", "Replica set = primary + secondaries; w: \"majority\" means safe."] },
      { t: "task", id: "db9-t", text: "At work: ask your team or DBA which write concern and read preference your Mongo connection uses, and why." }
    ] }
  ] },
/* ======================= UNIT 4 ======================= */
{ id: "u4", title: "Unit 4 · Architecture", name: "Design like a lead", blurb: "Choosing databases, scaling, and staying safe in production.", badge: "Captain's Chair",
  lessons: [
  { id: "db10", title: "SQL or MongoDB?", sub: "Picking the right tool", minutes: 11, goal: "Choose a database for a module and explain why.",
    blocks: [
      { t: "story", title: "Strict forms vs flexible folders", text: [
        "SQL databases are like an office with <b>strict printed forms</b>: every form has the same boxes, and the office checks every rule (\"amount must be a number\", \"vessel must exist\"). Great for money, approvals and anything with lots of relationships.",
        "MongoDB is like <b>flexible folders</b>: each folder can hold different papers, nested any way you like. Great when shapes vary (inspection checklists that change per vessel type) or when you always read one thing as a whole.",
        "Neither is better. Experts can explain <i>why</i> one fits a module better." ] },
      { t: "sort", id: "db10-s1", title: "Pick the database", prompt: "For each fleet-management module, which fits better?", buckets: ["SQL (Postgres / MySQL)", "MongoDB"], short: ["SQL", "MongoDB"], items: [
        ["Crew payroll and wage accounts", 0, "Money, strict rules, audits and lots of joins: SQL."],
        ["Inspection checklists whose questions change per vessel type", 1, "Varying shapes, read and written as one unit: documents."],
        ["Purchase orders → approvals → invoices", 0, "A multi-step workflow with relationships and finance reports: SQL."],
        ["Engine sensor readings every minute", 1, "High-volume, append-only time data: a MongoDB time-series collection (Postgres with partitions works too)."],
        ["Financial ledger", 0, "ACID, constraints and auditability: SQL all the way."],
        ["Vessel-type-specific custom attributes", 1, "Different attributes per type fit documents (or a Postgres JSONB column)."]],
        explain: "Notice the pattern: <b>strict rules and relationships → SQL; varying shapes and read-as-a-whole → documents.</b>" },
      { t: "table", title: "MongoDB design patterns (cheat sheet)", head: ["Pattern", "Idea", "Fleet example"], rows: [
        ["Extended reference", "Copy a few frequently read fields from another document", "Vessel name on each crew assignment"],
        ["Subset", "Embed only the recent or most used items", "Last 5 inspections on the vessel"],
        ["Bucket", "Group many small items into one document", "One doc per vessel per hour of sensor readings"],
        ["Computed", "Pre-calculate totals when writing", "totalUsd stored on a purchase order"]] },
      { t: "quiz", id: "db10-x1", q: "How should you store money amounts?", options: ["float / double", "NUMERIC in SQL, Decimal128 in MongoDB", "As text like \"$10\"", "As an integer number of dollars"], answer: 1, explain: "Floating point can't represent 0.1 exactly, so pennies drift. Use exact decimal types (or integer cents)." },
      { t: "quiz", id: "db10-x2", q: "Postgres can store flexible JSON with an index. What's that column type?", options: ["TEXT", "JSONB", "BLOB", "VARCHAR(MAX)"], answer: 1, explain: "JSONB plus a GIN index gives you document-style flexibility inside SQL. Handy for the occasional variable field." },
      { t: "quiz", id: "db10-x3", q: "You copied the vessel name into 50,000 assignment documents. The vessel is renamed. What now?", options: ["Nothing, it updates automatically", "Update the copies too (or accept they're a historical snapshot)", "Delete the vessel", "Switch to SQL"], answer: 1, explain: "Every copy is a promise to keep it in sync. Copy fields that rarely change." },
      { t: "points", items: ["SQL: strict rules, relationships, reporting. Mongo: varying shapes, read-as-a-whole.", "Know the patterns' names: extended reference, subset, bucket, computed.", "Money: exact decimals only."] },
      { t: "task", id: "db10-t", text: "At work: list your team's modules and which database each uses. For one, write two sentences on why that choice fits (or doesn't)." }
    ] },
  { id: "db11", title: "Growing big", sub: "Pools, replicas, partitions, shards", minutes: 12, goal: "Know the scaling tools and the order to use them in.",
    blocks: [
      { t: "story", title: "Running a busy restaurant", text: [
        "<b>Connection pool:</b> a fixed team of waiters who serve customer after customer. You don't hire a new waiter per customer, because hiring (opening a connection) is slow.",
        "<b>Read replicas:</b> extra staff at the information desk who only answer questions (reads) from a copy of the menu, so the head chef (the primary) can focus on orders (writes).",
        "<b>Partitioning:</b> splitting the storeroom into one shelf per month, so you find this month's stock fast and can clear out a whole old month at once.",
        "<b>Sharding:</b> opening branches in different cities, each serving its own customers. It's powerful but complex, so you do it last." ] },
      { t: "order", id: "db11-o1", title: "The scaling ladder", prompt: "Put these in the order you should try them (cheapest and simplest first).", steps: ["Fix slow queries and add the right indexes", "Bigger server (more RAM)", "Cache hot results (e.g. Redis)", "Read replicas for read-heavy load", "Partition huge tables", "Shard across servers"], hint: "Free fixes first; complex architecture last.", explain: "Most business apps, even large ERPs, live happily on the first four steps." },
      { t: "match", id: "db11-m1", title: "Problem → tool", prompt: "Match each symptom to the tool that fixes it.", pairs: [["\"too many clients\" errors", "Connection pool / PgBouncer"], ["Reports slow down the main database", "Read replica"], ["Deleting last year's data takes hours", "Partitioning by month"], ["One server can't handle all the writes", "Sharding"], ["The same dashboard query runs 1,000×/minute", "Caching"]], explain: "Matching symptoms to tools is exactly what senior engineers do in design reviews." },
      { t: "quiz", id: "db11-x1", q: "8 Node instances each have a pool of max 20. Postgres allows 100 connections. What happens under load?", options: ["Works fine", "Up to 160 connections are attempted → \"too many clients\" errors", "Postgres adds more connections automatically", "Each instance waits its turn politely"], answer: 1, explain: "Pools are per process. Total = instances × pool size. Lower the pool size or use PgBouncer." },
      { t: "quiz", id: "db11-x2", q: "Why is <code>{ timestamp: 1 }</code> a bad MongoDB shard key for sensor data?", options: ["Timestamps can't be indexed", "Always-increasing values send every new write to the same shard (a hot spot)", "It's too small", "Shard keys must be strings"], answer: 1, explain: "Better: <code>{ vesselId: 1, timestamp: 1 }</code>, which spreads writes across vessels and keeps each vessel's queries on one shard." },
      { t: "quiz", id: "db11-x3", q: "A user saves, the page reloads, and the old value shows for a second. Reads go to replicas. Why?", options: ["A bug in the UI framework", "Replica lag: the replica hasn't received the write yet", "The save failed", "The browser cache"], answer: 1, explain: "Fix: read from the primary right after a write (or use MongoDB causal consistency)." },
      { t: "points", items: ["Pool = reuse connections; size it for ALL instances together.", "Replicas scale reads; shards scale writes and size.", "Climb the scaling ladder from the bottom."] },
      { t: "task", id: "db11-t", text: "At work: count your Node instances × pool size and compare with the database's max connections." }
    ] },
  { id: "db12", title: "Backups and staying safe", sub: "Operations basics", minutes: 11, goal: "Know how to recover from mistakes and change schemas safely.",
    blocks: [
      { t: "story", title: "Insurance you hope you never use", text: [
        "A backup is insurance. But a backup you've <b>never restored</b> is just a hope. Teams discover broken backups on the worst day of the year.",
        "Two numbers decide your plan: <b>RPO</b> (how much data can we afford to lose? 5 minutes? a day?) and <b>RTO</b> (how long can we be down? 1 hour?).",
        "Nightly dumps give a day's worth of RPO. <b>Point-in-time recovery</b> (a base backup + the database's change log) lets you rewind to any second, like \"14:31:59, just before someone ran a bad DELETE\"." ] },
      { t: "scenario", id: "db12-c1", title: "The DELETE without WHERE", prompt: "At 14:32 someone ran <code>DELETE FROM maintenance_jobs</code> on production. No WHERE clause. Every job is gone. What's the best recovery?", choices: [
        ["Restore last night's dump", false, "It works, but everything entered since last night is lost. Use it only if nothing better exists."],
        ["Point-in-time recovery to 14:31:59", true, "Restore the base backup and replay the change log up to just before the mistake. You lose seconds, not a day. Practise this before you need it!"],
        ["Ask every ship to re-enter their jobs", false, "Slow, error-prone, and embarrassing."],
        ["Hope the ORM has an undo button", false, "It doesn't."]] },
      { t: "sort", id: "db12-s1", title: "Safe or risky change?", prompt: "Sort these production schema changes.", buckets: ["Safe", "Risky"], short: ["Safe", "Risky"], items: [
        ["CREATE INDEX CONCURRENTLY on a busy table", 0, "CONCURRENTLY builds the index without blocking writes."],
        ["A plain CREATE INDEX on a huge, busy table", 1, "It blocks writes while it builds, which can mean minutes of downtime."],
        ["Renaming a column the mobile apps use, in one release", 1, "Old app versions in the field break immediately. Use expand → migrate → contract."],
        ["Adding a new nullable column", 0, "It's instant and nothing breaks."],
        ["Add new column → write both → switch reads → drop old later", 0, "That's the expand → migrate → contract pattern: zero downtime."],
        ["Running an UPDATE on 10M rows in one statement at noon", 1, "It causes long locks and huge transactions. Batch it, off-peak."]],
        explain: "Safe migrations matter extra for fleet products, because mobile apps on ships may run old versions for months." },
      { t: "quiz", id: "db12-x1", q: "What does RPO mean?", options: ["How long recovery takes", "How much data you can afford to lose", "How many replicas you have", "The backup file format"], answer: 1, explain: "Recovery Point Objective. RTO (Recovery Time Objective) is how long you can be down." },
      { t: "quiz", id: "db12-x2", q: "An index shows <code>idx_scan = 0</code> after months. What should you do?", options: ["Drop it immediately", "Check over a full business cycle (month-end reports too), then consider dropping it", "Add another index next to it", "Nothing; unused indexes are free"], answer: 1, explain: "Unused indexes slow down every write, but make sure a rare report doesn't need it first." },
      { t: "points", items: ["Test your restores, not just your backups.", "Know your RPO and RTO.", "Point-in-time recovery turns disasters into small hiccups.", "Change schemas in safe steps: expand → migrate → contract."] },
      { t: "task", id: "db12-t", text: "Do a restore drill locally: pg_dump your practice database, restore it into a new database, and compare row counts." }
    ] }
  ] },
/* ======================= UNIT 5 ======================= */
{ id: "u5", title: "Unit 5 · Real-world mastery", name: "Use it at work", blurb: "Write and design data, use it from Node, avoid the classic traps, practise on 1M rows.", badge: "Master Mariner",
  lessons: [
  { id: "db13", title: "Writing data safely", sub: "INSERT, UPDATE, DELETE, upsert", minutes: 14, goal: "Change data confidently, without ever running the scary UPDATE-without-WHERE.",
    blocks: [
      { t: "story", title: "Writing in the logbook with a pen", text: [
        "Reading the logbook is harmless. <b>Writing</b> in it is permanent: a wrong line can't be erased, only corrected. Good officers check twice before they write.",
        "Databases have three writing tools: <code>INSERT</code> adds new rows, <code>UPDATE</code> changes existing rows, <code>DELETE</code> removes rows. <code>UPDATE</code> and <code>DELETE</code> use the same <code>WHERE</code> you already know. <b>Forget the WHERE and they hit every row in the table.</b>",
        "The professional habit: <b>run the WHERE as a SELECT first</b>, check the row count, then write." ] },
      { t: "w", w: "sql", id: "db13-q1", mode: "write", title: "Add a new vessel", prompt: "Insert vessel <b>id 9</b>: name <code>MV Indus</code>, imo <code>9000009</code>, vessel_type <code>Tanker</code>, flag <code>IN</code>, built_year <code>2024</code>. Always list the columns.", starter: "INSERT INTO vessels (id, name, imo, vessel_type, flag, built_year)\nVALUES (...);", solution: "INSERT INTO vessels (id, name, imo, vessel_type, flag, built_year)\nVALUES (9, 'MV Indus', '9000009', 'Tanker', 'IN', 2024);", check: "SELECT id, name, imo, vessel_type, flag, built_year FROM vessels WHERE id = 9", hint: "Values go in the same order as the column list. Text in single quotes, numbers without.", why: "Listing the columns protects you when someone adds a column to the table later." },
      { t: "w", w: "sql", id: "db13-q2", mode: "write", title: "Close a job", prompt: "Job <b>8</b> (the overdue boiler job) was finished today. Set its <code>status</code> to <code>'DONE'</code> and its <code>done_date</code> to <code>'2026-12-03'</code>. Change only that job.", starter: "UPDATE maintenance_jobs\nSET ...\nWHERE ...;", solution: "UPDATE maintenance_jobs\nSET status = 'DONE', done_date = '2026-12-03'\nWHERE id = 8;", check: "SELECT id, status, done_date FROM maintenance_jobs WHERE status = 'DONE' ORDER BY id", ordered: true, hint: "Two columns in one SET, separated by a comma. WHERE id = 8 keeps it to one row.", why: "The checker lists every DONE job. Forget the WHERE and all 14 jobs would show up as DONE." },
      { t: "w", w: "sql", id: "db13-q3", mode: "write", title: "Careful clean-up", prompt: "Delete only jobs that are <b>DONE</b> <i>and</i> have a <code>due_date</code> <b>before 2025-03-01</b>. Tip: try the WHERE as a SELECT in your head first. Exactly one job matches.", starter: "DELETE FROM maintenance_jobs\nWHERE ...;", solution: "DELETE FROM maintenance_jobs\nWHERE status = 'DONE' AND due_date < '2025-03-01';", check: "SELECT id FROM maintenance_jobs ORDER BY id", ordered: true, hint: "Job 1 is due exactly on 2025-03-01, and \"before\" means <code>&lt;</code>, not <code>&lt;=</code>. Only job 12 should go.", why: "Boundaries matter: <code>&lt;</code> vs <code>&lt;=</code> is the difference between deleting one job or two." },
      { t: "w", w: "mongo", id: "db13-q4", mode: "write", title: "MongoDB: add a certificate", prompt: "MV Everest (<code>_id: 5</code>) has no certificates. Push <code>{ name: \"IOPP\", expires: \"2027-12-01\" }</code> into its <code>certificates</code> array.", starter: "db.vessels.updateOne(\n  { _id: 5 },\n  {  }\n)", solution: "db.vessels.updateOne(\n  { _id: 5 },\n  { $push: { certificates: { name: \"IOPP\", expires: \"2027-12-01\" } } }\n)", check: "db.vessels.find({ _id: 5 }, { _id: 0, name: 1, certificates: 1 })", hint: "<code>$push</code> adds one item to an array: <code>{ $push: { certificates: { … } } }</code>.", why: "Without an operator like $push or $set, an update would try to replace the whole document. This playground refuses that, and real MongoDB refuses it too in updateOne." },
      { t: "w", w: "mongo", id: "db13-q5", mode: "write", title: "MongoDB: update many", prompt: "Mark every <b>OPEN</b> job on vessel <b>6</b> as <code>\"IN_PROGRESS\"</code>.", starter: "db.jobs.updateMany(\n  {  },\n  {  }\n)", solution: "db.jobs.updateMany(\n  { vesselId: 6, status: \"OPEN\" },\n  { $set: { status: \"IN_PROGRESS\" } }\n)", check: "db.jobs.find({ vesselId: 6 }, { _id: 1, status: 1 })", hint: "Filter on both fields, then <code>$set</code> the new status.", why: "updateOne changes the first match only; updateMany changes all matches. Pick on purpose." },
      { t: "code", title: "Upsert: insert, or update if it already exists", code: "-- PostgreSQL\nINSERT INTO spare_stock (vessel_id, part_code, qty)\nVALUES (27, 'FLT-220', 4)\nON CONFLICT (vessel_id, part_code)\nDO UPDATE SET qty = spare_stock.qty + EXCLUDED.qty;\n\n-- MySQL\nINSERT INTO spare_stock (vessel_id, part_code, qty) VALUES (27, 'FLT-220', 4)\nON DUPLICATE KEY UPDATE qty = qty + VALUES(qty);\n\n// MongoDB\ndb.stock.updateOne(\n  { vesselId: 27, partCode: \"FLT-220\" },\n  { $inc: { qty: 4 } },\n  { upsert: true }\n)", lang: "sql + js", note: "Upserts need a unique key (or unique index) to know what \"already exists\" means. Try the Postgres one in the local lab (experiment 12)." },
      { t: "scenario", id: "db13-c1", title: "Production fix-up", prompt: "Support asks you to fix 40 wrong <code>flag</code> values directly in the production database. What's the safest way?", choices: [
        ["Type the UPDATE carefully and press Enter", false, "Even careful people mistype a WHERE. There's no undo."],
        ["BEGIN; run the WHERE as a SELECT and count the rows; run the UPDATE; check it says 40 rows; then COMMIT (or ROLLBACK)", true, "The transaction is your undo button, and the SELECT proves you're touching exactly the rows you think. Better still: write it as a reviewed migration script."],
        ["Export the table to Excel, fix it there, and import it back", false, "Slow, risky, and it can overwrite changes other people made meanwhile."]] },
      { t: "quiz", id: "db13-x1", q: "What happens with <code>DELETE FROM maintenance_jobs;</code> (no WHERE)?", options: ["Nothing; WHERE is required", "Every row in the table is deleted", "Only the first row is deleted", "The table itself is dropped"], answer: 1, explain: "No WHERE means \"all rows\". Some teams enable safe-update settings (e.g. MySQL's sql_safe_updates) to block this." },
      { t: "quiz", id: "db13-x2", q: "What does <code>RETURNING id, qty</code> do at the end of a Postgres UPDATE?", options: ["Undoes the update", "Returns the changed rows, so you don't need a second SELECT", "Sorts the rows", "Only works in MongoDB"], answer: 1, explain: "Handy in Node: one round trip gives you the new values." },
      { t: "points", items: ["INSERT adds, UPDATE changes, DELETE removes. WHERE decides which rows.", "Run the WHERE as a SELECT first; use a transaction as your undo button.", "MongoDB: updateOne/updateMany with operators ($set, $inc, $push, $pull)."] },
      { t: "task", id: "db13-t", text: "In the local lab (Unit 5, lesson 6), run experiment 11 with and without \"Keep changes\" and watch the rollback protect you." }
    ] },
  { id: "db14", title: "Designing tables", sub: "Types, constraints, safe changes", minutes: 13, goal: "Turn a user story into a solid table, and change it safely later.",
    blocks: [
      { t: "story", title: "Designing a new form", text: [
        "A new story arrives: <i>\"Track each vessel's certificates: type, number, issue date, expiry date, and the issuing authority.\"</i>",
        "Designing a table is like designing a paper form. What boxes does it need (<b>columns</b>)? What can go in each box (<b>types</b>)? Which boxes are mandatory, unique, or must point to something real (<b>constraints</b>)?",
        "Good choices here prevent bad data forever. Bad choices mean years of clean-up scripts." ] },
      { t: "match", id: "db14-m1", title: "Pick the right type", prompt: "Match each column to the best PostgreSQL type.", pairs: [["Row ID", "BIGINT GENERATED ALWAYS AS IDENTITY (or UUID)"], ["Vessel name", "TEXT"], ["Repair cost", "NUMERIC(12,2)"], ["Departure moment", "TIMESTAMPTZ"], ["Certificate expiry day", "DATE"], ["Is the certificate active?", "BOOLEAN"]], explain: "Money: NUMERIC, never float. Moments in time: TIMESTAMPTZ (stored in UTC). A calendar day: DATE." },
      { t: "match", id: "db14-m2", title: "Which constraint enforces it?", prompt: "Match each business rule to the constraint that guarantees it.", pairs: [["Every certificate must belong to a real vessel", "FOREIGN KEY"], ["Two certificates can't share a number", "UNIQUE"], ["Expiry date must always be filled in", "NOT NULL"], ["Expiry must be after issue date", "CHECK"], ["Each row has one unique ID", "PRIMARY KEY"]], explain: "Constraints are rules the database enforces for every app and every script. No bug can sneak past them." },
      { t: "code", title: "The result", code: "CREATE TABLE certificates (\n  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  vessel_id     INT  NOT NULL REFERENCES vessels(id),\n  cert_type     TEXT NOT NULL CHECK (cert_type IN ('IOPP', 'Safety Construction', 'Load Line', 'ISM')),\n  cert_number   TEXT NOT NULL UNIQUE,\n  issued_on     DATE NOT NULL,\n  expires_on    DATE NOT NULL,\n  authority     TEXT NOT NULL,\n  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),\n  CHECK (expires_on > issued_on)\n);\n\n-- Foreign keys are not indexed automatically in Postgres: add one for lookups by vessel\nCREATE INDEX idx_certificates_vessel ON certificates (vessel_id, expires_on);", lang: "sql", note: "Try it in your local fleet database with <code>psql fleet</code>, then insert a certificate that breaks each rule and read the error messages." },
      { t: "order", id: "db14-o1", title: "Add a required column without downtime", prompt: "You must add a mandatory <code>authority</code> column to a big, busy table that old app versions still write to. Put the safe steps in order.", steps: ["Add the column as nullable (instant, nothing breaks)", "Release code that always fills it in", "Backfill old rows in small batches", "Add the NOT NULL constraint once every row has a value", "Clean up any temporary fallback code"], hint: "Never ask the database to enforce a rule that existing rows or old app versions would break.", explain: "This is expand → migrate → contract. It matters extra for fleet products, where mobile apps on ships may run old versions for months." },
      { t: "scenario", id: "db14-c1", title: "Free text or a list?", prompt: "The certificate <code>cert_type</code> must be one of about 15 official types, and the list changes once or twice a year. How do you store it?", choices: [
        ["Free text, and trust the UI to send the right values", false, "Typos and variations (\"IOPP\", \"iopp\", \"I.O.P.P.\") will appear within a week, and reports will break."],
        ["A small lookup table (certificate_types) plus a foreign key", true, "The database guarantees only valid types, adding a type is an INSERT rather than a code change, and you can store extra info per type (description, validity years)."],
        ["One boolean column per type", false, "15 columns that are mostly false, and a schema change every time a type is added."]] },
      { t: "quiz", id: "db14-x1", q: "Why TIMESTAMPTZ instead of TIMESTAMP for a departure time?", options: ["It's shorter", "It stores an exact moment (UTC), so ships in different time zones compare correctly", "It allows NULL", "It's faster to type"], answer: 1, explain: "TIMESTAMP without time zone is just a wall-clock reading. \"10:00\" in Mumbai and \"10:00\" in Rotterdam are different moments." },
      { t: "quiz", id: "db14-x2", q: "In PostgreSQL, does a FOREIGN KEY automatically create an index on the referencing column?", options: ["Yes, always", "No; add one yourself if you look rows up or join by it", "Only for UNIQUE columns", "Only in MongoDB"], answer: 1, explain: "Primary keys and UNIQUE get indexes automatically; foreign key columns don't. Missing FK indexes are a classic cause of slow joins and slow deletes." },
      { t: "points", items: ["Types: NUMERIC for money, TIMESTAMPTZ for moments, DATE for days, TEXT for text.", "Constraints turn business rules into guarantees.", "Change big tables with expand → migrate → contract."] },
      { t: "task", id: "db14-t", text: "Create the certificates table in your local fleet database and try to insert one row that breaks each constraint." }
    ] },
  { id: "db15", title: "Databases from Node.js", sub: "Drivers, pools, ORMs, migrations", minutes: 14, goal: "Use PostgreSQL, MySQL and MongoDB correctly from Node code.",
    blocks: [
      { t: "story", title: "The radio room", text: [
        "Your Node app talks to the database through a <b>driver</b>, like a ship talks to shore through the radio room. There are only a few radio operators (a <b>connection pool</b>), each message goes out in a standard format (<b>parameters</b>, never glued strings), and some conversations must stay on one channel from start to end (<b>transactions</b>).",
        "Get these three right and most production database bugs in Node simply never happen." ] },
      { t: "code", title: "PostgreSQL with pg: the right way", code: "// db.js: ONE pool per process, created at startup\nconst { Pool } = require(\"pg\");\nconst pool = new Pool({ max: 10 });\nmodule.exports = pool;\n\n// Parameters: values travel separately from the SQL text\nconst { rows } = await pool.query(\n  \"SELECT id, name FROM vessels WHERE flag = $1 AND built_year >= $2\",\n  [flag, year]\n);\n\n// Transaction: all statements on ONE client from pool.connect()\nconst client = await pool.connect();\ntry {\n  await client.query(\"BEGIN\");\n  await client.query(\"UPDATE spare_stock SET qty = qty - $1 WHERE vessel_id = $2 AND part_code = $3\", [4, 10, \"FLT-220\"]);\n  await client.query(\"UPDATE spare_stock SET qty = qty + $1 WHERE vessel_id = $2 AND part_code = $3\", [4, 27, \"FLT-220\"]);\n  await client.query(\"COMMIT\");\n} catch (e) {\n  await client.query(\"ROLLBACK\");\n  throw e;\n} finally {\n  client.release();   // always give the connection back\n}", lang: "js" },
      { t: "code", title: "MySQL and MongoDB, same ideas", code: "// MySQL (mysql2): placeholders are ?\nconst [rows] = await pool.execute(\"SELECT id, name FROM vessels WHERE flag = ?\", [flag]);\n\n// MongoDB: ONE MongoClient per process, reuse it\nconst { MongoClient } = require(\"mongodb\");\nconst client = new MongoClient(process.env.MONGO_URL);\nawait client.connect();\nconst jobs = client.db(\"fleet\").collection(\"jobs\");\nconst open = await jobs.find({ status: \"OPEN\", vesselId: Number(req.params.id) }).limit(50).toArray();", lang: "js", note: "Notice <code>Number(req.params.id)</code>: never put raw request objects into a Mongo filter (see the security lesson)." },
      { t: "w", w: "nodespot", id: "db15-sp", title: "Code review: spot the database bugs", prompt: "This Express handler \"works\" in testing. Click every line a senior reviewer would flag." },
      { t: "table", title: "ORMs and query builders: which one when?", head: ["Tool", "Good at", "Watch out for"], rows: [
        ["Raw driver (<code>pg</code>, <code>mysql2</code>, <code>mongodb</code>)", "Full control, fastest, nothing hidden", "Mapping rows to objects by hand"],
        ["Query builder (Knex, Kysely)", "Composable SQL in JS, migrations built in", "Still need to know SQL well"],
        ["ORM (Prisma, TypeORM, Sequelize)", "Typed models, relations, quick CRUD", "Hidden N+1 queries and heavy generated SQL: turn on query logging"],
        ["ODM (Mongoose)", "Schemas and validation for MongoDB", "Slower than the raw driver for big reads (use <code>.lean()</code>)"]] },
      { t: "text", title: "Migrations: schema changes as code", text: ["Never change a shared database by hand. Write each change as a numbered <b>migration</b> file that lives in git, gets reviewed in a PR, and runs the same way on every environment. Tools: Prisma Migrate, Knex migrations, node-pg-migrate, TypeORM migrations, and migrate-mongo for MongoDB."], code: "migrations/\n  20261201_create_certificates.sql\n  20261203_add_authority_nullable.sql\n  20261210_backfill_authority.sql\n  20261217_authority_not_null.sql", lang: "text" },
      { t: "quiz", id: "db15-x1", q: "Why must BEGIN, the UPDATEs and COMMIT use the same <code>client</code> from <code>pool.connect()</code>?", options: ["It's faster", "A transaction lives on one connection; pool.query() may pick a different one each time", "pool.query() can't run UPDATE", "It doesn't matter"], answer: 1, explain: "With pool.query, BEGIN might run on connection 1 and your UPDATE on connection 2, outside the transaction." },
      { t: "quiz", id: "db15-x2", q: "Your Prisma page suddenly runs 300 queries per request. Most likely cause?", options: ["The database is slow", "An N+1 pattern: loading a relation inside a loop", "Too many indexes", "Prisma is broken"], answer: 1, explain: "Turn on query logging and look for the same query repeated with different IDs. Fix it with include/joins or one IN (...) query." },
      { t: "points", items: ["One pool (or one MongoClient) per process, created at startup.", "Always parameters: $1 (pg), ? (mysql2), typed values (Mongo).", "Transactions: one client, try/COMMIT, catch/ROLLBACK, finally/release.", "Schema changes are migrations in git, reviewed like code."] },
      { t: "task", id: "db15-t", text: "At work: find one place that builds SQL with string concatenation or template literals, and rewrite it with parameters." }
    ] },
  { id: "db16", title: "Dates, NULLs and other traps", sub: "The bugs everyone hits once", minutes: 12, goal: "Handle time zones and NULLs correctly.",
    blocks: [
      { t: "story", title: "The ship that arrived before it left", text: [
        "A vessel leaves Shanghai at 23:00 local time and arrives in Honolulu \"the previous day\", because it crossed the date line. If you store local wall-clock times without the time zone, your reports will say the voyage took a negative number of hours.",
        "The fix sailors and databases agree on: <b>store every moment in UTC</b> (TIMESTAMPTZ), and only convert to local time for display, using the vessel's or user's time zone.",
        "The second trap is <b>NULL</b>, which means \"unknown\". Unknown is not zero and not an empty string, and it doesn't equal anything, not even another NULL." ] },
      { t: "w", w: "sql", id: "db16-q1", title: "Who is onboard right now?", prompt: "A contract with no <code>sign_off</code> means the person is still onboard. List each onboard crew member's <code>full_name</code> and their vessel's <code>name</code>.", starter: "SELECT c.full_name, v.name\nFROM assignments a\nJOIN crew c ON c.id = a.crew_id\nJOIN vessels v ON v.id = a.vessel_id\nWHERE ...;", solution: "SELECT c.full_name, v.name\nFROM assignments a\nJOIN crew c ON c.id = a.crew_id\nJOIN vessels v ON v.id = a.vessel_id\nWHERE a.sign_off IS NULL;", hint: "<code>= NULL</code> never matches anything. Use <code>IS NULL</code>.", why: "<code>sign_off = NULL</code> is \"unknown\" for every row, so it returns nothing, without any error. That's why this bug survives testing." },
      { t: "w", w: "sql", id: "db16-q2", title: "Overdue jobs on 3 Dec 2026", prompt: "List <code>id</code>, <code>component</code> and <code>due_date</code> of jobs that are <b>not DONE</b> and were due <b>before 2026-12-03</b>.", starter: "SELECT id, component, due_date\nFROM maintenance_jobs\nWHERE ...;", solution: "SELECT id, component, due_date\nFROM maintenance_jobs\nWHERE status <> 'DONE' AND due_date < '2026-12-03';", hint: "Two conditions joined with AND. \"Not DONE\" is <code>status &lt;&gt; 'DONE'</code>.", why: "You should get 4 jobs (4, 6, 8, 11). In real code, use <code>CURRENT_DATE</code> instead of a typed date." },
      { t: "w", w: "sql", id: "db16-q3", title: "Show a friendly value instead of NULL", prompt: "For vessel 1's jobs, show <code>id</code>, <code>component</code>, and <code>done_date</code>, but display <code>'not done'</code> when done_date is NULL. Call that column <code>done</code>.", starter: "SELECT id, component, ... AS done\nFROM maintenance_jobs\nWHERE vessel_id = 1;", solution: "SELECT id, component, COALESCE(done_date, 'not done') AS done\nFROM maintenance_jobs\nWHERE vessel_id = 1;", hint: "<code>COALESCE(a, b)</code> returns the first value that isn't NULL.", why: "COALESCE is the everyday NULL tool: default values, fallbacks, and \"show 0 instead of NULL\" in reports. In real PostgreSQL, done_date is a DATE, so write <code>COALESCE(done_date::text, 'not done')</code> (both values must be the same type)." },
      { t: "quiz", id: "db16-x1", q: "What does <code>SELECT NULL = NULL</code> return?", options: ["true", "false", "NULL (unknown)", "An error"], answer: 2, explain: "Comparing with unknown gives unknown. Use IS NULL / IS NOT NULL, or IS DISTINCT FROM in Postgres." },
      { t: "quiz", id: "db16-x2", q: "<code>WHERE vessel_id NOT IN (SELECT vessel_id FROM voyages)</code> returns no rows at all, even though some vessels have no voyages. Why?", options: ["NOT IN is not supported", "One of the subquery's values is NULL, which makes every NOT IN comparison unknown", "The subquery is too big", "Vessels need an index"], answer: 1, explain: "A single NULL in the list poisons NOT IN. Use NOT EXISTS instead. It's NULL-safe." },
      { t: "scenario", id: "db16-c1", title: "Storing noon reports", prompt: "Vessels send a noon report every day at local noon, from all over the world. How do you store the report time?", choices: [
        ["As a local TIMESTAMP, exactly as the ship's clock shows it", false, "Reports from different time zones can't be compared or sorted correctly, and the date line creates impossible timelines."],
        ["As TIMESTAMPTZ (UTC), plus the vessel's time zone in a separate column for display", true, "UTC gives one consistent timeline; the stored zone lets you show \"12:00 local\" to the crew and correct UTC times to the office."],
        ["As a text string like \"03/12 noon\"", false, "Impossible to sort, filter or calculate with."]] },
      { t: "points", items: ["Store moments as TIMESTAMPTZ (UTC); convert to local time only for display.", "NULL = unknown: use IS NULL, COALESCE, and NOT EXISTS (not NOT IN).", "In JavaScript, send dates as ISO strings with Z or an offset, never as local strings."] },
      { t: "task", id: "db16-t", text: "At work: check one table with date columns. Are they TIMESTAMP or TIMESTAMPTZ? Could ships in different time zones cause wrong results?" }
    ] },
  { id: "db17", title: "Database security essentials", sub: "Least privilege, secrets, injection", minutes: 11, goal: "Lock down who and what can touch your data.",
    blocks: [
      { t: "story", title: "Keys to the engine room", text: [
        "On a ship, not everyone gets keys to the engine room. The cook doesn't need them, and visitors certainly don't. Each person gets exactly the keys their job needs: <b>least privilege</b>.",
        "Databases work the same way. Your app shouldn't connect as the all-powerful admin user, reports should use a read-only user, and passwords must never live in git. For hands-on hacking labs (SQL and NoSQL injection, IDOR), see the <b>Secure Dev Academy</b> course in your upskill folder." ] },
      { t: "code", title: "Separate users with only the rights they need", code: "-- The app can read and write data, but can't drop tables or create users\nCREATE ROLE fleet_app LOGIN PASSWORD '...from a secret store...';\nGRANT CONNECT ON DATABASE fleet TO fleet_app;\nGRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO fleet_app;\nGRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO fleet_app;\n\n-- Reports and BI tools: read-only\nCREATE ROLE fleet_report LOGIN PASSWORD '...';\nGRANT CONNECT ON DATABASE fleet TO fleet_report;\nGRANT SELECT ON ALL TABLES IN SCHEMA public TO fleet_report;\n\n-- Migrations run as a separate owner role, from CI, not from the app", lang: "sql" },
      { t: "sort", id: "db17-s1", title: "Safe or risky?", prompt: "Sort these real-world setups.", buckets: ["Safe", "Risky"], short: ["Safe", "Risky"], items: [
        ["Connection string with password committed to git", 1, "Anyone with repo access (and every fork and backup) now has your database. Use environment variables or a secret store."],
        ["App connects as the postgres superuser", 1, "One injection bug and the attacker can drop tables or read everything."],
        ["Read-only user for the BI dashboard", 0, "Least privilege: reports can't change data even by accident."],
        ["Parameterized queries everywhere", 0, "The single most effective defence against SQL injection."],
        ["TLS between the app and a cloud database", 0, "Encrypts data in transit."],
        ["Mongo filter built straight from req.body", 1, "An attacker can send <code>{ \"$ne\": null }</code> and match everything (NoSQL injection). Validate types first."],
        ["Sharing one DB password with the whole team in chat", 1, "Give people individual accounts; rotate any password that was shared."]],
        explain: "Most real breaches come from these boring mistakes, not from clever hacks." },
      { t: "quiz", id: "db17-x1", q: "Which single habit prevents almost all SQL injection?", options: ["Escaping quotes by hand", "Parameterized queries ($1 / ?)", "Hiding error messages", "Using MongoDB instead"], answer: 1, explain: "With parameters, user input is always treated as data, never as SQL. Hand-escaping always misses a case." },
      { t: "quiz", id: "db17-x2", q: "A teammate accidentally pushed the production DB password to git. The commit is reverted. Is that enough?", options: ["Yes, it's gone", "No: rotate the password immediately, since the old one is still in git history and copies", "Only if the repo is public", "Delete the repo"], answer: 1, explain: "Anything that was ever pushed should be treated as leaked. Rotate first, then clean up history." },
      { t: "points", items: ["Least privilege: separate users for the app, reports and migrations.", "Secrets in env vars or a secret store, never in git.", "Parameters for SQL; type validation for Mongo filters.", "Encrypt in transit (TLS) and protect backups too."] },
      { t: "task", id: "db17-t", text: "At work: find out which database user your API connects as, and what rights it has." }
    ] },
  { id: "db18", title: "Power queries in the local lab", sub: "Real data, real plans", minutes: 15, goal: "Run the advanced queries on 1M rows and see real speed-ups.",
    blocks: [
      { t: "story", title: "From the simulator to the open sea", text: [
        "Pilots train in simulators, then fly real planes. The playgrounds in this course are your simulator: 8 vessels, instant answers. Real skill comes from real scale, where a bad query takes seconds and a good index makes it instant.",
        "Your upskill folder has a <b>Fleet DB Lab</b>: a small Node app that runs your queries on your own PostgreSQL and MongoDB, with 1,000,000 voyages and real EXPLAIN plans." ] },
      { t: "code", title: "Start the lab (once)", code: "cd ~/workspacenodejs/upskill\nnpm install             # once\n\ncreatedb fleet          # PostgreSQL database (once)\nnpm run seed:pg         # 1M voyages, about 30-60 s\nnpm run seed:mongo      # MongoDB copy, 1-3 min\n\nnpm start               # opens http://localhost:4321, then click Fleet DB Lab", lang: "bash", note: "The same <code>npm start</code> serves all your courses too. If your Postgres user or port differ, set PGUSER / PGPORT before <code>npm start</code>. SQL runs inside a transaction that is rolled back unless you tick \"Keep changes\"." },
      { t: "order", id: "db18-o1", title: "How to prove an index helps", prompt: "Put the steps of a proper before/after experiment in order.", steps: ["Run the query with EXPLAIN ANALYZE and note the time and plan", "Create the index (with Keep changes ticked)", "Run ANALYZE so the planner has fresh statistics", "Run the same query with EXPLAIN ANALYZE again", "Compare plans and times, and write the result in your notes"], hint: "Measure, change one thing, measure again.", explain: "This is exactly how you'd justify an index in a PR: before/after plans and timings." },
      { t: "text", title: "Three power tools you'll use in the lab", text: ["<b>CTE</b> (<code>WITH name AS (...)</code>): name a step of a query, like a variable. <b>Window functions</b> (<code>... OVER (PARTITION BY ... ORDER BY ...)</code>): rankings, running totals and \"previous row\" comparisons without losing rows. <b>Recursive CTEs</b>: walk hierarchies like component trees."], code: "-- Latest voyage per vessel (window function)\nSELECT vessel_id, departed_at, to_port\nFROM (\n  SELECT vo.*, ROW_NUMBER() OVER (PARTITION BY vessel_id ORDER BY departed_at DESC) AS rn\n  FROM voyages vo\n) t\nWHERE rn = 1;\n\n-- Gap since the previous voyage (LAG looks at the previous row)\nSELECT vessel_id, departed_at,\n       departed_at - LAG(arrived_at) OVER (PARTITION BY vessel_id ORDER BY departed_at) AS idle\nFROM voyages\nWHERE vessel_id = 42\nORDER BY departed_at;", lang: "sql", after: ["All of these are ready-made experiments in the lab (8, 9, 10). The \"Go deeper\" sections of lessons 2 and 4–6 have many more."] },
      { t: "quiz", id: "db18-x1", q: "In the lab, experiment 1 takes ~40 ms with a Seq Scan; after the index, ~1 ms with an Index Scan. Why does this matter if 40 ms already feels fast?", options: ["It doesn't matter", "That query may run thousands of times per minute, and it gets slower as the table grows; the index keeps it fast at any size", "Indexes save disk space", "Because EXPLAIN says so"], answer: 1, explain: "Seq scans grow with the table: 10× the rows means ~10× the time. Index lookups barely change." },
      { t: "quiz", id: "db18-x2", q: "Why does the lab roll back SQL by default?", options: ["Postgres requires it", "So you can practise UPDATE and DELETE without destroying your practice data", "To make queries faster", "Because of MongoDB"], answer: 1, explain: "The transaction is your safety net, the same trick you'd use for a careful production fix." },
      { t: "points", items: ["Simulator first, then real scale.", "Always measure before and after.", "CTEs for readability, window functions for rankings and running totals, recursive CTEs for trees."] },
      { t: "task", id: "db18-t1", text: "Set up the lab: <code>npm install</code>, seed PostgreSQL, run <code>npm start</code> and open the Fleet DB Lab card." },
      { t: "task", id: "db18-t2", text: "Run SQL experiments 1–3 and write the before/after timings in your notes." },
      { t: "task", id: "db18-t3", text: "Run the MongoDB ESR experiments 1–3 and compare <code>totalDocsExamined</code> before and after." }
    ] },
  { id: "db19", title: "Capstone: prove your mastery", sub: "One real project, end to end", minutes: 20, goal: "Build, measure and present a real module on both databases.",
    blocks: [
      { t: "story", title: "Your first command", text: [
        "Every officer eventually takes command. This capstone is yours: build a <b>crew and assignments module</b> twice, once on PostgreSQL and once on MongoDB, with real data, real measurements, and a recommendation your team can act on.",
        "It takes a few evenings. When you're done, you'll have something few developers have: <b>evidence</b> of database skill, not just a certificate." ] },
      { t: "table", title: "What to build", head: ["Endpoint", "What it does", "Skills it proves"], rows: [
        ["GET /vessels/:id/onboard", "Crew currently onboard a vessel", "JOINs, IS NULL, indexes"],
        ["GET /crew/:id/history", "A crew member's contracts, newest first, paginated", "Keyset pagination, composite index"],
        ["GET /reports/no-master", "Vessels with no Master onboard", "Anti-join (NOT EXISTS)"],
        ["GET /reports/sign-ons", "Sign-ons per month per rank", "GROUP BY, window functions / $group"],
        ["POST /assignments", "Create a contract, rejecting overlaps", "Transactions, constraints, concurrency"]] },
      { t: "task", id: "db19-t1", text: "Schemas for both databases, every index with a one-line reason." },
      { t: "task", id: "db19-t2", text: "Seed 1M assignments (adapt the lab's seed scripts)." },
      { t: "task", id: "db19-t3", text: "All 5 endpoints on both databases, with parameterized queries and one pool / client per process." },
      { t: "task", id: "db19-t4", text: "Overlap protection proven with a test that fires 20 parallel POSTs." },
      { t: "task", id: "db19-t5", text: "Benchmark: p50 and p95 latency per endpoint, before and after indexes (e.g. <code>npx autocannon -c 50 -d 20 http://localhost:3000/...</code>)." },
      { t: "task", id: "db19-t6", text: "One-page design note: where each database won, where it lost, and your recommendation." },
      { t: "task", id: "db19-t7", text: "Present it to your team in 15 minutes." },
      { t: "quiz", id: "db19-x1", q: "What makes the capstone convincing to a tech lead?", options: ["The amount of code", "Measured before/after numbers and a clear recommendation with trade-offs", "Using the newest library", "Screenshots of the IDE"], answer: 1, explain: "Evidence plus a decision someone can act on. That's what senior engineers produce." },
      { t: "points", items: ["Build it twice, measure everything, recommend clearly.", "Then take the Final exam tab to earn your certificate."] }
    ] }
  ] }

  ]
};

/* ---------- widgets ---------- */
COURSE.widgets.sql = { render: function (b, ctx) { return gameShellPublic(b, "SQL playground", playground(b, ctx, "sql")); } };
COURSE.widgets.mongo = { render: function (b, ctx) { return gameShellPublic(b, "MongoDB playground", playground(b, ctx, "mongo")); } };
COURSE.widgets.indexrace = {
  render: function (b, ctx) {
    const st = ctx.ui[b.id] = ctx.ui[b.id] || { target: 734221, ran: false };
    let inner = '<div class="row"><label for="ir-' + b.id + '">Find voyage id</label><input id="ir-' + b.id + '" type="number" min="1" max="1000000" value="' + st.target + '" data-act="ir" data-id="' + b.id + '" style="width:140px;border:1px solid var(--line);border-radius:7px;padding:6px 9px;background:var(--bg)"><button type="button" class="btn primary" data-act="ir-go" data-id="' + b.id + '">Race!</button><button type="button" class="btn" data-act="ir-rand" data-id="' + b.id + '">Random voyage</button></div>';
    if (st.ran) {
      const pos = st.pos, steps = Math.ceil(Math.log2(1000000));
      const scanPct = Math.max(2, Math.round(100 * pos / 1000000));
      inner += '<div class="prose"><p><b>Full table scan</b>: checked <b>' + pos.toLocaleString() + "</b> rows before finding it (rows are stored in no particular order).</p>" +
        '<div class="meter" aria-hidden="true"><i style="width:' + scanPct + '%;background:var(--bad)"></i><span>' + pos.toLocaleString() + ' rows</span></div>' +
        "<p><b>B-tree index</b>: jumped root → branch → leaf in <b>3–4 page reads</b> (about " + steps + " comparisons in total).</p>" +
        '<div class="meter" aria-hidden="true"><i style="width:2%;background:var(--good)"></i><span>4 pages</span></div>' +
        '<div class="fb good"><p><b>The index won by about ' + Math.max(1, Math.round(pos / 4)).toLocaleString() + "×.</b> And it stays fast as the table grows: 10× more rows adds only about 3 comparisons. A full scan gets 10× slower.</p></div></div>";
    }
    return gameShellPublic(b, "Try it", inner);
  }
};
function gameShellPublic(b, kind, inner) {
  const solved = !!S.solved[b.id];
  return '<section class="card game' + (solved ? " solved" : "") + '" id="g-' + b.id + '"><div class="gh"><span class="kind">' + esc(kind) + '</span><span class="pill' + (solved ? " good" : " gold") + '">' + (solved ? "Solved · +20 XP" : "+20 XP") + "</span></div>" +
    (b.title ? "<h3>" + esc(b.title) + "</h3>" : "") + (b.prompt ? "<p>" + b.prompt + "</p>" : "") + inner + "</section>";
}
COURSE.acts["pg:input"] = function (t, ctx) { ctx.ui[t.dataset.id].code = t.value; };
COURSE.acts["pg:key"] = function (t, ctx, ev) {
  if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") { ev.preventDefault(); ctx.ui[t.dataset.id].code = t.value; runPg(t.dataset.id, t.dataset.kind, ctx); }
  else if (ev.key === "Tab") { ev.preventDefault(); const s = t.selectionStart; t.value = t.value.slice(0, s) + "  " + t.value.slice(t.selectionEnd); t.selectionStart = t.selectionEnd = s + 2; ctx.ui[t.dataset.id].code = t.value; }
};
COURSE.acts["pg-run"] = function (t, ctx) { runPg(t.dataset.id, t.dataset.kind, ctx); };
COURSE.acts["pg-hint"] = function (t, ctx) { const st = ctx.ui[t.dataset.id]; st.hint = !st.hint; ctx.rerender(); };
COURSE.acts["pg-ans"] = function (t, ctx) { const st = ctx.ui[t.dataset.id]; st.ans = !st.ans; ctx.rerender(); };
COURSE.acts["pg-reset"] = function (t, ctx) { const b = findBlock(t.dataset.id); ctx.ui[t.dataset.id] = { code: b.starter, out: null, err: null }; ctx.rerender(); };
COURSE.acts["ir:input"] = function (t, ctx) { const v = Math.max(1, Math.min(1000000, Number(t.value) || 1)); ctx.ui[t.dataset.id].target = v; };
COURSE.acts["ir-rand"] = function (t, ctx) { const st = ctx.ui[t.dataset.id]; st.target = 1 + Math.floor(Math.random() * 1000000); st.ran = false; ctx.rerender(); };
COURSE.acts["ir-go"] = function (t, ctx) {
  const st = ctx.ui[t.dataset.id];
  // rows are unordered on disk: position of this id is pseudo-random but stable
  st.pos = 1 + ((st.target * 7919) % 1000000);
  st.ran = true; ctx.solve(t.dataset.id); ctx.rerender();
};

/* ---------- deep dive (the original week material) ---------- */
function guessLang(src) {
  const sql = /\b(SELECT|CREATE|UPDATE|ALTER|BEGIN|INSERT)\b/.test(src), js = /\bdb\.|\bawait\b|\bconst\b|=>|\bsh\./.test(src);
  return sql && js ? "sql + js" : js ? "js" : sql ? "sql" : "text";
}
COURSE.deep = function (l, ctx) {
  const n = Number(l.id.replace("db", ""));
  const w = WEEKS.find(function (x) { return x.n === n; });
  if (!w) return "";
  const open = !!(ctx.ui.deepOpen && ctx.ui.deepOpen[n]);
  const th = THEORY[n] || [];
  const exDone = w.ex.filter(function (e) { return S.ex[e.id] === "solved"; }).length;
  let h = '<details class="deep"' + (open ? " open" : "") + '><summary data-act="deep" data-n="' + n + '">Go deeper: full Week ' + n + " material (" + exDone + "/" + w.ex.length + " exercises)</summary>";
  if (!open) return h + "</details>";
  h += '<div class="deep-body"><p class="muted" style="margin:0">This is the advanced version of the lesson: real PostgreSQL/MongoDB exercises on the 1M-row practice dataset (see the Practice dataset tab). Come back here after the beginner lesson feels easy.</p>';
  h += '<div class="card"><h3>Week checklist</h3>' + w.tasks.map(function (t, i) {
    const k = w.n + "-" + i, on = !!S.tasks[k];
    return '<label class="task"><input type="checkbox" data-act="legacy-task" data-k="' + k + '" id="lt-' + k + '"' + (on ? " checked" : "") + "><span>" + esc(t) + "</span></label>";
  }).join("") + '<div class="row">' + w.res.map(function (r) { return '<a href="' + r[1] + '" target="_blank" rel="noopener">' + esc(r[0]) + "</a>"; }).join(" · ") + "</div></div>";
  th.forEach(function (c, i) {
    const on = !!S.theory[c.id];
    h += '<div class="card"><span class="eyebrow">Concept ' + n + "." + (i + 1) + "</span><h3>" + esc(c.h) + '</h3><div class="prose">' + c.p.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>";
    if (c.d) h += ctx.codeBlock(c.d, "diagram");
    if (c.t) h += '<div class="scroll-x"><table class="tt"><thead><tr>' + c.t[0].map(function (x) { return "<th>" + esc(x) + "</th>"; }).join("") + "</tr></thead><tbody>" + c.t.slice(1).map(function (r) { return "<tr>" + r.map(function (x) { return "<td>" + esc(x) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
    h += '<label class="task"><input type="checkbox" data-act="theory" data-k="' + c.id + '" id="th-' + c.id + '"' + (on ? " checked" : "") + "><span>I understand this and could explain it to a teammate (+5 XP)</span></label></div>";
  });
  h += '<div class="card"><span class="eyebrow">Worked example</span><h3>' + esc(w.example.title) + "</h3>" + ctx.codeBlock(w.example.code, w.example.lang === "bash" ? "bash" : guessLang(w.example.code)) + '<div class="why">' + w.example.why.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div></div>";
  w.ex.forEach(function (e) {
    const st = S.ex[e.id] || "", o = (ctx.ui.exOpen = ctx.ui.exOpen || {})[e.id] || {};
    h += '<article class="ex" data-level="' + e.level + '"><div class="ex-top"><span class="chip ' + e.level + '">' + e.level + '</span><span class="chip eng">' + esc(e.engine) + "</span><b>" + esc(e.title) + "</b>" + (st ? ' <span class="pill ' + (st === "solved" ? "good" : "gold") + '">' + (st === "solved" ? "Solved +15 XP" : "Revisit") + "</span>" : "") + '</div><div class="ex-body"><p>' + e.prompt + "</p>" + (e.code ? ctx.codeBlock(e.code, "js") : "") +
      '<div class="row"><button type="button" class="btn" data-act="exo" data-id2="' + e.id + '" data-part="hint">' + (o.hint ? "Hide hint" : "Hint") + '</button><button type="button" class="btn" data-act="exo" data-id2="' + e.id + '" data-part="sol">' + (o.sol ? "Hide solution" : "Solution") + '</button><button type="button" class="btn" data-act="exm" data-id2="' + e.id + '" data-val="solved">' + (st === "solved" ? "Solved ✓" : "Mark solved") + '</button><button type="button" class="btn" data-act="exm" data-id2="' + e.id + '" data-val="revisit">' + (st === "revisit" ? "Flagged" : "Revisit later") + "</button></div>" +
      (o.hint ? '<div class="fb info"><p>' + e.hint + "</p></div>" : "") + (o.sol ? ctx.codeBlock(e.solution, guessLang(e.solution)) + '<div class="why">' + e.why.map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>" : "") + "</div></article>";
  });
  h += '<div class="card"><h3>My notes for week ' + n + '</h3><textarea class="notes" data-act="notes" data-n="' + n + '" id="notes-' + n + '" placeholder="What clicked, what’s confusing, one thing you applied at work">' + esc(S.notes[n] || "") + "</textarea></div>";
  return h + "</div></details>";
};
COURSE.acts.deep = function (t, ctx, ev) { ev.preventDefault(); const n = t.dataset.n; ctx.ui.deepOpen = ctx.ui.deepOpen || {}; ctx.ui.deepOpen[n] = !ctx.ui.deepOpen[n]; ctx.rerender(); };
COURSE.acts.exo = function (t, ctx) { const m = ctx.ui.exOpen = ctx.ui.exOpen || {}; const o = m[t.dataset.id2] = m[t.dataset.id2] || {}; o[t.dataset.part] = !o[t.dataset.part]; ctx.rerender(); };
COURSE.acts.exm = function (t, ctx) { const id = t.dataset.id2, v = t.dataset.val; if (S.ex[id] === v) delete S.ex[id]; else S.ex[id] = v; ctx.changed(); ctx.rerender(); };
COURSE.acts["legacy-task:change"] = function (t, ctx) { if (t.checked) S.tasks[t.dataset.k] = true; else delete S.tasks[t.dataset.k]; ctx.changed(); ctx.rerender(); };
COURSE.acts["theory:change"] = function (t, ctx) { if (t.checked) S.theory[t.dataset.k] = true; else delete S.theory[t.dataset.k]; ctx.changed(); ctx.rerender(); };
COURSE.acts["notes:blur"] = function (t, ctx) { const v = t.value.trim(), n = t.dataset.n; if ((S.notes[n] || "") !== v) { if (v) S.notes[n] = v; else delete S.notes[n]; ctx.changed(); } };

/* ---------- extra tabs ---------- */
function minutesByDay() { const m = {}; (S.log || []).forEach(function (l) { m[l.d] = (m[l.d] || 0) + (Number(l.min) || 0); }); return m; }
function dayKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function streak() { const m = minutesByDay(), d = new Date(); if (!m[dayKey(d)]) d.setDate(d.getDate() - 1); let n = 0; while (m[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); } return n; }
COURSE.homeExtra = function () {
  const mins = (S.log || []).reduce(function (a, l) { return a + (Number(l.min) || 0); }, 0);
  return '<section class="card"><h3>Your study rhythm</h3><p>' + (mins / 60).toFixed(1) + " hours logged · " + streak() + '-day streak. <a href="#tab-log">Log today’s session →</a></p><p class="muted">Aim for 5 short sessions a week. Consistency beats long weekends.</p></section>';
};
COURSE.tabs = [
  { id: "dataset", label: "Practice dataset", render: function (ctx) {
    return '<div class="card prose"><h2>Practise on your own laptop</h2><p><b>Easiest:</b> run <code>npm start</code> in the upskill folder and open the Fleet DB Lab (Unit 5, lesson 6): it seeds everything below and gives you a query screen with real EXPLAIN plans.</p><p>The in-page playgrounds use a tiny fleet. For the <b>Go deeper</b> exercises you’ll want the big dataset (1M voyages) on your own machine. On a Mac with Homebrew:</p>' +
      ctx.codeBlock("brew install postgresql@16 && brew services start postgresql@16\necho 'export PATH=\"$(brew --prefix)/opt/postgresql@16/bin:$PATH\"' >> ~/.zshrc && source ~/.zshrc\ncreatedb fleet && psql fleet\n\nbrew trust mongodb/brew && brew tap mongodb/brew\nbrew install mongodb-community && brew services start mongodb-community\nmongosh   # then: use fleet", "bash") +
      "<p>Or with Docker, if you have it:</p>" + ctx.codeBlock("docker run -d --name pg -e POSTGRES_PASSWORD=dev -p 5432:5432 postgres:16\ndocker run -d --name mongo -p 27017:27017 mongo:7 --replSet rs0\ndocker exec -it mongo mongosh --eval \"rs.initiate()\"", "bash") + "</div>" +
      '<div class="card"><h3>1 · PostgreSQL schema</h3>' + ctx.codeBlock(DATASET_SQL, "sql") + "</div>" +
      '<div class="card"><h3>2 · PostgreSQL bulk data (1M voyages)</h3>' + ctx.codeBlock(DATASET_SQL_LOAD, "sql") + "</div>" +
      '<div class="card"><h3>3 · MongoDB collections</h3>' + ctx.codeBlock(DATASET_MONGO, "js") + "</div>";
  } },
  { id: "log", label: "Study log", render: function (ctx) {
    const m = minutesByDay();
    let heat = '<div class="heat" aria-label="Minutes studied, last 28 days">';
    const d = new Date(); d.setDate(d.getDate() - 27);
    for (let i = 0; i < 28; i++) { const k = dayKey(d), v = m[k] || 0; heat += '<i class="' + (v === 0 ? "" : v < 30 ? "l1" : v < 60 ? "l2" : "l3") + '" title="' + k + ": " + v + ' min"></i>'; d.setDate(d.getDate() + 1); }
    heat += "</div>";
    let h = '<div class="card"><h2>Log a study session</h2><form class="log" id="logform"><label for="log-d">Date<input type="date" id="log-d" name="d" value="' + ctx.today() + '" required></label><label for="log-min">Minutes<input type="number" id="log-min" name="min" min="5" max="600" step="5" value="30" required></label><label for="log-w">Lesson<select id="log-w" name="w">' +
      LESSONS.map(function (l, i) { return '<option value="' + (i + 1) + '">' + (i + 1) + " · " + esc(l.title) + "</option>"; }).join("") + '</select></label><label for="log-note" class="full">What I did<input type="text" id="log-note" name="note" maxlength="200" placeholder="Finished lesson 2, solved the LEFT JOIN challenge"></label><div class="full"><button type="submit" class="btn primary">Add to log</button></div></form></div>';
    h += '<div class="card"><h3>Last 28 days · ' + streak() + "-day streak</h3>" + heat + "</div>";
    const rows = (S.log || []).slice().sort(function (a, b) { return a.d < b.d ? 1 : -1; });
    h += '<div class="card"><h3>History</h3>' + (rows.length ? '<div class="scroll-x"><table class="tt"><thead><tr><th>Date</th><th>Min</th><th>Lesson</th><th>Notes</th><th></th></tr></thead><tbody>' + rows.map(function (l) {
      const ls = LESSONS[Number(l.w) - 1];
      return "<tr><td>" + esc(l.d) + "</td><td>" + esc(l.min) + "</td><td>" + (ls ? esc(ls.title) : "Week " + esc(l.w)) + "</td><td>" + esc(l.note || "") + '</td><td><button type="button" class="mini" data-act="dellog" data-k="' + esc(l.id) + '">Remove</button></td></tr>';
    }).join("") + "</tbody></table></div>" : '<p class="muted">No sessions yet. Log today’s to start your streak.</p>') + "</div>";
    return h;
  } }
];
COURSE.acts["submit:logform"] = function (f, ctx) {
  const min = Number(f.min.value); if (!f.d.value || !(min > 0)) return;
  S.log = S.log || []; S.log.push({ id: String(Date.now()), d: f.d.value, min: min, w: Number(f.w.value), note: f.note.value.trim() });
  ctx.changed(); ctx.render();
};
COURSE.acts.dellog = function (t, ctx) { S.log = (S.log || []).filter(function (l) { return l.id !== t.dataset.k; }); ctx.changed(); ctx.render(); };

COURSE.exam = { title: "DB Mastery final exam", pass: 80, questions: [
  { topic: "SQL basics", q: "Which query lists Tanker names, newest first?", options: ["SELECT name FROM vessels ORDER BY built_year WHERE vessel_type = 'Tanker'", "SELECT name FROM vessels WHERE vessel_type = 'Tanker' ORDER BY built_year DESC", "SELECT name WHERE vessel_type = 'Tanker' FROM vessels", "SELECT name FROM vessels HAVING vessel_type = 'Tanker'"], answer: 1, explain: "Clause order: SELECT … FROM … WHERE … ORDER BY; DESC for newest first." },
  { topic: "Joins", q: "You need every vessel with its voyage count, including vessels with zero voyages. Which join?", options: ["INNER JOIN with COUNT(*)", "LEFT JOIN with COUNT(voyages.id)", "CROSS JOIN", "RIGHT JOIN with COUNT(*)"], answer: 1, explain: "LEFT JOIN keeps vessels without voyages; COUNT(column) gives them 0 instead of 1." },
  { topic: "Grouping", q: "Where does <code>SUM(cost_usd) > 10000</code> belong?", options: ["WHERE", "HAVING", "ORDER BY", "FROM"], answer: 1, explain: "Conditions on aggregates go in HAVING." },
  { topic: "NULL", q: "Which finds crew still onboard (sign_off is empty)?", options: ["WHERE sign_off = NULL", "WHERE sign_off IS NULL", "WHERE sign_off = ''", "WHERE sign_off == NULL"], answer: 1, explain: "Nothing equals NULL; use IS NULL." },
  { topic: "NULL", q: "Why prefer NOT EXISTS over NOT IN (subquery)?", options: ["It's shorter", "NOT IN returns nothing if the subquery contains a NULL", "NOT IN isn't SQL", "NOT EXISTS sorts results"], answer: 1, explain: "One NULL makes every NOT IN comparison unknown." },
  { topic: "Window functions", q: "What's the key difference between GROUP BY and a window function?", options: ["Window functions are faster", "GROUP BY collapses rows into one per group; window functions keep every row", "GROUP BY can't count", "There's no difference"], answer: 1, explain: "That's why window functions are perfect for rankings and running totals." },
  { topic: "Indexes", q: "An index exists on (vessel_id, departed_at). Which query can NOT use it well?", options: ["WHERE vessel_id = 42", "WHERE vessel_id = 42 AND departed_at > '2025-01-01'", "WHERE departed_at > '2025-01-01'", "WHERE vessel_id = 42 ORDER BY departed_at"], answer: 2, explain: "Leftmost prefix rule: it starts with vessel_id." },
  { topic: "Indexes", q: "Why can <code>WHERE lower(name) = 'mv aurora'</code> ignore an index on name?", options: ["lower() is invalid", "The index stores name, not lower(name)", "Indexes don't work on text", "Because of the quotes"], answer: 1, explain: "Functions on a column hide it from a normal index. Index the expression instead." },
  { topic: "Query plans", q: "EXPLAIN ANALYZE shows estimated rows 10 but actual rows 400,000. First thing to do?", options: ["Add RAM", "Run ANALYZE to refresh statistics", "Drop the table", "Rewrite in MongoDB"], answer: 1, explain: "Stale statistics mislead the planner." },
  { topic: "Performance", q: "Page 5,000 with OFFSET 100000 LIMIT 20 is slow. Best fix?", options: ["A bigger LIMIT", "Keyset pagination (WHERE (date, id) < last seen)", "Remove ORDER BY", "Cache everything"], answer: 1, explain: "OFFSET still reads the skipped rows; keyset reads only the 20 you need." },
  { topic: "Performance", q: "A page runs one query per vessel in a loop (501 queries). This is called…", options: ["A deadlock", "The N+1 problem", "Replication lag", "Sharding"], answer: 1, explain: "Fix it with one JOIN + GROUP BY (or an IN query)." },
  { topic: "MongoDB modelling", q: "What should be embedded in a vessel document?", options: ["10 years of sensor readings", "All maintenance jobs ever", "A small, bounded list of certificates", "Every crew contract"], answer: 2, explain: "Embed small things read together; separate things that grow without limit." },
  { topic: "MongoDB queries", q: "You need certificates where the SAME element has name IOPP and expires soon. Use…", options: ["Dot notation on both fields", "$elemMatch", "$lookup", "$unwind in find()"], answer: 1, explain: "Dot notation lets different elements satisfy different conditions." },
  { topic: "MongoDB indexes", q: "Best index for <code>find({ status: 'OPEN', costUsd: { $gt: 5000 } }).sort({ dueDate: 1 })</code>?", options: ["{ costUsd: 1, status: 1, dueDate: 1 }", "{ status: 1, dueDate: 1, costUsd: 1 }", "{ dueDate: 1, costUsd: 1, status: 1 }", "{ costUsd: 1 }"], answer: 1, explain: "ESR: Equality (status) → Sort (dueDate) → Range (costUsd)." },
  { topic: "Aggregation", q: "Why put $match first in a pipeline?", options: ["Syntax requires it", "It can use an index and shrinks data for every later stage", "It sorts results", "It enables $lookup"], answer: 1, explain: "Only the first stages can use indexes." },
  { topic: "Transactions", q: "Two requests read qty = 1 and both write qty = 0 in Node. The fix?", options: ["Add a sleep", "UPDATE … SET qty = qty - 1 WHERE … AND qty >= 1 (atomic)", "Check twice in Node", "Use a bigger server"], answer: 1, explain: "Let the database do the read-modify-write in one atomic statement." },
  { topic: "Transactions", q: "Two transactions lock the same rows in opposite order and one is killed. Prevention?", options: ["Lock rows in a consistent order and retry on deadlock", "Remove all transactions", "Use OFFSET", "Add more indexes"], answer: 0, explain: "A consistent lock order makes the wait cycle impossible." },
  { topic: "Replication", q: "Which MongoDB write concern survives a primary crash right after you return ✓?", options: ["w: 0", "w: 1", "w: \"majority\"", "No write concern"], answer: 2, explain: "Majority-acknowledged writes can't be rolled back by a failover." },
  { topic: "Schema design", q: "Best type for a repair cost?", options: ["FLOAT", "NUMERIC(12,2)", "TEXT", "INTEGER dollars"], answer: 1, explain: "Exact decimals; floats drift." },
  { topic: "Schema design", q: "Best type for the exact moment a vessel departed?", options: ["TEXT", "TIMESTAMP (no time zone)", "TIMESTAMPTZ", "DATE"], answer: 2, explain: "TIMESTAMPTZ stores an absolute moment (UTC)." },
  { topic: "Migrations", q: "Safest way to add a mandatory column to a busy table that old apps write to?", options: ["ADD COLUMN … NOT NULL right away", "Add nullable → release code that fills it → backfill → add NOT NULL", "Recreate the table", "Do it at noon"], answer: 1, explain: "Expand → migrate → contract avoids downtime and broken clients." },
  { topic: "Node.js", q: "Correct way to pass a user value into a pg query?", options: ["Template literal: `... WHERE id = ${id}`", "pool.query('... WHERE id = $1', [id])", "String concatenation with quotes", "Escape it by hand"], answer: 1, explain: "Parameters keep data separate from SQL." },
  { topic: "Security", q: "Which connection setup follows least privilege?", options: ["App connects as superuser", "App user with only SELECT/INSERT/UPDATE/DELETE; read-only user for reports", "One shared admin password for everyone", "No password on localhost production"], answer: 1, explain: "Each user gets only the rights its job needs." },
  { topic: "Scaling", q: "8 Node instances with pool max 20 hit \"too many clients\" (Postgres limit 100). Fix?", options: ["Raise each pool to 50", "Lower pool size per instance or add PgBouncer", "Remove the pool", "Add an index"], answer: 1, explain: "Total connections = instances × pool size." },
  { topic: "Operations", q: "Someone ran DELETE without WHERE at 14:32. Best recovery?", options: ["Last night's dump", "Point-in-time recovery to just before 14:32", "Ask users to re-enter data", "Nothing can be done"], answer: 1, explain: "Base backup + log replay loses seconds, not a day." }
] };

/* ---------- Node code-review widget (Unit 5) ---------- */
const NODE_SPOT = [
  ["const { Pool } = require(\"pg\");", false, ""],
  ["app.get(\"/vessels/:id/jobs\", async (req, res) => {", false, ""],
  ["  const pool = new Pool();", true, "A new pool per request opens a fresh connection every time and leaks them. Create ONE pool at startup."],
  ["  const sql = `SELECT * FROM maintenance_jobs WHERE vessel_id = ${req.params.id}`;", true, "User input pasted into SQL: SQL injection. Use $1 and pass [req.params.id]."],
  ["  const { rows } = await pool.query(sql);", false, ""],
  ["  for (const job of rows) {", false, ""],
  ["    job.vessel = (await pool.query(\"SELECT name FROM vessels WHERE id = $1\", [job.vessel_id])).rows[0];", true, "N+1: one extra query per job. Join vessels once instead."],
  ["  }", false, ""],
  ["  await pool.query(\"BEGIN\");", true, "pool.query may use a different connection for each call, so this BEGIN, the UPDATE and the COMMIT aren't one transaction. Use client = await pool.connect()."],
  ["  await pool.query(\"UPDATE vessels SET last_viewed = now() WHERE id = $1\", [req.params.id]);", false, ""],
  ["  await pool.query(\"COMMIT\");", false, ""],
  ["  res.json(rows);", false, ""],
  ["});", false, ""]
];
COURSE.widgets.nodespot = {
  render: function (b, ctx) {
    const st = ctx.ui[b.id] = ctx.ui[b.id] || { picked: {}, checked: false };
    const solved = !!ctx.S.solved[b.id];
    let inner = '<div class="code" style="padding:8px"><div style="display:flex;flex-direction:column;gap:2px">';
    NODE_SPOT.forEach(function (l, i) {
      const on = solved ? l[1] : st.picked[i];
      const good = (st.checked || solved) && l[1] && on;
      inner += '<button type="button" data-act="nspot" data-id="' + b.id + '" data-i="' + i + '"' + (solved ? " disabled" : "") + ' style="text-align:left;width:100%;white-space:pre-wrap;font:12.5px/1.5 var(--font-mono);color:var(--code-ink);padding:3px 6px;border-radius:5px;cursor:pointer;background:' + (good ? "#1c3326" : on ? "#3a2420" : "transparent") + ";border:1px solid " + (good ? "#3f8a5a" : on ? "#a6493e" : "transparent") + '">' + ctx.esc(l[0]) + "</button>";
    });
    inner += "</div></div>";
    const real = NODE_SPOT.filter(function (l) { return l[1]; });
    if (solved) inner += '<div class="fb good"><p><b>Great review!</b> ' + real.map(function (l) { return l[2]; }).join(" ") + "</p></div>";
    else {
      inner += '<div class="row"><button type="button" class="btn primary" data-act="nspot-check" data-id="' + b.id + '">Check my review</button><span class="muted">' + Object.keys(st.picked).filter(function (k) { return st.picked[k]; }).length + " flagged · " + real.length + " real problems hidden</span></div>";
      if (st.checked) {
        const missed = NODE_SPOT.filter(function (l, i) { return l[1] && !st.picked[i]; }).length, extra = NODE_SPOT.filter(function (l, i) { return !l[1] && st.picked[i]; }).length;
        inner += '<div class="fb bad"><p>' + (missed ? "<b>" + missed + " still hiding.</b> " : "") + (extra ? "<b>" + extra + " flagged line" + (extra > 1 ? "s are" : " is") + " fine.</b> " : "") + "Think: connections, injection, query count, and transactions.</p></div>";
      }
    }
    return gameShellPublic(b, "Code review", inner);
  }
};
COURSE.acts.nspot = function (t, ctx) { const st = ctx.ui[t.dataset.id]; st.picked[t.dataset.i] = !st.picked[t.dataset.i]; st.checked = false; ctx.rerender(); };
COURSE.acts["nspot-check"] = function (t, ctx) {
  const st = ctx.ui[t.dataset.id];
  if (NODE_SPOT.every(function (l, i) { return !!st.picked[i] === l[1]; })) ctx.solve(t.dataset.id); else st.checked = true;
  ctx.rerender();
};
