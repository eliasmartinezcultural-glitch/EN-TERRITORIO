import fs from "node:fs/promises";
import { createHash } from "node:crypto";

const root = process.cwd();
const read = async path => JSON.parse(await fs.readFile(root + "/" + path, "utf8"));
const [config, keywords, sources] = await Promise.all([
  read("data/monitoring.json"), read("data/keywords.json"), read("data/sources.json")
]);
const newsPath = root + "/data/news.json";
let news = await read("data/news.json");
if (!Array.isArray(news)) news = [];
const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-AR").replace(/[^a-z0-9]+/g, " ").trim();
const decode = value => String(value || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).trim();
const tag = (block, name) => decode(block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + name + ">", "i"))?.[1] || "");
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value + "T12:00:00Z").getTime());
function localMatch(title) {
  const text = normalize(title);
  for (const item of [...keywords.directPhrases, ...keywords.localEntities]) {
    if (text.includes(normalize(item.phrase))) return item;
  }
  return null;
}
function classify(title) {
  const text = normalize(title);
  const order = ["Policiales","Política","Economía","Deportes","Cultura","Servicios","Sociedad"];
  for (const section of order) {
    const words = keywords.sections[section] || [];
    if (words.some(word => text.includes(normalize(word)))) return section;
  }
  return "Actualidad";
}
function sourceMatch(name) {
  const target = normalize(name);
  return sources.find(source => source.verified === true && source.status === "active" && normalize(source.name) === target) || null;
}
function canonicalFromHtml(html, finalUrl) {
  const patterns = [
    /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i,
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i,
    /<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']+)["']/i
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) {
      try { return new URL(decode(match[1]), finalUrl).href; } catch {}
    }
  }
  return finalUrl;
}
async function resolveOriginalUrl(raw) {
  try {
    const response = await fetch(raw, {redirect:"follow", signal:AbortSignal.timeout(12000), headers:{"User-Agent":"Mozilla/5.0 EN-TERRITORIO news index","Accept":"text/html,application/xhtml+xml"}});
    if (!response.ok) return "";
    const finalUrl = response.url;
    const host = new URL(finalUrl).hostname.toLowerCase();
    if (host === "news.google.com" || host.endsWith(".google.com")) {
      const html = (await response.text()).slice(0, 900000);
      const canonical = canonicalFromHtml(html, finalUrl);
      const canonicalHost = new URL(canonical).hostname.toLowerCase();
      return canonicalHost === "news.google.com" || canonicalHost.endsWith(".google.com") ? "" : canonical;
    }
    const html = (await response.text()).slice(0, 900000);
    const canonical = canonicalFromHtml(html, finalUrl);
    const canonicalHost = new URL(canonical).hostname.toLowerCase();
    return canonicalHost === "news.google.com" || canonicalHost.endsWith(".google.com") ? "" : canonical;
  } catch { return ""; }
}
function dateOnly(raw) {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  const iso = d.toISOString().slice(0,10);
  const age = Date.now() - d.getTime();
  if (age < -86400000 || age > (config.retentionDays || 120) * 86400000) return "";
  return iso;
}
const existingUrls = new Set(news.map(item => {
  try { const u = new URL(item.sourceUrl); u.hash = ""; return u.href; } catch { return ""; }
}));
const existingIds = new Set(news.map(item => item.id));
let scanned = 0, published = 0, rejected = 0;
const candidates = [];
for (const query of config.queries) {
  const feed = new URL("https://news.google.com/rss/search");
  feed.searchParams.set("q", query);
  feed.searchParams.set("hl", config.language || "es-AR");
  feed.searchParams.set("gl", "AR");
  feed.searchParams.set("ceid", "AR:es-419");
  try {
    const response = await fetch(feed, {signal:AbortSignal.timeout(15000), headers:{"User-Agent":"EN-TERRITORIO-local-news-monitor/2.0","Accept":"application/rss+xml, application/xml, text/xml"}});
    if (!response.ok) throw new Error("HTTP " + response.status);
    const xml = await response.text();
    const entries = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0, config.maxItemsPerQuery || 20);
    for (const [, item] of entries) {
      scanned++;
      const title = tag(item, "title");
      const rawUrl = tag(item, "link");
      const sourceLabel = tag(item, "source");
      const pubDate = tag(item, "pubDate");
      const date = dateOnly(pubDate);
      const local = localMatch(title);
      const source = sourceMatch(sourceLabel);
      if (!title || !rawUrl || !date || !local || !source) { rejected++; continue; }
      candidates.push({title,rawUrl,date,source,local,query});
    }
  } catch (error) {
    console.warn("[monitor] Consulta fallida: " + query + " · " + error.message);
  }
}
const unique = new Map();
for (const item of candidates) unique.set(normalize(item.title) + "|" + item.rawUrl, item);
for (const item of [...unique.values()].slice(0, config.maxAutoPublishedPerRun || 40)) {
  const sourceUrl = await resolveOriginalUrl(item.rawUrl);
  if (!sourceUrl || existingUrls.has(sourceUrl)) continue;
  const id = "auto-" + createHash("sha256").update(sourceUrl).digest("hex").slice(0,18);
  if (existingIds.has(id)) continue;
  const sourceName = item.source.name;
  news.push({
    id, status:"published", title:item.title, originalTitle:item.title,
    section:classify(item.title), date:item.date, sourceName, sourceUrl,
    originalAuthor:"No informado en la publicación consultada",
    localScope:item.local.scope,
    tags:["automático","coincidencia local"]
  });
  existingUrls.add(sourceUrl); existingIds.add(id); published++;
}
news.sort((a,b) => String(b.date || "").localeCompare(String(a.date || "")));
await fs.writeFile(newsPath, JSON.stringify(news, null, 2) + "\n");
console.log("[EN TERRITORIO] Consultas: " + config.queries.length + ". Elementos revisados: " + scanned + ". Publicados automáticamente: " + published + ". Descartados por reglas: " + rejected + ". Total en archivo: " + news.length + ".");
