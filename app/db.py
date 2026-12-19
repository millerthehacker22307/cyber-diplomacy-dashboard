"""Data access for the Cyber Diplomacy Research Dashboard.

Two modes, chosen automatically:

* **PostgreSQL mode** — when the ``DATABASE_URL`` environment variable is
  set, records are read from (and, via :mod:`app.ingest`, written to) the
  tables defined in ``schema.sql``.
* **Seed-file fallback** — when ``DATABASE_URL`` is unset, incidents are
  read directly from ``data/seed_incidents.csv`` so the API and dashboard
  work locally with no database installed. The other tables (policies,
  CERT cooperation, agreements) simply return empty lists in this mode;
  no data is invented for them.

Every incident record keeps the ``source_name`` / ``source_url`` of the
public source it came from.
"""

from __future__ import annotations

import csv
from functools import lru_cache
from contextlib import closing
import os
from collections import Counter
from datetime import date, datetime
from pathlib import Path
from typing import Any, Optional

try:  # Optional: load a local .env file if python-dotenv is installed.
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:  # pragma: no cover - dotenv is in requirements.txt
    pass

BASE_DIR = Path(__file__).resolve().parent.parent
SEED_CSV = BASE_DIR / "data" / "seed_incidents.csv"

INCIDENT_FIELDS = [
    "title",
    "incident_date",
    "end_date",
    "incident_type",
    "target_country",
    "target_sector",
    "target_organisation",
    "attributed_actor",
    "attributed_country",
    "attribution_status",
    "summary",
    "impact",
    "latitude",
    "longitude",
    "source_name",
    "source_url",
]

# Tables that can be listed generically (whitelist — never interpolate
# user input into SQL).
LISTABLE_TABLES = ("policies", "cert_cooperation", "agreements")


def get_database_url() -> Optional[str]:
    """Return the configured DATABASE_URL, or None for seed-file mode."""
    url = os.environ.get("DATABASE_URL", "").strip()
    return url or None


def using_database() -> bool:
    return get_database_url() is not None


def _connect():
    """Open a PostgreSQL connection (psycopg2 imported lazily so the
    seed-file fallback works even without the driver installed)."""
    import psycopg2
    from psycopg2.extras import RealDictCursor

    return psycopg2.connect(get_database_url(), cursor_factory=RealDictCursor)


def _serialise(value: Any) -> Any:
    """Convert DB/CSV values into JSON-friendly types."""
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    return value


def _clean_row(row: dict) -> dict:
    return {key: _serialise(value) for key, value in row.items()}


# ---------------------------------------------------------------------------
# Seed CSV
# ---------------------------------------------------------------------------

def load_seed_incidents(csv_path: Path = SEED_CSV) -> list[dict]:
    """Read the verified seed incidents from CSV.

    Rows get sequential ids (1..N) in file order so ``/api/incidents/{id}``
    works in fallback mode. Empty cells become ``None``; coordinates
    become floats.
    """
    incidents: list[dict] = []
    with open(csv_path, newline="", encoding="utf-8") as handle:
        for index, raw in enumerate(csv.DictReader(handle), start=1):
            row: dict[str, Any] = {"id": index}
            for field in INCIDENT_FIELDS:
                value = (raw.get(field) or "").strip()
                if not value:
                    row[field] = None
                elif field in ("latitude", "longitude"):
                    row[field] = float(value)
                else:
                    row[field] = value
            incidents.append(row)
    return incidents


# ---------------------------------------------------------------------------
# Incidents
# ---------------------------------------------------------------------------

@lru_cache(maxsize=1)
def _snapshot(modified_ns: int) -> tuple[dict, ...]:
    return tuple(sorted(load_seed_incidents(), key=lambda row: row["incident_date"] or "", reverse=True))


def _seed():
    return _snapshot(SEED_CSV.stat().st_mtime_ns)


def _matches(incident: dict, filters: dict) -> bool:
    """Python-side filtering for seed-file mode (mirrors the SQL filters)."""
    country = filters.get("country")
    if country and (incident.get("target_country") or "").lower() != country.lower():
        return False
    incident_type = filters.get("type")
    if incident_type and (incident.get("incident_type") or "").lower() != incident_type.lower():
        return False
    status = filters.get("attribution_status")
    if status and (incident.get("attribution_status") or "").lower() != status.lower():
        return False
    actor = filters.get("actor")
    if actor and actor.lower() not in (incident.get("attributed_actor") or "").lower():
        return False
    year = filters.get("year")
    if year is not None and str(incident.get("incident_date") or "")[:4] != str(year):
        return False
    return True


def fetch_incidents(
    country: Optional[str] = None,
    type: Optional[str] = None,
    year: Optional[int] = None,
    actor: Optional[str] = None,
    attribution_status: Optional[str] = None,
) -> list[dict]:
    """Return incidents (newest first), optionally filtered.

    ``country`` / ``type`` / ``attribution_status`` are case-insensitive
    exact matches, ``actor`` is a case-insensitive substring match, and
    ``year`` matches the year of ``incident_date``.
    """
    filters = {
        "country": country,
        "type": type,
        "year": year,
        "actor": actor,
        "attribution_status": attribution_status,
    }

    if not using_database():
        return [row.copy() for row in _seed() if _matches(row, filters)]

    clauses: list[str] = []
    params: list[Any] = []
    if country:
        clauses.append("LOWER(target_country) = LOWER(%s)")
        params.append(country)
    if type:
        clauses.append("LOWER(incident_type) = LOWER(%s)")
        params.append(type)
    if attribution_status:
        clauses.append("LOWER(attribution_status) = LOWER(%s)")
        params.append(attribution_status)
    if actor:
        clauses.append("strpos(lower(attributed_actor), lower(%s)) > 0")
        params.append(actor)
    if year:
        clauses.append("EXTRACT(YEAR FROM incident_date) = %s")
        params.append(year)

    sql = "SELECT * FROM incidents"
    if clauses:
        sql += " WHERE " + " AND ".join(clauses)
    sql += " ORDER BY incident_date DESC, id"

    with closing(_connect()) as conn, conn.cursor() as cur:
        cur.execute(sql, params)
        return [_clean_row(dict(row)) for row in cur.fetchall()]


def fetch_incident(incident_id: int) -> Optional[dict]:
    """Return one incident by id, or None if it does not exist."""
    if not using_database():
        for row in _seed():
            if row["id"] == incident_id:
                return row.copy()
        return None

    with closing(_connect()) as conn, conn.cursor() as cur:
        cur.execute("SELECT * FROM incidents WHERE id = %s", (incident_id,))
        row = cur.fetchone()
        return _clean_row(dict(row)) if row else None


def fetch_stats() -> dict:
    """Aggregate counts over all incidents (works in both modes)."""
    incidents = fetch_incidents()

    def counts(key_fn) -> dict:
        counter = Counter(key_fn(row) for row in incidents)
        counter.pop(None, None)
        return dict(sorted(counter.items(), key=lambda item: (-item[1], str(item[0]))))

    return {
        "total_incidents": len(incidents),
        "by_type": counts(lambda r: r.get("incident_type")),
        "by_country": counts(lambda r: r.get("target_country")),
        "by_year": counts(
            lambda r: str(r["incident_date"])[:4] if r.get("incident_date") else None
        ),
        "by_attribution_status": counts(lambda r: r.get("attribution_status")),
        "data_source": "postgresql" if using_database() else "seed_csv",
    }


# ---------------------------------------------------------------------------
# Policies / CERT cooperation / agreements
# ---------------------------------------------------------------------------

def fetch_table(table: str) -> list[dict]:
    """List all rows of a whitelisted table.

    Returns an empty list in seed-file mode — these datasets are only
    populated in PostgreSQL, and no rows are invented for them.
    """
    if table not in LISTABLE_TABLES:
        raise ValueError(f"Unknown table: {table}")
    if not using_database():
        return []

    with closing(_connect()) as conn, conn.cursor() as cur:
        cur.execute(f"SELECT * FROM {table} ORDER BY id")  # noqa: S608 - whitelisted
        return [_clean_row(dict(row)) for row in cur.fetchall()]


# ---------------------------------------------------------------------------
# Ingestion (used by app.ingest)
# ---------------------------------------------------------------------------

def upsert_incidents(rows: list[dict]) -> int:
    """Insert/update incidents in PostgreSQL, idempotently.

    Conflicts on the schema's ``UNIQUE (title, incident_date)`` constraint
    update the existing row, so re-running ingestion never duplicates data.
    Returns the number of rows processed.
    """
    if not using_database():
        raise RuntimeError(
            "DATABASE_URL is not set — set it before running ingestion, e.g. "
            'export DATABASE_URL="postgresql://localhost/cyber_diplomacy"'
        )

    columns = ", ".join(INCIDENT_FIELDS)
    placeholders = ", ".join(["%s"] * len(INCIDENT_FIELDS))
    updates = ", ".join(
        f"{field} = EXCLUDED.{field}"
        for field in INCIDENT_FIELDS
        if field not in ("title", "incident_date")
    )
    sql = (
        f"INSERT INTO incidents ({columns}) VALUES ({placeholders}) "
        f"ON CONFLICT (title, incident_date) DO UPDATE SET {updates}, "
        "updated_at = now()"
    )

    with closing(_connect()) as conn, conn.cursor() as cur:
        for row in rows:
            cur.execute(sql, [row.get(field) for field in INCIDENT_FIELDS])
        conn.commit()
    return len(rows)
