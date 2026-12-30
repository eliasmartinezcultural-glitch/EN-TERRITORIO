import json, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"

class SiteTests(unittest.TestCase):
    def test_manifest_is_valid_and_scoped(self):
        manifest = json.loads((PUBLIC / "manifest.webmanifest").read_text(encoding="utf-8"))
        self.assertEqual(manifest["start_url"], "./")
        self.assertEqual(manifest["scope"], "./")
        self.assertEqual(manifest["display"], "standalone")

    def test_manifest_assets_exist(self):
        manifest = json.loads((PUBLIC / "manifest.webmanifest").read_text(encoding="utf-8"))
        for icon in manifest["icons"]:
            self.assertTrue((PUBLIC / icon["src"].replace("./", "")).exists())

    def test_offline_worker_has_network_fallback(self):
        worker = (PUBLIC / "sw.js").read_text(encoding="utf-8")
        self.assertIn("addEventListener('fetch'", worker)
        self.assertIn("caches.match", worker)
        self.assertIn("fetch(request)", worker)

    def test_page_references_local_assets(self):
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        for asset in ["./style/style.css", "./app.js", "./manifest.webmanifest", "./icon.svg"]:
            self.assertIn(asset, page)

    def test_page_has_no_duplicate_html_ids(self):
        import re
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        ids = re.findall(r'\bid="([^"]+)"', page)
        self.assertEqual(len(ids), len(set(ids)))

    def test_daily_newspaper_sections_are_present(self):
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        for section in ['id="clima"', 'id="radar"', 'id="agenda"', 'id="actualidad"', 'id="servicios"', 'id="fuentes"']:
            self.assertIn(section, page)

    def test_weather_module_uses_public_forecast_and_official_alert_link(self):
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        app = (PUBLIC / "app.js").read_text(encoding="utf-8")
        self.assertIn("api.open-meteo.com/v1/forecast", app)
        self.assertIn("smn.gob.ar/alertas", page)
        self.assertIn("weather-forecast", page)

    def test_route_service_links_to_provincial_road_status(self):
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        self.assertIn("w2.dpvneuquen.gov.ar/estadorutas.php", page)

    def test_news_file_is_valid_json(self):
        data = json.loads((PUBLIC / "data/news.json").read_text(encoding="utf-8"))
        self.assertIn("items", data)

    def test_archive_file_is_valid_json(self):
        data = json.loads((PUBLIC / "data/archive.json").read_text(encoding="utf-8"))
        self.assertIn("items", data)
        self.assertEqual(data["retention_days"], 365)

    def test_saved_reading_list_is_exposed(self):
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        app = (PUBLIC / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="saved-toggle"', page)
        self.assertIn("et_saved_stories", app)
        self.assertIn("data-save", app)

    def test_search_reset_and_keyboard_shortcut_are_exposed(self):
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        app = (PUBLIC / "app.js").read_text(encoding="utf-8")
        self.assertIn('id="clear-search"', page)
        self.assertIn("event.key==='/'", app)
        self.assertIn("event.key==='Escape'", app)

    def test_story_sharing_is_exposed(self):
        app = (PUBLIC / "app.js").read_text(encoding="utf-8")
        self.assertIn("function shareStory", app)
        self.assertIn("data-share", app)

    def test_archive_view_is_exposed(self):
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        app = (PUBLIC / "app.js").read_text(encoding="utf-8")
        self.assertIn("archive-toggle", page)
        self.assertIn("./data/archive.json", app)

    def test_service_worker_caches_archive_separately(self):
        worker = (PUBLIC / "sw.js").read_text(encoding="utf-8")
        self.assertIn("data/archive.json", worker)
        self.assertIn("cacheUrl", worker)


    def test_professional_navigation_includes_about_section(self):
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        self.assertIn('href="#acerca"', page)
        self.assertIn('aria-label="Navegación principal"', page)

    def test_story_cards_offer_share_action(self):
        app = (PUBLIC / "app.js").read_text(encoding="utf-8")
        self.assertIn("share-story", app)
        self.assertIn("data-share=", app)

if __name__ == "__main__":
    unittest.main()

    def test_new_design_system_is_separated_in_style_folder(self):
        self.assertTrue((PUBLIC / "style" / "style.css").exists())
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        worker = (PUBLIC / "sw.js").read_text(encoding="utf-8")
        self.assertIn("./styles.css?v=20261230", page)
        self.assertIn("./style/style.css", worker)
