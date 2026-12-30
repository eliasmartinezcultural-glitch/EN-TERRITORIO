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
function sourceInfo(block) {
  const match = block.match(/<source\b([^>]*)>([\s\S]*?)<\/source>/i);
  const attrs = match?.[1] || "";
  return {name:decode(match?.[2] || ""),url:decode(attrs.match(/\burl=["']([^"']+)["']/i)?.[1] || "")};
}
function localMatch(title) {
  const text = normalize(title);
  for (const item of [...keywords.directPhrases, ...keywords.localEntities]) if (text.includes(normalize(item.phrase))) return item;
  return null;
}
function classify(title) {
  const text = normalize(title);
  for (const section of ["Policiales","Política","Economía","Deportes","Cultura","Servicios","Sociedad"]) {
    if ((keywords.sections[section] || []).some(word => text.includes(normalize(word)))) return section;
  }
  return "Actualidad";
}
function sourceMatch(name) {
  const target = normalize(name);
  return sources.find(source => source.verified === true && source.status === "active" && normalize(source.name) === target) || null;
}
const hostOf = value => { try { return new URL(value).hostname.toLowerCase().replace(/^www\./,""); } catch { return ""; } };
function usableArticleUrl(value, expectedHost) {
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase().replace(/^www\./,"");
    if (!["http:","https:"].includes(u.protocol) || host === "news.google.com" || host.endsWith(".google.com")) return "";
    if (expectedHost && host !== expectedHost && !host.endsWith("." + expectedHost)) return "";
    if (u.pathname === "/" || u.pathname.length < 5) return "";
    u.hash = "";
    for (const key of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(key)) u.searchParams.delete(key);
    return u.href;
  } catch { return ""; }
}
function findPublisherUrl(html, expectedHost) {
  if (!expectedHost) return "";
  const patterns = [
    /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i,
    /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i,
    /<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']+)["']/i
  ];
  for (const pattern of patterns) {
    const url = usableArticleUrl(html.match(pattern)?.[1] || "", expectedHost);
    if (url) return url;
  }
  const candidates = [];
  for (const match of html.matchAll(/(?:href|content)=["'](https?:\/\/[^"']+)["']/gi)) {
    const url = usableArticleUrl(match[1].replace(/&amp;/g,"&"), expectedHost);
    if (url && !candidates.includes(url)) candidates.push(url);
  }
  return candidates.find(url => !/\/(tag|category|author|page|feed)\//i.test(new URL(url).pathname)) || "";
}
async function resolveOriginalUrl(raw, sourceHomepage, description) {
  const expectedHost = hostOf(sourceHomepage);
  try {
    const response = await fetch(raw,{redirect:"follow",signal:AbortSignal.timeout(12000),headers:{"User-Agent":"Mozilla/5.0 (compatible; EN-TERRITORIO/2.1)","Accept":"text/html,application/xhtml+xml"}});
    if (!response.ok) return "";
    const finalUrl = usableArticleUrl(response.url,expectedHost);
    if (finalUrl && hostOf(response.url) === expectedHost) return finalUrl;
    const html = (await response.text()).slice(0,1200000);
    return findPublisherUrl(html,expectedHost) || findPublisherUrl(description || "",expectedHost);
  } catch { return ""; }
}
function dateOnly(raw) {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  const iso = d.toISOString().slice(0,10), age = Date.now() - d.getTime();
  if (age < -86400000 || age > (config.retentionDays || 120) * 86400000) return "";
  return iso;
}
const existingUrls = new Set(news.map(item => {try {const u=new URL(item.sourceUrl);u.hash="";return u.href;}catch{return "";}}));
const existingIds = new Set(news.map(item => item.id));
let scanned=0,rejected=0,candidatesFound=0,resolutionFailed=0,duplicateSkipped=0,published=0;
const rejectedReasons={title:0,url:0,date:0,local:0,source:0}, candidates=[];
for (const query of config.queries) {
  const feed=new URL("https://news.google.com/rss/search");
  feed.searchParams.set("q",query);feed.searchParams.set("hl",config.language||"es-AR");feed.searchParams.set("gl","AR");feed.searchParams.set("ceid","AR:es-419");
  try {
    const response=await fetch(feed,{signal:AbortSignal.timeout(15000),headers:{"User-Agent":"EN-TERRITORIO-local-news-monitor/2.1","Accept":"application/rss+xml, application/xml, text/xml"}});
    if(!response.ok)throw new Error("HTTP "+response.status);
    const xml=await response.text();
    const entries=[...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0,config.maxItemsPerQuery||20);
    for(const [,item] of entries) {
      scanned++;
      const title=tag(item,"title"),rawUrl=tag(item,"link"),date=dateOnly(tag(item,"pubDate"));
      const local=localMatch(title),sourceData=sourceInfo(item),source=sourceMatch(sourceData.name),description=tag(item,"description");
      if(!title||!rawUrl||!date||!local||!source) {
        rejected++;
        if(!title)rejectedReasons.title++;
        if(!rawUrl)rejectedReasons.url++;
        if(!date)rejectedReasons.date++;
        if(!local)rejectedReasons.local++;
        if(!source)rejectedReasons.source++;
        continue;
      }
      candidates.push({title,rawUrl,date,source,local,sourceHomepage:sourceData.url,description});
    }
  } catch(error) {console.warn("[monitor] Consulta fallida: "+query+" · "+error.message);}
}
const unique=new Map();
for(const item of candidates)unique.set(normalize(item.title)+"|"+item.rawUrl,item);
candidatesFound=unique.size;
for(const item of [...unique.values()].slice(0,config.maxAutoPublishedPerRun||40)) {
  const sourceUrl=await resolveOriginalUrl(item.rawUrl,item.sourceHomepage,item.description);
  if(!sourceUrl) {
    resolutionFailed++;
    if(resolutionFailed<=3)console.warn("[monitor] No se pudo resolver enlace original: "+item.source.name+" · "+item.rawUrl);
    continue;
  }
  if(existingUrls.has(sourceUrl)){duplicateSkipped++;continue;}
  const id="auto-"+createHash("sha256").update(sourceUrl).digest("hex").slice(0,18);
  if(existingIds.has(id)){duplicateSkipped++;continue;}
  news.push({id,status:"published",title:item.title,originalTitle:item.title,section:classify(item.title),date:item.date,sourceName:item.source.name,sourceUrl,originalAuthor:"No informado en la publicación consultada",localScope:item.local.scope,tags:["automático","coincidencia local"]});
  existingUrls.add(sourceUrl);existingIds.add(id);published++;
}
news.sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
await fs.writeFile(newsPath,JSON.stringify(news,null,2)+"\n");
console.log("[EN TERRITORIO] Consultas: "+config.queries.length+". Revisados: "+scanned+". Candidatos: "+candidatesFound+". Publicados: "+published+". Enlace original no resuelto: "+resolutionFailed+". Duplicados: "+duplicateSkipped+". Descartados: "+rejected+". Motivos: "+JSON.stringify(rejectedReasons)+". Total: "+news.length+".");
