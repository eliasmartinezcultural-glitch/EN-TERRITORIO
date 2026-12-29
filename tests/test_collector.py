import sys, unittest
from datetime import datetime, timezone, timedelta
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import collect

class CollectorTests(unittest.TestCase):
    def test_local_name_with_accents(self):
        self.assertTrue(collect.local_match("San Patricio del Chañar anunció una actividad"))
    def test_local_name_without_accents(self):
        self.assertTrue(collect.local_match("San Patricio del Chanar noticias"))
    def test_reject_unrelated_city(self):
        self.assertFalse(collect.local_match("Centenario y Neuquén"))
    def test_gdelt_date(self):
        self.assertEqual(collect.parse_date("20261229T120000Z"), "2026-12-29T12:00:00+00:00")
    def test_url_tracking_cleanup(self):
        self.assertEqual(collect.safe_url("https://EXAMPLE.com/a?utm_source=x&ok=1#frag"), "https://example.com/a?ok=1")
    def test_category(self):
        self.assertEqual(collect.classify("La escuela del barrio organiza un encuentro"), "Comunidad")
    def test_archive_merges_duplicates_and_keeps_history(self):
        now = datetime(2026, 12, 29, tzinfo=timezone.utc)
        old = {"id": "abc", "url": "https://example.com/a", "title": "Nota", "summary": "", "published_at": "2026-12-20T00:00:00+00:00"}
        current = {"id": "abc", "url": "https://example.com/a", "title": "Nota", "summary": "Resumen ampliado", "published_at": "2026-12-20T00:00:00+00:00"}
        result = collect.build_archive([current], [old], now)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["summary"], "Resumen ampliado")
    def test_archive_expires_items_older_than_one_year(self):
        now = datetime(2026, 12, 29, tzinfo=timezone.utc)
        old = {"id": "old", "url": "https://example.com/old", "published_at": "2024-01-01T00:00:00+00:00"}
        self.assertEqual(collect.build_archive([], [old], now), [])

if __name__ == "__main__":
    unittest.main()
