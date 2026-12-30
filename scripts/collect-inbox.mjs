import fs from "node:fs/promises";
const root = process.cwd();
const config = JSON.parse(await fs.readFile(root + "/data/monitoring.json", "utf8"));
const inboxPath = root + "/data/inbox.json";
let inbox = [];
try { inbox = JSON.parse(await fs.readFile(inboxPath, "utf8")); } catch {}
if (!Array.isArray(inbox)) inbox = [];
const decode = (s = "") => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).trim();
function tag(block, name) { const re = new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + name + ">", "i"); return decode(block.match(re)?.[1] || ""); }
function classify(text) {
 const t = text.toLocaleLowerCase("es-AR");
 const rules = [
 ["Policiales", /\b(policial|polic[ií]a|fiscal[ií]a|delito|robo|asalto|detenid|imputad|allanamiento|choque|siniestro|accidente|herid|investigaci[oó]n judicial|justicia)\b/],
 ["Política", /\b(intendente|concejo|concejal|municipalidad|elecci[oó]n|candidato|candidata|gesti[oó]n|ordenanza|gobierno)\b/],
 ["Economía", /\b(econom[ií]a|producci[oó]n|productor|empresa|inversi[oó]n|empleo|trabajo|comercio|petr[oó]leo|vaca muerta|ypf|exportaci[oó]n|industria)\b/],
 ["Deportes", /\b(deporte|f[uú]tbol|club|torneo|campeonato|atleta|deportista|voley|v[oó]ley|rally)\b/],
 ["Cultura", /\b(cultura|cultural|m[uú]sica|artista|festival|fiesta|teatro|libro|muestra|artesan[ií]a|patrimonio)\b/],
 ["Servicios", /\b(corte de agua|corte de luz|servicio|recolecci[oó]n|tr[aá]nsito|ruta cortada|turnos|hospital|salud|escuela|educaci[oó]n|alerta|pron[oó]stico)\b/],
 ["Sociedad", /\b(vecin|comunidad|barrio|bomberos|escuela|familia|inaugur|obra p[uú]blica|vivienda|salud|solidaridad)\b/]
 ];
 return rules.find(([, re]) => re.test(t))?.[0] || "Actualidad";
}
function normalizeUrl(raw) {
 try { const u = new URL(raw); u.hash = ""; for (const key of [...u.searchParams.keys()]) if (/utm_|gclid|fbclid/i.test(key)) u.searchParams.delete(key); return u.href; } catch { return ""; }
}
async function resolveArticleUrl(raw) {
 const original = normalizeUrl(raw);
 if (!original) return "";
 try {
  const response = await fetch(original, { redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 EN-TERRITORIO news monitor" } });
  return normalizeUrl(response.url) || original;
 } catch { return original; }
}
function keyFor(x) { return x.title.toLocaleLowerCase("es-AR").replace(/[^\p{L}\p{N}]+/gu, " ").trim() + "|" + x.sourceUrl; }
const cutoff = Date.now() - config.retentionDays * 86400000;
inbox = inbox.filter(x => new Date(x.discoveredAt || 0).getTime() >= cutoff);
const known = new Set(inbox.map(keyFor));
let added = 0;
for (const query of config.queries) {
 const feed = new URL("https://news.google.com/rss/search");
 feed.searchParams.set("q", query); feed.searchParams.set("hl", config.language || "es-AR"); feed.searchParams.set("gl", "AR"); feed.searchParams.set("ceid", "AR:es-419");
 try {
  const response = await fetch(feed, { headers: { "User-Agent": "EN-TERRITORIO-local-news-monitor/1.0", "Accept": "application/rss+xml, application/xml, text/xml" } });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const xml = await response.text();
  const entries = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0, config.maxItemsPerQuery || 30);
  for (const [, item] of entries) {
   const title = tag(item, "title").trim();
   const sourceUrl = await resolveArticleUrl(tag(item, "link"));
   const description = tag(item, "description").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
   const sourceName = tag(item, "source") || "Fuente no identificada";
   const pubDate = tag(item, "pubDate");
   if (!title || !sourceUrl) continue;
   const key = keyFor({ title, sourceUrl });
   if (known.has(key)) continue;
   known.add(key);
   const date = new Date(pubDate);
   inbox.push({id:"rss-"+Buffer.from(key).toString("base64url").slice(0,22),title,originalTitle:title,sourceName,sourceUrl,description,publishedAt:Number.isNaN(date.getTime())?"":date.toISOString(),discoveredAt:new Date().toISOString(),suggestedSection:classify(title+" "+description),classificationStatus:"suggested-not-verified",editorialStatus:"pending-review",query});
   added++;
  }
 } catch (error) { console.warn('[monitor] Falló consulta "' + query + '": ' + error.message); }
}
inbox.sort((a,b)=>new Date(b.discoveredAt)-new Date(a.discoveredAt));
await fs.writeFile(inboxPath,JSON.stringify(inbox.slice(0,600),null,2)+"\n");
console.log("Bandeja: "+inbox.length+" candidatos. Nuevos: "+added+". Ninguno se publica automáticamente.");
