-- Fleet practice schema (PostgreSQL)
DROP TABLE IF EXISTS spare_stock, maintenance_jobs, voyages, assignments, crew, vessels CASCADE;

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
);
