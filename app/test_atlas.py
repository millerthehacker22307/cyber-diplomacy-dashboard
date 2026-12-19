import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.api import app
from app import db

@patch("app.db.get_database_url", return_value=None)
class ArchiveTests(unittest.TestCase):
    client = TestClient(app)

    def test_filters(self, _):
        response = self.client.get("/api/incidents?country=india&q=India&limit=2")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(int(response.headers["X-Total-Count"]), len(db.fetch_incidents(country="India")))
        self.assertEqual(len(response.json()), 2)
        self.assertTrue(all(row["target_country"] == "India" for row in response.json()))

    def test_bounds(self, _):
        for query in ["year=2", "offset=-1", "limit=0", "limit=5001"]:
            self.assertEqual(self.client.get("/api/incidents?" + query).status_code, 422)

    def test_isolation(self, _):
        first = db.fetch_incident(1)
        first["title"] = None
        self.assertTrue(db.fetch_incident(1)["title"])
        self.assertEqual(self.client.get("/api/incidents/0").status_code, 404)
