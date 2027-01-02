#!/usr/bin/env python3
"""Hourly RSS monitor for EN TERRITORIO. Collects leads; never publishes articles."""
import datetime as dt
import html
import json
import os
import re
import sys
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

ROOT = Path(__file__).resolve().parents[1]
SOURCES_FILE = ROOT / "data" / "sources.json"
KEYWORDS_FILE = ROOT / "data" / "keywords.json"
INBOX_FILE = ROOT / "data" / "inbox.json"
MAX_ITEMS = 1000
TIMEOUT = 25

def norm(value):
    value = html.unescape(str(value or ""))
    value = unicodedata.normalize("NFKD", value)
    value = "".join(ch for ch in value if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", value.lower()).strip()

def clean_text(value):
    value = re.sub(r"<[^>]+>", " ", str(value or ""))
    return re.sub(r"\s+", " ", html.unescape(value)).strip()

def local_name(tag):
    return tag.rsplit("}", 1)[-1].lower()

def child_text(node, names):
    wanted = set(names)
    for child in list(node):
        if local_name(child.tag) in wanted:
            if local_name(child.tag) == "link":
                href = child.attrib.get("href")
                if href:
                    return href.strip()
            return "".join(child.itertext()).strip()
    return ""

def canonical_url(url):
    try:
        parts = urlsplit((url or "").strip())
        if parts.scheme not in ("http", "https") or not parts.netloc:
            return ""
        return urlunsplit((parts.scheme, parts.netloc.lower(), parts.path.rstrip("/") or "/", "", ""))
    except Exception:
        return ""

def parse_feed(xml_bytes):
    root = ET.fromstring(xml_bytes)
    entries = []
    for node in root.iter():
        if local_name(node.tag) not in ("item", "entry"):
            continue
        title = clean_text(child_text(node, ("title",)))
        link = canonical_url(child_text(node, ("link",)))
        if not link:
            for child in list(node):
                if local_name(child.tag) == "link" and child.attrib.get("href"):
                    link = canonical_url(child.attrib["href"])
                    if link:
                        break
        summary = clean_text(child_text(node, ("description", "summary", "content", "encoded")))
        published = child_text(node, ("pubdate", "published", "updated", "date"))
        guid = child_text(node, ("guid", "id"))
        if title and link:
            entries.append({"title": title, "url": link, "summary": summary[:1600], "publishedRaw": published, "guid": guid})
    return entries

def parse_date(raw):
    if not raw:
        return None
    raw = raw.strip()
    try:
        from email.utils import parsedate_to_datetime
        value = parsedate_to_datetime(raw)
        if value.tzinfo is None:
            value = value.replace(tzinfo=dt.timezone.utc)
        return value.astimezone(dt.timezone.utc).isoformat()
    except Exception:
        pass
    try:
        value = dt.datetime.fromisoformat(raw.replace("Z", "+00:00"))
        if value.tzinfo is None:
            value = value.replace(tzinfo=dt.timezone.utc)
        return value.astimezone(dt.timezone.utc).isoformat()
    except Exception:
        return None

def match_item(text, rules):
    normalized = norm(text)
    if any(norm(term) in normalized for term in rules.get("rejectTerms", [])):
        return None
    local = [term for term in rules.get("localityAnchors", []) if norm(term) in normalized]
    regional = [term for term in rules.get("regionalAnchors", []) if norm(term) in normalized]
    topics = []
    for topic, terms in rules.get("topics", {}).items():
        found = [term for term in terms if norm(term) in normalized]
        if found:
            topics.append({"topic": topic, "terms": found[:8]})
    if not local and not regional:
        return None
    if not local and not topics:
        return None
    return {"localityMatches": local[:10], "regionalMatches": regional[:10], "topicMatches": topics}

def fetch(url):
    request = urllib.request.Request(url, headers={
        "User-Agent": "EN-TERRITORIO-Monitor/1.0 (+https://github.com/eliasmartinezcultural-glitch/EN-TERRITORIO)",
        "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"
    })
    with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
        return response.read(5_000_000)

def main():
    sources = json.loads(SOURCES_FILE.read_text(encoding="utf-8"))["sources"]
    keywords = json.loads(KEYWORDS_FILE.read_text(encoding="utf-8"))
    inbox = json.loads(INBOX_FILE.read_text(encoding="utf-8")) if INBOX_FILE.exists() else {"schemaVersion":"1.0","updatedAt":None,"items":[]}
    existing = {canonical_url(item.get("url")) for item in inbox.get("items", [])}
    now = dt.datetime.now(dt.timezone.utc)
    cutoff = now - dt.timedelta(days=int(keywords.get("rules", {}).get("maxAgeDays", 14)))
    added = 0
    errors = []
    for source in sources:
        feed_url = source.get("feedUrl")
        if not source.get("enabled") or not feed_url:
            continue
        try:
            entries = parse_feed(fetch(feed_url))
            for entry in entries:
                url = canonical_url(entry["url"])
                if not url or url in existing:
                    continue
                published_at = parse_date(entry.get("publishedRaw"))
                if published_at:
                    parsed = dt.datetime.fromisoformat(published_at)
                    if parsed < cutoff:
                        continue
                match = match_item(entry["title"] + " " + entry["summary"], keywords)
                if not match:
                    continue
                inbox.setdefault("items", []).append({
                    "id": re.sub(r"[^a-z0-9]+", "-", url.lower()).strip("-")[-120:],
                    "status": "pending_review",
                    "title": entry["title"],
                    "summary": entry["summary"],
                    "url": url,
                    "publishedAt": published_at,
                    "firstSeenAt": now.isoformat(),
                    "sourceId": source["id"],
                    "sourceName": source["name"],
                    "sourceType": source["type"],
                    "trust": source["trust"],
                    "matches": match,
                    "editorialNote": "Pista detectada automáticamente. Leer la fuente original, verificar relevancia local y contrastar antes de redactar o publicar."
                })
                existing.add(url)
                added += 1
        except Exception as exc:
            errors.append({"sourceId": source.get("id"), "error": str(exc)[:300]})
    inbox["items"] = inbox.get("items", [])[-MAX_ITEMS:]
    run_summary = {"checkedAt": now.isoformat(), "sourcesConfigured": sum(1 for s in sources if s.get("enabled") and s.get("feedUrl")), "newCandidates": added, "errors": errors}
    if added:
        inbox["updatedAt"] = now.isoformat()
        inbox["lastRun"] = run_summary
        INBOX_FILE.write_text(json.dumps(inbox, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(run_summary, ensure_ascii=False, indent=2))
    # If no candidate was found, leave the repository untouched; failures remain visible in the Actions log.
    if errors:
        print("Advertencia: revisar las fuentes con error en los registros de esta ejecución.", file=sys.stderr)
        configured = run_summary["sourcesConfigured"]
        if configured and len(errors) >= configured:
            raise SystemExit("Todas las fuentes RSS configuradas fallaron en esta ejecución.")

if __name__ == "__main__":
    main()
