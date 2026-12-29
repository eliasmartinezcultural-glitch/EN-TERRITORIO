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
        for asset in ["./styles.css", "./app.js", "./manifest.webmanifest", "./icon.svg"]:
            self.assertIn(asset, page)

    def test_news_file_is_valid_json(self):
        data = json.loads((PUBLIC / "data/news.json").read_text(encoding="utf-8"))
        self.assertIn("items", data)

    def test_archive_file_is_valid_json(self):
        data = json.loads((PUBLIC / "data/archive.json").read_text(encoding="utf-8"))
        self.assertIn("items", data)
        self.assertEqual(data["retention_days"], 365)

    def test_archive_view_is_exposed(self):
        page = (PUBLIC / "index.html").read_text(encoding="utf-8")
        app = (PUBLIC / "app.js").read_text(encoding="utf-8")
        self.assertIn("archive-toggle", page)
        self.assertIn("./data/archive.json", app)

    def test_service_worker_caches_archive_separately(self):
        worker = (PUBLIC / "sw.js").read_text(encoding="utf-8")
        self.assertIn("data/archive.json", worker)
        self.assertIn("cacheUrl", worker)

if __name__ == "__main__":
    unittest.main()
