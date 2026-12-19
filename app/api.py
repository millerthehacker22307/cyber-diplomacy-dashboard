"""FastAPI application for the Cyber Diplomacy Research Dashboard.

Run:
    uvicorn app.api:app --reload

Then open http://127.0.0.1:8000/dashboard/ for the web dashboard, or
http://127.0.0.1:8000/docs for the interactive API documentation.

With ``DATABASE_URL`` set, data comes from PostgreSQL; without it, the
API serves the verified seed CSV directly (see :mod:`app.db`).
"""

from __future__ import annotations

from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Query, Response
from fastapi.staticfiles import StaticFiles

from app import db

BASE_DIR = Path(__file__).resolve().parent.parent
DASHBOARD_DIR = BASE_DIR / "dashboard"

app = FastAPI(
    title="Cyber Diplomacy Research Dashboard",
    description=(
        "Publicly documented cyber incidents, cyber policies, CERT "
        "cooperation and cybersecurity agreements — every record tied "
        "to a public source."
    ),
    version="1.0.0",
)


@app.get("/")
def root() -> dict:
    """Health / service information."""
    return {
        "service": "Cyber Diplomacy Research Dashboard",
        "version": "1.0.0",
        "status": "ok",
        "data_source": "postgresql" if db.using_database() else "seed_csv",
        "dashboard": "/dashboard/",
        "endpoints": [
            "/api/incidents",
            "/api/incidents/{id}",
            "/api/stats",
            "/api/policies",
            "/api/cert-cooperation",
            "/api/agreements",
        ],
    }


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/api/incidents")
def list_incidents(
    response: Response,
    q: Optional[str] = Query(None, max_length=250),
    limit: Optional[int] = Query(None, ge=1, le=5000),
    offset: int = Query(0, ge=0, le=10000000),
    country: Optional[str] = Query(None, description="Target country (exact, case-insensitive)"),
    type: Optional[str] = Query(None, description="Incident type, e.g. ransomware, wiper, theft"),
    year: Optional[int] = Query(None, ge=1000, le=9999, description="Year of the incident date"),
    actor: Optional[str] = Query(None, description="Attributed actor (substring, case-insensitive)"),
    attribution_status: Optional[str] = Query(
        None, description="confirmed | attributed | suspected | unknown | disputed"
    ),
) -> list[dict]:
    """List incidents, newest first, with optional filters."""
    rows = db.fetch_incidents(
        country=country,
        type=type,
        year=year,
        actor=actor,
        attribution_status=attribution_status,
    )

    if q:
        fields = ("title", "target_organisation", "target_country", "attributed_actor", "summary")
        needle = q.lower()
        rows = [row for row in rows if needle in " ".join(str(row.get(k) or "") for k in fields).lower()]
    response.headers["X-Total-Count"] = str(len(rows))
    return rows[offset:offset + limit if limit else None]


@app.get("/api/incidents/{incident_id}")
def get_incident(incident_id: int) -> dict:
    """Return a single incident by id."""
    incident = db.fetch_incident(incident_id)
    if incident is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident


@app.get("/api/stats")
def stats() -> dict:
    """Counts by incident type, target country, year and attribution status."""
    return db.fetch_stats()


@app.get("/api/policies")
def list_policies() -> list[dict]:
    """Cyber policies (PostgreSQL only; empty list in seed-file mode)."""
    return db.fetch_table("policies")


@app.get("/api/cert-cooperation")
def list_cert_cooperation() -> list[dict]:
    """CERT-to-CERT cooperation records (empty list in seed-file mode)."""
    return db.fetch_table("cert_cooperation")


@app.get("/api/agreements")
def list_agreements() -> list[dict]:
    """Cybersecurity agreements (empty list in seed-file mode)."""
    return db.fetch_table("agreements")


# Serve the static dashboard (index.html, app.js, style.css, data/).
# Mounted last so it never shadows the API routes above.
if DASHBOARD_DIR.is_dir():
    app.mount(
        "/dashboard",
        StaticFiles(directory=str(DASHBOARD_DIR), html=True),
        name="dashboard",
    )
