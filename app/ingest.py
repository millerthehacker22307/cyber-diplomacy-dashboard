"""Load the verified seed incidents into PostgreSQL.

Usage:
    export DATABASE_URL="postgresql://localhost/cyber_diplomacy"
    psql "$DATABASE_URL" -f schema.sql     # once, creates the tables
    python -m app.ingest                   # safe to re-run (upsert)

The source of truth is ``data/seed_incidents.csv``: publicly documented
incidents, each with a ``source_url``. Rows are upserted on
``(title, incident_date)``, so running this twice never duplicates data.
"""

from __future__ import annotations

import sys

from app.db import SEED_CSV, get_database_url, load_seed_incidents, upsert_incidents


def main() -> int:
    if not get_database_url():
        print(
            "DATABASE_URL is not set. Set it first, e.g.:\n"
            '  export DATABASE_URL="postgresql://localhost/cyber_diplomacy"\n'
            "Then apply schema.sql and re-run: python -m app.ingest",
            file=sys.stderr,
        )
        return 2

    rows = load_seed_incidents()
    # Drop the fallback-mode ids; PostgreSQL assigns its own BIGSERIAL ids.
    for row in rows:
        row.pop("id", None)

    count = upsert_incidents(rows)
    print(f"Upserted {count} incidents from {SEED_CSV.name} into PostgreSQL.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
