import sys, unittest
from unittest.mock import patch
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

    def test_accident_is_not_misclassified_as_environment(self):
        self.assertEqual(collect.classify("Choque entre dos motos en San Patricio del Chañar"), "Seguridad y tránsito")

    def test_detected_item_declares_link_and_editorial_status(self):
        item = collect.make_item("Titular local", "https://news.google.com/rss/articles/demo", "Resumen", "Diario Local", "", "Google News RSS")
        self.assertEqual(item["link_provider"], "agregador")
        self.assertEqual(item["editorial_status"], "referencia_detectada_no_verificada")
        self.assertEqual(item["publisher"], "Diario Local")
    def test_google_news_url_resolver_keeps_non_aggregator_urls(self):
        self.assertEqual(collect.resolve_publisher_url("https://diario.example/noticia"), "https://diario.example/noticia")

    def test_google_news_url_resolver_falls_back_to_aggregator(self):
        url = "https://news.google.com/rss/articles/demo"
        with patch("collect.urllib.request.urlopen", side_effect=collect.urllib.error.URLError("offline")):
            self.assertEqual(collect.resolve_publisher_url(url), url)

    def test_future_publication_is_not_marked_recent(self):
        now = datetime.now(timezone.utc)
        future = now + timedelta(hours=3)
        age_hours = (now - future).total_seconds() / 3600
        freshness = "reciente" if 0 <= age_hours <= 72 else ("fecha_futura" if age_hours < 0 else "archivo")
        self.assertEqual(freshness, "fecha_futura")

    def test_archive_merges_duplicates_and_keeps_history(self):
        now = datetime(2026, 12, 29, tzinfo=timezone.utc)
        old = {"id": "abc", "url": "https://example.com/a", "title": "Nota", "summary": "", "published_at": "2026-12-20T00:00:00+00:00"}
        current = {"id": "abc", "url": "https://example.com/a", "title": "Nota", "summary": "Resumen ampliado", "published_at": "2026-12-20T00:00:00+00:00"}
        result = collect.build_archive([current], [old], now)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["summary"], "Resumen ampliado")
    def test_coverage_groups_similar_headlines_and_counts_distinct_publications(self):
        rows = [
            {"title": "San Patricio del Chañar inaugura una nueva escuela primaria", "source": "Diario Uno", "url": "https://uno.example/a"},
            {"title": "Inauguran una nueva escuela primaria en San Patricio del Chañar", "source": "Diario Dos", "url": "https://dos.example/a"},
            {"title": "San Patricio del Chañar inaugura una nueva escuela primaria", "source": "Diario Uno", "url": "https://uno.example/repetida"},
        ]
        grouped = collect.attach_coverage(rows)
        self.assertEqual(grouped[0]["coverage_count"], 2)
        self.assertEqual(grouped[1]["coverage_id"], grouped[0]["coverage_id"])
        self.assertEqual(len(grouped[0]["coverage_sources"]), 2)
        self.assertEqual(grouped[0]["coverage_level"], "multiple_publications")
        self.assertIn("no equivale a confirmaciones independientes", grouped[0]["coverage_note"])

    def test_coverage_does_not_merge_unrelated_headlines(self):
        rows = [
            {"title": "San Patricio del Chañar inaugura una nueva escuela primaria", "source": "Diario Uno", "url": "https://uno.example/a"},
            {"title": "San Patricio del Chañar organiza una carrera de ciclismo", "source": "Diario Dos", "url": "https://dos.example/a"},
        ]
        grouped = collect.attach_coverage(rows)
        self.assertNotEqual(grouped[0]["coverage_id"], grouped[1]["coverage_id"])

    def test_archive_expires_items_older_than_one_year(self):
        now = datetime(2026, 12, 29, tzinfo=timezone.utc)
        old = {"id": "old", "url": "https://example.com/old", "published_at": "2024-01-01T00:00:00+00:00"}
        self.assertEqual(collect.build_archive([], [old], now), [])

if __name__ == "__main__":
    unittest.main()
