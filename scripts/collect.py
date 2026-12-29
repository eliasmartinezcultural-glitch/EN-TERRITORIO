#!/usr/bin/env python3
"""Collect local news references from public RSS/search endpoints."""
from __future__ import annotations

import json
import re
import time
import hashlib
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "config/sources.json").read_text(encoding="utf-8"))
OUT = ROOT / "public/data/news.json"
TIMEOUT = int(CONFIG.get("request_timeout_seconds", 20))
MAX_ITEMS = int(CONFIG.get("max_items", 100))
UA = "EnTerritorioBot/1.0 (+https://github.com/eliasmartinezcultural-glitch/EN-TERRITORIO)"

def clean(value: str) -> str:
    return re.sub(r"\s+", " ", (value or "")).strip()

def normalized(value: str) -> str:
    value = clean(value).lower()
    value = value.replace("á", "a").replace("é", "e").replace("í", "i").replace("ó", "o").replace("ú", "u").replace("ñ", "n")
    return re.sub(r"[^a-z0-9]+", " ", value).strip()

def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/rss+xml, application/xml, application/json"})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as response:
        return response.read()

def parse_date(value: str) -> str:
    if not value:
        return ""
    try:
        return parsedate_to_datetime(value).astimezone(timezone.utc).isoformat()
    except Exception:
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc).isoformat()
        except Exception:
            return ""

def local_match(text: str) -> bool:
    n = normalized(text)
    return "san patricio del chanar" in n or "san patricio del chanar" in n.replace("  ", " ")

def category(text: str) -> str:
    n = normalized(text)
    groups = {
        "Comunidad": ["barrio", "vecino", "comunidad", "escuela", "hospital", "salud", "educacion"],
        "Economía y producción": ["produccion", "empresa", "empleo", "trabajo", "vino", "vitivinicola", "fruticola", "economia", "comercio"],
        "Política y gestión": ["municipio", "intendente", "concejo", "provincia", "gobierno", "obra publica", "licitacion"],
        "Deportes": ["deporte", "futbol", "club", "torneo", "competencia"],
        "Cultura y agenda": ["cultura", "festival", "fiesta", "musica", "teatro", "evento", "turismo"],
        "Seguridad y tránsito": ["ruta", "transito", "policia", "incendio", "accidente", "seguridad"],
    }
    for label, words in groups.items():
        if any(word in n for word in words):
            return label
    return "Actualidad local"

def google_news(query: str) -> list[dict]:
    params = urllib.parse.urlencode({"q": query, "hl": "es-419", "gl": "AR", "ceid": "AR:es-419"})
    url = "https://news.google.com/rss/search?" + params
    root = ET.fromstring(fetch(url))
    items = []
    for item in root.findall(".//item"):
        title = clean(item.findtext("title"))
        link = clean(item.findtext("link"))
        desc = clean(re.sub(r"<[^>]+>", " ", item.findtext("description") or ""))
        source_node = item.find("source")
        source = clean(source_node.text if source_node is not None else "")
        published = parse_date(item.findtext("pubDate") or "")
        combined = " ".join([title, desc])
        if title and link and local_match(combined):
            items.append({
                "title": title, "url": link, "summary": desc[:360],
                "source": source or "Google News (fuente original en el enlace)",
                "published_at": published, "provider": "Google News RSS"
            })
    return items

def gdelt_search() -> list[dict]:
    query = '("San Patricio del Chañar" OR "San Patricio del Chanar")'
    params = urllib.parse.urlencode({
        "query": query, "mode": "ArtList", "format": "json",
        "maxrecords": "50", "sort": "DateDesc", "sourcelang": "Spanish"
    })
    url = "https://api.gdeltproject.org/api/v2/doc/doc?" + params
    payload = json.loads(fetch(url).decode("utf-8"))
    items = []
    for row in payload.get("articles", []):
        title = clean(row.get("title", ""))
        link = clean(row.get("url", ""))
        domain = clean(row.get("domain", ""))
        if title and link and local_match(title):
            items.append({
                "title": title, "url": link, "summary": "",
                "source": domain or "Fuente original",
                "published_at": parse_date(row.get("seendate", "")),
                "provider": "GDELT"
            })
    return items

def main() -> None:
    collected: list[dict] = []
    errors: list[str] = []
    for query in CONFIG.get("search_queries", []):
        try:
            collected.extend(google_news(query))
        except Exception as exc:
            errors.append("Google News RSS: " + type(exc).__name__)
        time.sleep(1)
    try:
        collected.extend(gdelt_search())
    except Exception as exc:
        errors.append("GDELT: " + type(exc).__name__)

    unique = {}
    for item in collected:
        key = hashlib.sha256((item["url"] or normalized(item["title"])).encode("utf-8")).hexdigest()
        if key not in unique:
            item["id"] = key[:16]
            item["category"] = category(item["title"] + " " + item.get("summary", ""))
            item["location"] = "San Patricio del Chañar"
            item["scope"] = "local"
            unique[key] = item

    items = list(unique.values())
    items.sort(key=lambda x: x.get("published_at") or "", reverse=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "edition": CONFIG["edition"],
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "collector": "EN TERRITORIO automático",
        "count": min(len(items), MAX_ITEMS),
        "status": "ok" if items else ("partial" if errors else "empty"),
        "notice": "Recopilación automática de referencias públicas. Consultá la fuente original: la inclusión no implica verificación periodística independiente.",
        "source_errors": errors,
        "items": items[:MAX_ITEMS]
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Referencias locales recopiladas: {payload['count']}; errores de fuentes: {len(errors)}")

if __name__ == "__main__":
    main()
