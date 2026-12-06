-- Bulk load: 500 vessels, 20k crew, 1M voyages, 200k jobs. Takes ~30-60 s on a laptop.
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

ANALYZE;   -- refresh planner statistics after a bulk load
