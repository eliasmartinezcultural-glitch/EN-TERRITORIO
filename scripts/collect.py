#!/usr/bin/env python3
"""EN TERRITORIO — recopilador local resiliente, sin dependencias externas."""
from __future__ import annotations
import hashlib, html, json, re, time, urllib.parse, urllib.request, urllib.error
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "config/sources.json").read_text(encoding="utf-8"))
OUT = ROOT / "public/data/news.json"
ARCHIVE_OUT = ROOT / "public/data/archive.json"
TIMEOUT = int(CONFIG.get("request_timeout_seconds", 10))
MAX_ITEMS = int(CONFIG.get("max_items", 120))
UA = "EN-TERRITORIO/2.0 (+https://github.com/eliasmartinezcultural-glitch/EN-TERRITORIO)"
LOCAL_NAME = "san patricio del chanar"

def clean(value: str) -> str:
    value = html.unescape(re.sub(r"<[^>]*>", " ", value or ""))
    return re.sub(r"\s+", " ", value).strip()

def normalized(value: str) -> str:
    value = clean(value).lower().translate(str.maketrans("áéíóúüñ", "aeiouun"))
    return re.sub(r"[^a-z0-9]+", " ", value).strip()

def local_match(text: str) -> bool:
    return LOCAL_NAME in normalized(text)

def parse_date(value: str) -> str:
    if not value:
        return ""
    value = value.strip()
    try:
        if re.fullmatch(r"\d{8}T\d{6}Z", value):
            dt = datetime.strptime(value, "%Y%m%dT%H%M%SZ").replace(tzinfo=timezone.utc)
        else:
            try:
                dt = parsedate_to_datetime(value)
            except Exception:
                dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat()
    except Exception:
        return ""

def fetch(url: str) -> bytes:
    request = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Accept": "application/rss+xml, application/atom+xml, application/xml, application/json;q=0.9, */*;q=0.5"
    })
    last_error = None
    for attempt in range(2):
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
                return response.read(4_000_000)
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_error = exc
            if attempt < 1:
                time.sleep(1.5)
    raise RuntimeError(type(last_error).__name__ if last_error else "NetworkError")

def safe_url(value: str) -> str:
    try:
        parts = urllib.parse.urlsplit(value.strip())
        if parts.scheme not in ("http", "https") or not parts.netloc:
            return ""
        query = [(k, v) for k, v in urllib.parse.parse_qsl(parts.query, keep_blank_values=True)
                 if not k.lower().startswith("utm_") and k.lower() not in {"fbclid", "gclid", "ocid"}]
        return urllib.parse.urlunsplit((parts.scheme, parts.netloc.lower(), parts.path.rstrip("/") or "/", urllib.parse.urlencode(query), ""))
    except Exception:
        return ""

def domain_of(url: str) -> str:
    try:
        host = urllib.parse.urlsplit(url).netloc.lower()
        return host[4:] if host.startswith("www.") else host
    except Exception:
        return ""

def classify(text: str) -> str:
    """Clasificación temática ponderada; evita que palabras genéricas dominen el resultado."""
    n = normalized(text)
    rules = [
        ("Seguridad y tránsito", ["accidente","choque","colision","siniestro vial","motociclista","transito","ruta","vialidad","incendio","bomberos","policia","robo","delito","fiscalia","imputaron","detuvieron","violencia de genero","violencia familiar"]),
        ("Economía y producción", ["produccion","productores","fruticola","vitivinicola","bodega","cosecha","vendimia","agricola","exportacion","empleo","puestos de trabajo","inversion","empresa","comercio","economia","industria","emprendimiento"]),
        ("Política y gestión", ["municipalidad","municipio","intendente","concejo deliberante","concejo","obra publica","licitacion","presupuesto","ordenanza","gobierno provincial","gestion municipal","servicios publicos"]),
        ("Cultura y agenda", ["festival","fiesta","recital","musica","teatro","muestra","artesania","turismo","agenda","taller","curso","feria","celebracion","artista"]),
        ("Deportes", ["deporte","futbol","torneo","campeonato","club","atletismo","ciclismo","competencia","deportivo"]),
        ("Ambiente y territorio", ["ambiente","rio","agua","suelo","fauna","flora","biodiversidad","contaminacion","residuos","riego","incendio forestal"]),
        ("Comunidad", ["barrio","vecinos","escuela","jardin","hospital","salud","educacion","familia","comunidad","centro de salud","vacunacion","solidaridad"]),
    ]
    scores = []
    for label, phrases in rules:
        score = sum(3 if " " in normalized(term) else 1 for term in phrases if normalized(term) in n)
        scores.append((score, label))
    score, label = max(scores, default=(0, ""))
    return label if score else "Actualidad local"

def relevance_score(title: str, summary: str) -> int:
    text = normalized(title + " " + summary)
    score = 70 if LOCAL_NAME in text else 0
    if "san patricio del chanar" in normalized(title):
        score += 20
    if len(summary) > 80:
        score += 3
    return min(score, 100)

def parse_rss(payload: bytes, provider: str) -> list[dict]:
    root = ET.fromstring(payload)
    found = []
    # RSS 2.0 and Atom feeds
    for node in root.findall(".//item") + root.findall(".//{http://www.w3.org/2005/Atom}entry"):
        def child_text(names):
            for name in names:
                child = node.find(name)
                if child is not None:
                    if child.text:
                        return child.text
                    if child.attrib.get("href"):
                        return child.attrib["href"]
            return ""
        title = clean(child_text(["title", "{http://www.w3.org/2005/Atom}title"]))
        link = child_text(["link", "{http://www.w3.org/2005/Atom}link"])
        if not link:
            link = child_text(["guid"])
        summary = clean(child_text(["description", "summary", "{http://www.w3.org/2005/Atom}summary", "{http://www.w3.org/2005/Atom}content"]))
        date = child_text(["pubDate", "published", "updated", "{http://www.w3.org/2005/Atom}published", "{http://www.w3.org/2005/Atom}updated"])
        source_node = node.find("source")
        source = clean(source_node.text if source_node is not None else "")
        url = safe_url(link)
        if title and url and local_match(title + " " + summary):
            found.append(make_item(title, url, summary, source, parse_date(date), provider))
    return found

def make_item(title: str, url: str, summary: str, source: str, published: str, provider: str) -> dict:
    clean_source = clean(source) or domain_of(url) or "Fuente original"
    host = domain_of(url)
    return {
        "title": clean(title)[:300], "url": safe_url(url), "summary": clean(summary)[:500],
        "source": clean_source, "publisher": clean_source,
        "source_domain": host, "publisher_domain": host if host and host != "news.google.com" else "",
        "link_provider": "agregador" if host == "news.google.com" else "publicacion_directa",
        "published_at": published, "provider": provider,
        "scope": "local", "location": CONFIG.get("edition", "San Patricio del Chañar"),
        "category": classify(title + " " + summary),
        "relevance": relevance_score(title, summary),
        "editorial_status": "referencia_detectada_no_verificada",
        "locality_match": "mencion_explicita"
    }

URL_RESOLUTION_CACHE: dict[str, str] = {}
URL_RESOLUTION_ATTEMPTS = 0
MAX_URL_RESOLUTION_ATTEMPTS = 60


def resolve_publisher_url(value: str) -> str:
    """Resuelve una cantidad acotada de enlaces de Google News; conserva siempre un respaldo."""
    global URL_RESOLUTION_ATTEMPTS
    original = safe_url(value)
    if domain_of(original) != "news.google.com":
        return original
    if original in URL_RESOLUTION_CACHE:
        return URL_RESOLUTION_CACHE[original]
    if URL_RESOLUTION_ATTEMPTS >= MAX_URL_RESOLUTION_ATTEMPTS:
        return original
    URL_RESOLUTION_ATTEMPTS += 1
    request = urllib.request.Request(original, headers={"User-Agent": UA, "Accept": "text/html,*/*;q=0.8"})
    resolved = original
    try:
        with urllib.request.urlopen(request, timeout=min(TIMEOUT, 8)) as response:
            candidate = safe_url(response.geturl())
            if candidate and domain_of(candidate) not in {"news.google.com", "google.com", "www.google.com"}:
                resolved = candidate
    except (urllib.error.URLError, TimeoutError, OSError, ValueError):
        pass
    URL_RESOLUTION_CACHE[original] = resolved
    return resolved

def google_news(query: str) -> list[dict]:
    params = urllib.parse.urlencode({"q": query, "hl": "es-419", "gl": "AR", "ceid": "AR:es-419"})
    root = ET.fromstring(fetch("https://news.google.com/rss/search?" + params))
    items = []
    for node in root.findall(".//item"):
        title = clean(node.findtext("title"))
        link = clean(node.findtext("link"))
        summary = clean(node.findtext("description") or "")
        source_node = node.find("source")
        source = clean(source_node.text if source_node is not None else "")
        published = parse_date(node.findtext("pubDate") or "")
        if title and link and local_match(title + " " + summary):
            publisher_url = resolve_publisher_url(link)
            item = make_item(title, publisher_url, summary, source, published, "Google News RSS")
            if domain_of(publisher_url) != domain_of(link):
                item["aggregator_url"] = safe_url(link)
                item["link_provider"] = "publicacion_resuelta"
                item["publisher_domain"] = domain_of(publisher_url)
            items.append(item)
    return items

def gdelt_search() -> list[dict]:
    query = '"San Patricio del Chañar" OR "San Patricio del Chanar"'
    params = urllib.parse.urlencode({"query": query, "mode": "ArtList", "format": "json", "maxrecords": "75", "sort": "DateDesc", "sourcelang": "Spanish"})
    payload = json.loads(fetch("https://api.gdeltproject.org/api/v2/doc/doc?" + params).decode("utf-8"))
    items = []
    for row in payload.get("articles", []):
        title = clean(row.get("title", ""))
        url = safe_url(row.get("url", ""))
        if title and url and local_match(title):
            items.append(make_item(title, url, "", row.get("domain", ""), parse_date(row.get("seendate", "")), "GDELT"))
    return items

def build_archive(current_items: list[dict], previous_items: list[dict], now: datetime) -> list[dict]:
    merged = {}
    cutoff = now.timestamp() - 365 * 24 * 3600
    for original in previous_items + current_items:
        item = dict(original)
        item["discovered_at"] = item.get("discovered_at") or now.isoformat()
        url = safe_url(item.get("url", ""))
        if not url:
            continue
        key = item.get("id") or hashlib.sha256(url.lower().encode("utf-8")).hexdigest()[:16]
        item["id"] = key
        date_value = item.get("published_at") or item.get("discovered_at")
        try:
            stamp = datetime.fromisoformat(date_value.replace("Z", "+00:00")).timestamp()
        except Exception:
            stamp = now.timestamp()
        if stamp < cutoff:
            continue
        if key not in merged:
            merged[key] = item
        else:
            old = merged[key]
            if len(item.get("summary", "")) > len(old.get("summary", "")):
                old["summary"] = item["summary"]
            if not old.get("published_at") and item.get("published_at"):
                old["published_at"] = item["published_at"]
            providers = set((old.get("provider", "") + " + " + item.get("provider", "")).split(" + "))
            old["provider"] = " + ".join(sorted(x for x in providers if x))
    result = list(merged.values())
    result.sort(key=lambda x: (x.get("published_at") or x.get("discovered_at") or ""), reverse=True)
    return result[:2000]

def title_tokens(value: str) -> set[str]:
    ignored = {"san","patricio","del","chanar","el","la","los","las","de","en","un","una","por","para","con","y"}
    return {w for w in normalized(value).split() if len(w)>2 and w not in ignored}

def attach_coverage(items: list[dict]) -> list[dict]:
    """Group similar headlines; count distinct publications, not independent confirmations."""
    clusters = []
    for item in sorted(items, key=lambda x: x.get("published_at", ""), reverse=True):
        tokens = title_tokens(item.get("title", ""))
        match = None
        if len(tokens) >= 3:
            for cluster in clusters:
                base = title_tokens(cluster[0].get("title", ""))
                union = tokens | base
                similarity = len(tokens & base) / len(union) if union else 0
                if similarity >= 0.52:
                    match = cluster
                    break
        if match is None:
            clusters.append([item])
        else:
            match.append(item)
    for cluster in clusters:
        group_id = hashlib.sha256(normalized(cluster[0].get("title", "")).encode("utf-8")).hexdigest()[:12]
        publications = {}
        for article in cluster:
            name = clean(article.get("source") or domain_of(article.get("url", "")) or "Publicación")
            key = normalized(name) or domain_of(article.get("url", ""))
            if key and key not in publications:
                publications[key] = {"source": name, "title": article.get("title", ""),
                    "url": article.get("url", ""), "summary": article.get("summary", ""),
                    "published_at": article.get("published_at", "")}
        sources = sorted(publications.values(), key=lambda x: x.get("published_at", ""), reverse=True)
        for article in cluster:
            article["coverage_id"] = group_id
            article["coverage_count"] = len(sources)
            article["coverage_sources"] = sources
            article["coverage_level"] = "multiple_publications" if len(sources) > 1 else "single_publication"
            article["coverage_note"] = ("La cantidad indica publicaciones detectadas sobre un tema similar; no equivale a confirmaciones independientes."
                                        if len(sources) > 1 else "Se detectó una publicación para este tema en las fuentes consultadas.")
    return items

def main() -> None:
    collected, errors, provider_health = [], [], []
    queries = CONFIG.get("search_queries", [])
    for query in queries:
        try:
            rows = google_news(query)
            collected.extend(rows)
            provider_health.append({"provider": "Google News RSS", "query": query, "status": "ok", "found": len(rows)})
        except Exception as exc:
            errors.append({"provider": "Google News RSS", "query": query, "error": type(exc).__name__})
            provider_health.append({"provider": "Google News RSS", "query": query, "status": "error", "found": 0})
        time.sleep(0.7)
    try:
        rows = gdelt_search()
        collected.extend(rows)
        provider_health.append({"provider": "GDELT", "status": "ok", "found": len(rows)})
    except Exception as exc:
        errors.append({"provider": "GDELT", "error": type(exc).__name__})
        provider_health.append({"provider": "GDELT", "status": "error", "found": 0})

    unique = {}
    for item in collected:
        url = item["url"]
        key = hashlib.sha256(url.lower().encode("utf-8")).hexdigest()
        if key not in unique:
            item["id"] = key[:16]
            unique[key] = item
        else:
            old = unique[key]
            if len(item.get("summary", "")) > len(old.get("summary", "")):
                old["summary"] = item["summary"]
            if not old.get("published_at") and item.get("published_at"):
                old["published_at"] = item["published_at"]
            if item["provider"] not in old["provider"]:
                old["provider"] += " + " + item["provider"]

    now = datetime.now(timezone.utc)
    items = list(unique.values())
    for item in items:
        item["discovered_at"] = item.get("discovered_at") or now.isoformat()
        try:
            age_hours = (now - datetime.fromisoformat(item["published_at"].replace("Z", "+00:00"))).total_seconds() / 3600
            item["freshness"] = "reciente" if 0 <= age_hours <= 72 else ("fecha_futura" if age_hours < 0 else "archivo")
        except Exception:
            item["freshness"] = "fecha-no-disponible"
    items.sort(key=lambda x: (x.get("published_at") or "", x.get("relevance", 0)), reverse=True)
    items = attach_coverage(items)
    items = items[:MAX_ITEMS]

    try:
        previous = json.loads(ARCHIVE_OUT.read_text(encoding="utf-8")).get("items", [])
    except (FileNotFoundError, json.JSONDecodeError, AttributeError):
        previous = []
    archive = attach_coverage(build_archive(list(unique.values()), previous, now))
    archive_payload = {
        "schema_version": 1,
        "edition": CONFIG.get("edition", "San Patricio del Chañar"),
        "updated_at": now.isoformat(),
        "retention_days": 365,
        "count": len(archive),
        "items": archive
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    ARCHIVE_OUT.write_text(json.dumps(archive_payload, ensure_ascii=False, indent=2), encoding="utf-8")

    payload = {
        "schema_version": 2,
        "edition": CONFIG.get("edition", "San Patricio del Chañar"),
        "generated_at": now.isoformat(),
        "collector": "EN TERRITORIO automático",
        "count": len(items),
        "archive_count": len(archive),
        "status": "ok" if items and not errors else ("partial" if items else ("error" if errors else "empty")),
        "notice": "Referencias recopiladas automáticamente desde fuentes públicas. La inclusión no implica verificación periodística independiente. Consultá siempre la publicación original.",
        "source_errors": errors,
        "source_health": provider_health,
        "stats": {
            "collected": len(collected), "unique": len(unique), "published": len(items),
            "archived": len(archive), "local_only": True,
            "coverage_groups": len({x.get("coverage_id") for x in items if x.get("coverage_id")}),
            "multi_publication_topics": len({x.get("coverage_id") for x in items if x.get("coverage_count", 0) > 1}),
            "category_counts": {category: sum(1 for x in items if x.get("category") == category)
                                for category in sorted({x.get("category", "Actualidad local") for x in items})}
        },
        "items": items
    }
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    metrics = {
        "schema_version": 1, "edition": payload["edition"], "generated_at": now.isoformat(),
        "status": payload["status"], "stats": payload["stats"],
        "source_health": provider_health, "source_errors": errors,
        "multi_publication_topics": [
            {"coverage_id": x.get("coverage_id"), "title": x.get("title"),
             "category": x.get("category"), "coverage_count": x.get("coverage_count"),
             "coverage_sources": x.get("coverage_sources", []), "url": x.get("url")}
            for x in items if x.get("coverage_count", 0) > 1
        ],
        "editorial_note": "Indicador de circulación informativa. No representa verificación independiente."
    }
    (OUT.parent / "metrics.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=2), encoding="utf-8")
    print("EN TERRITORIO:", json.dumps(payload["stats"], ensure_ascii=False))
    print("Estado:", payload["status"], "| fuentes con error:", len(errors))

if __name__ == "__main__":
    main()
