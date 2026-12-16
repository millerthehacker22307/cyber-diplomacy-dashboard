# CYBER ATLAS — Global Cyber Diplomacy Intelligence Platform

**Live: https://cyber-diplomacy-dashboard.vercel.app**

Observe. Investigate. Understand. Connect.

Evidence-first platform connecting 2,191 documented cyber incidents
(2000–2026), country intelligence, diplomatic relations, UN global
governance, an India Intelligence Division, and a research library —
every record traceable to a public source, with A–D source
classification and attribution shown only as publicly reported.

Phase 1 divisions: Intelligence Overview · Incident Observatory ·
Country Intelligence · Diplomatic Relations · Global Governance ·
India Intelligence Division · Research Library · Methodology.

> **Status: v1 complete (December 2026).** The FastAPI backend, PostgreSQL
> schema, seed-data ingestion, and the web dashboard (world map, timeline,
> filters, charts) are all in this repository and working. The dashboard
> ships with 2,191 verified, publicly documented incidents (2000–2026), each
> carrying its source link. It also runs with **no database at all**: if
> `DATABASE_URL` is unset, the API serves the seed CSV directly.

## What it tracks

- **Cyber incidents** — publicly documented incidents with date, type,
  target country/sector, attributed actor (where publicly attributed),
  impact, map coordinates, and a source link.
- **Cyber policies** — national strategies, laws, norms, advisories, and
  frameworks, including multilateral ones.
- **CERT cooperation** — CERT/CSIRT cooperation records such as MoUs,
  joint advisories, exercises, and information-sharing arrangements.
- **Agreements** — bilateral and multilateral cybersecurity agreements,
  treaties, MoUs, and declarations, with their parties and status.

The incidents dataset is seeded and live in v1. The policies,
CERT-cooperation, and agreements tables and API endpoints exist and are
ready to populate; their endpoints return whatever rows are in
PostgreSQL (an empty list until data is added — nothing is invented).

Attribution is recorded only as publicly reported, with an explicit
attribution status (`confirmed`, `attributed`, `suspected`, `unknown`,
or `disputed`). No incident data is invented: every row must carry a
public `source_url`.

## Stack

- **Backend:** Python + FastAPI (`app/api.py`) — REST API and static
  dashboard hosting
- **Database:** PostgreSQL — tables: `incidents`, `policies`,
  `cert_cooperation`, `agreements` (`schema.sql`); optional at runtime
  thanks to the seed-CSV fallback in `app/db.py`
- **Frontend:** vanilla HTML/CSS/JS dashboard (`dashboard/`) with a
  Leaflet world map, incident timeline, filters (country / type / year),
  and charts (incidents by type and by year)
- **Data:** verified public sources only (see below)

## Repository layout

```
.
├── README.md
├── schema.sql                  # PostgreSQL schema (4 tables)
├── requirements.txt            # Python dependencies
├── .gitignore
├── data/
│   └── seed_incidents.csv      # 2,191 verified public incidents with sources
├── app/
│   ├── __init__.py
│   ├── db.py                   # PostgreSQL access + seed-CSV fallback
│   ├── ingest.py               # load seed CSV into PostgreSQL (upsert)
│   └── api.py                  # FastAPI endpoints + dashboard hosting
└── dashboard/
    ├── index.html              # map + timeline + filters + charts
    ├── app.js
    ├── style.css
    └── data/
        └── incidents.json      # generated snapshot for offline/file use
```

## Setup and run

Requirements: Python 3.11+. PostgreSQL 14+ is optional (see below).

### Quick start (no database)

```bash
pip install -r requirements.txt
uvicorn app.api:app --reload
```

Then open:

- Dashboard: <http://127.0.0.1:8000/dashboard/>
- API docs: <http://127.0.0.1:8000/docs>
- Health/info: <http://127.0.0.1:8000/>

Without `DATABASE_URL`, the API serves incidents from
`data/seed_incidents.csv`. You can also open `dashboard/index.html`
directly from disk — the page falls back to the generated
`dashboard/data/incidents.json` snapshot when the API is unreachable.

### With PostgreSQL

```bash
# 1. Create the database and apply the schema
createdb cyber_diplomacy
export DATABASE_URL="postgresql://localhost/cyber_diplomacy"
psql "$DATABASE_URL" -f schema.sql

# 2. Install dependencies and load the seed incidents (idempotent)
pip install -r requirements.txt
python -m app.ingest

# 3. Run the API + dashboard
uvicorn app.api:app --reload
```

`DATABASE_URL` can also be placed in a local `.env` file (it is
git-ignored). Re-running `python -m app.ingest` is safe: rows are
upserted on `(title, incident_date)`, so nothing is duplicated.

## API

| Endpoint | Description |
| --- | --- |
| `GET /` | Service health/info, including the active data source |
| `GET /api/incidents` | All incidents, newest first. Filters: `country`, `type`, `year`, `actor` (substring), `attribution_status` |
| `GET /api/incidents/{id}` | One incident by id |
| `GET /api/stats` | Counts by type, target country, year, and attribution status |
| `GET /api/policies` | Cyber policies (empty list until populated) |
| `GET /api/cert-cooperation` | CERT cooperation records (empty list until populated) |
| `GET /api/agreements` | Cybersecurity agreements (empty list until populated) |
| `GET /dashboard/` | The web dashboard |

Example: `GET /api/incidents?country=Ukraine&type=wiper`

## Data sources

Only publicly documented incidents and policies are used, each with a
source link stored alongside the record (`source_name` + `source_url`
on every row, shown in the dashboard). The seed set draws on sources
such as CISA advisories, FBI attribution statements, and published
incident reporting. Reference trackers and advisory sources for
expanding the dataset:

- [CSIS Significant Cyber Incidents](https://www.csis.org/programs/strategic-technologies-program/significant-cyber-incidents)
- [CFR Cyber Operations Tracker](https://www.cfr.org/cyber-operations)
- [MITRE ATT&CK](https://attack.mitre.org/) (techniques)
- [CERT-In](https://www.cert-in.org.in/) and
  [CISA](https://www.cisa.gov/) advisories
- [UN Open-ended Working Group](https://meetings.unoda.org/open-ended-working-group-on-information-and-communication-technologies-2021)
  cyber norms documents

## Attribution disclaimer

Attribution shown here reflects **public reporting only**. An
`attributed` or `suspected` status means a government, agency, or
reputable public source has made that claim; it is not an independent
finding of this project, and attributions can be disputed or revised
over time. Always follow the per-record source link for the primary
claim and its context.

## License

For research and educational use. Incident and policy facts remain the
property of their respective public sources, which are linked per record.
