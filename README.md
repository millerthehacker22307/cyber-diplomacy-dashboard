# Cyber Diplomacy Research Dashboard

A research dashboard for tracking publicly documented cyber incidents,
international cyber policies, CERT-to-CERT cooperation, and cybersecurity
agreements — with every record tied to a public source.

> **Status: early build (December 2026).** What exists so far is the data
> layer: the PostgreSQL schema in [`schema.sql`](schema.sql). The Python
> backend, data ingestion, seed dataset, and the web dashboard (world map,
> timeline, filters, charts) are being built next and will land in this
> repository as they are finished. Nothing here is a live service yet.

## What it will track

- **Cyber incidents** — publicly documented incidents with date, type,
  target country/sector, attributed actor (where publicly attributed),
  impact, map coordinates, and a source link.
- **Cyber policies** — national strategies, laws, norms, advisories, and
  frameworks, including multilateral ones.
- **CERT cooperation** — CERT/CSIRT cooperation records such as MoUs,
  joint advisories, exercises, and information-sharing arrangements.
- **Agreements** — bilateral and multilateral cybersecurity agreements,
  treaties, MoUs, and declarations, with their parties and status.

Attribution is recorded only as publicly reported, with an explicit
attribution status (`confirmed`, `attributed`, `suspected`, `unknown`,
or `disputed`). No incident data is invented: every row must carry a
public `source_url`.

## Stack

- **Backend:** Python (FastAPI) — data ingestion and API *(planned)*
- **Database:** PostgreSQL — tables: `incidents`, `policies`,
  `cert_cooperation`, `agreements` *(schema in this repo now)*
- **Frontend:** web dashboard with a world map, incident timeline,
  filters (country / actor / type / year), policy and agreement
  trackers, and charts *(planned)*
- **Data sources:** public APIs and published trackers/advisories
  (see below)

## Repository layout (planned)

```
.
├── README.md
├── schema.sql              # PostgreSQL schema (4 tables) — available now
├── requirements.txt        # Python dependencies
├── data/
│   └── seed_incidents.csv  # verified public incidents with sources
├── app/
│   ├── ingest.py           # load seed / API data into PostgreSQL
│   ├── db.py               # database access
│   └── api.py              # FastAPI endpoints
└── dashboard/
    ├── index.html          # map + timeline + filters
    ├── app.js
    └── style.css
```

## Setup

Requirements: Python 3.11+ and PostgreSQL 14+.

```bash
# 1. Create the database
createdb cyber_diplomacy

# 2. Apply the schema
psql "postgresql://localhost/cyber_diplomacy" -f schema.sql

# 3. Install Python dependencies (once requirements.txt lands)
pip install -r requirements.txt

# 4. Configure the connection
export DATABASE_URL="postgresql://localhost/cyber_diplomacy"
```

Backend and dashboard run instructions will be added here when those
parts land.

## Data sources

Only publicly documented incidents and policies are used, each with a
source link stored alongside the record. Candidate public sources:

- [CSIS Significant Cyber Incidents](https://www.csis.org/programs/strategic-technologies-program/significant-cyber-incidents)
- [CFR Cyber Operations Tracker](https://www.cfr.org/cyber-operations)
- [MITRE ATT&CK](https://attack.mitre.org/) (techniques)
- [CERT-In](https://www.cert-in.org.in/) and
  [CISA](https://www.cisa.gov/) advisories
- [UN Open-ended Working Group](https://meetings.unoda.org/open-ended-working-group-on-information-and-communication-technologies-2021)
  cyber norms documents

## License

For research and educational use. Incident and policy facts remain the
property of their respective public sources, which are linked per record.
