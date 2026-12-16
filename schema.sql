-- Cyber Diplomacy Research Dashboard — PostgreSQL schema
-- Data layer only (step 1). Every row that describes a real-world event
-- must carry a public source_url; never insert unverified incidents.
--
-- Apply with:  psql "$DATABASE_URL" -f schema.sql

BEGIN;

-- ---------------------------------------------------------------------------
-- incidents: publicly documented cyber incidents
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS incidents (
    id                  BIGSERIAL PRIMARY KEY,
    title               TEXT        NOT NULL,
    incident_date       DATE        NOT NULL,          -- start / disclosure date
    end_date            DATE,                          -- NULL if single-day / ongoing
    incident_type       TEXT        NOT NULL,          -- e.g. ransomware, ddos, espionage, wiper, supply_chain, theft, sabotage
    target_country      TEXT        NOT NULL,          -- primary country affected (or 'Global')
    target_sector       TEXT,                          -- e.g. energy, healthcare, government, finance
    target_organisation TEXT,                          -- named victim, if publicly documented
    attributed_actor    TEXT,                          -- named group, if publicly attributed
    attributed_country  TEXT,                          -- state the actor is publicly linked to, if any
    attribution_status  TEXT        NOT NULL DEFAULT 'unknown'
                        CHECK (attribution_status IN
                               ('confirmed', 'attributed', 'suspected', 'unknown', 'disputed')),
    summary             TEXT        NOT NULL,
    impact              TEXT,                          -- publicly reported impact / loss
    latitude            DOUBLE PRECISION CHECK (latitude  BETWEEN -90  AND 90),
    longitude           DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180),
    source_name         TEXT        NOT NULL,          -- e.g. CSIS Significant Cyber Incidents, CISA
    source_url          TEXT        NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (end_date IS NULL OR end_date >= incident_date),
    UNIQUE (title, incident_date)
);

CREATE INDEX IF NOT EXISTS idx_incidents_date    ON incidents (incident_date);
CREATE INDEX IF NOT EXISTS idx_incidents_country ON incidents (target_country);
CREATE INDEX IF NOT EXISTS idx_incidents_type    ON incidents (incident_type);
CREATE INDEX IF NOT EXISTS idx_incidents_actor   ON incidents (attributed_actor);

-- ---------------------------------------------------------------------------
-- policies: national / international cyber policies and strategies
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS policies (
    id              BIGSERIAL PRIMARY KEY,
    title           TEXT        NOT NULL,
    country         TEXT,                              -- NULL for multilateral policies
    organisation    TEXT,                              -- issuing body, e.g. UN OEWG, CERT-In, EU
    policy_type     TEXT        NOT NULL,              -- e.g. strategy, law, norm, advisory, framework
    status          TEXT        NOT NULL DEFAULT 'active'
                    CHECK (status IN ('draft', 'active', 'superseded', 'expired')),
    published_date  DATE,
    effective_date  DATE,
    summary         TEXT,
    source_name     TEXT        NOT NULL,
    source_url      TEXT        NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (title, country, published_date)
);

CREATE INDEX IF NOT EXISTS idx_policies_country ON policies (country);
CREATE INDEX IF NOT EXISTS idx_policies_type    ON policies (policy_type);

-- ---------------------------------------------------------------------------
-- cert_cooperation: CERT-to-CERT cooperation records
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cert_cooperation (
    id                  BIGSERIAL PRIMARY KEY,
    title               TEXT        NOT NULL,
    cert_a              TEXT        NOT NULL,          -- e.g. CERT-In
    country_a           TEXT        NOT NULL,
    cert_b              TEXT        NOT NULL,          -- partner CERT / CSIRT
    country_b           TEXT        NOT NULL,
    cooperation_type    TEXT        NOT NULL,          -- e.g. mou, joint_advisory, exercise, information_sharing
    start_date          DATE,
    end_date            DATE,
    status              TEXT        NOT NULL DEFAULT 'active'
                        CHECK (status IN ('planned', 'active', 'completed', 'expired')),
    summary             TEXT,
    source_name         TEXT        NOT NULL,
    source_url          TEXT        NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_cert_coop_countries
    ON cert_cooperation (country_a, country_b);

-- ---------------------------------------------------------------------------
-- agreements: bilateral / multilateral cybersecurity agreements
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS agreements (
    id              BIGSERIAL PRIMARY KEY,
    title           TEXT        NOT NULL,
    agreement_type  TEXT        NOT NULL,              -- e.g. bilateral, multilateral, treaty, mou, declaration
    parties         TEXT[]      NOT NULL,              -- countries / organisations that are party
    signed_date     DATE,
    effective_date  DATE,
    expiry_date     DATE,
    status          TEXT        NOT NULL DEFAULT 'active'
                    CHECK (status IN ('negotiating', 'signed', 'active', 'expired', 'withdrawn')),
    summary         TEXT,
    source_name     TEXT        NOT NULL,
    source_url      TEXT        NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (expiry_date IS NULL OR signed_date IS NULL OR expiry_date >= signed_date)
);

CREATE INDEX IF NOT EXISTS idx_agreements_type   ON agreements (agreement_type);
CREATE INDEX IF NOT EXISTS idx_agreements_parties ON agreements USING GIN (parties);

COMMIT;
