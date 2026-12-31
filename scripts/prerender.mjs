import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";

const read = path => readFile(path, "utf8");
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const safeUrl = value => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
};
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || "")) &&
  !Number.isNaN(new Date(value + "T12:00:00").getTime());
const formatDate = value => validDate(value)
  ? new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(value + "T12:00:00"))
  : "Fecha no informada";
const sections = ["Actualidad", "Política", "Policiales", "Economía", "Cultura", "Deportes", "Sociedad", "Servicios", "Región"];
const descriptions = {
  "Actualidad": "Lo que está pasando",
  "Política": "Decisiones y gestión",
  "Policiales": "Seguridad y justicia",
  "Economía": "Trabajo y producción",
  "Cultura": "Identidad y comunidad",
  "Deportes": "Clubes y competencias",
  "Sociedad": "La vida cotidiana",
  "Servicios": "Información útil",
  "Región": "Noticias que nos impactan"
};

const [html, rawNews, rawSources] = await Promise.all([
  read("index.html"),
  read("data/news.json"),
  read("data/sources.json")
]);
let news = JSON.parse(rawNews)
  .filter(item => item?.status === "published" && item.id && item.title &&
    sections.includes(item.section) && validDate(item.date) &&
    safeUrl(item.sourceUrl) && item.sourceName && item.localScope)
  .sort((a, b) => b.date.localeCompare(a.date));

const imageCandidates = news.slice(0, 30);
await Promise.all(imageCandidates.map(async item => {
  if (item.imageUrl) return;
  try {
    const response = await fetch(item.sourceUrl, {
      signal: AbortSignal.timeout(7000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; EnTerritorio/1.0)", "Accept": "text/html" }
    });
    if (!response.ok) return;
    const page = await response.text();
    const match = page.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i)
      || page.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i);
    if (!match?.[1]) return;
    const imageUrl = new URL(match[1], item.sourceUrl);
    if (imageUrl.protocol !== "https:") return;
    item.imageUrl = imageUrl.href;
    item.imageCredit = item.sourceName;
  } catch {}
}));
news = news.map(item => ({ ...item, imageUrl: item.imageUrl || "", imageCredit: item.imageCredit || item.sourceName }));

const sources = JSON.parse(rawSources)
  .filter(item => item?.verified === true && item.status === "active" && item.name && safeUrl(item.url));

const latest = news[0];
const ticker = news.slice(0, 5).map(item =>
  '<a href="' + esc(safeUrl(item.sourceUrl)) + '" target="_blank" rel="noopener noreferrer"><span>' +
  esc(item.section) + '</span>' + esc(item.title) + '</a>'
).join('<i aria-hidden="true">•</i>') || "Todavía no hay coberturas incorporadas.";

const lead = latest
  ? '<div class="lead-story-main"><div class="lead-story-visual">' + (latest.imageUrl ? '<img src="' + esc(latest.imageUrl) + '" alt="Imagen publicada por ' + esc(latest.sourceName) + '" loading="eager"><span class="image-credit">IMAGEN · ' + esc(latest.sourceName) + '</span>' : '<span class="lead-placeholder"><b>EN TERRITORIO</b><small>ESPACIO FOTOGRÁFICO · 16:9</small></span>') + '<b>' +
    esc(latest.section.toLocaleUpperCase("es-AR")) + '</b><small>' + esc(formatDate(latest.date)) +
    '</small></div><div class="lead-story-copy"><span class="eyebrow">DESTACADO · ÚLTIMA COBERTURA</span><h2><a href="./story.html?id=' + encodeURIComponent(latest.id) + '">' +
    esc(latest.title) + '</a></h2><p>Publicación original de <b>' + esc(latest.sourceName) +
    '</b>. EN TERRITORIO reúne la referencia y conserva el enlace al medio de origen.</p><a class="lead-source-link" href="' + esc(safeUrl(latest.sourceUrl)) +
    '" target="_blank" rel="noopener noreferrer">LEER EN EL MEDIO ORIGINAL ↗</a></div></div>'
  : '<div class="empty-state"><h3>La portada está preparada.</h3><p>Cuando se incorporen coberturas que cumplan el criterio territorial, aparecerán aquí con su fuente y enlace original.</p></div>';

const deck = sections.map((name, index) => {
  const count = news.filter(item => item.section === name).length;
  return '<button class="deck-card" type="button" data-section="' + esc(name) +
    '"><span class="deck-index">0' + (index + 1) + '</span><span class="deck-name">' + esc(name) +
    '</span><span class="deck-description">' + esc(descriptions[name]) + '</span><span class="deck-count">' +
    count + ' ' + (count === 1 ? "cobertura" : "coberturas") + ' →</span></button>';
}).join("");

const cards = news.slice(0, 12).map(item =>
  '<article class="news-card">' + (item.imageUrl ? '<div class="news-card-media"><img class="news-card-image" src="' + esc(item.imageUrl) + '" alt="Imagen publicada por ' + esc(item.sourceName) + '" loading="lazy"><small>IMAGEN · ' + esc(item.sourceName) + '</small></div>' : '<div class="news-card-media"><div class="news-card-placeholder section-' + esc(item.section.toLowerCase().replace(/[^a-z]+/g, '-')) + '" aria-hidden="true"><span>ESPACIO FOTOGRÁFICO</span><small>' + esc(item.section) + '</small></div></div>') + '<div class="news-card-content"><div class="news-card-top"><time datetime="' +
  esc(item.date) + '">' + esc(formatDate(item.date)) + '</time><span class="category">' + esc(item.section) +
  '</span></div><h3><a class="news-card-title-link" href="./story.html?id=' + encodeURIComponent(item.id) + '">' + esc(item.title) + '</a></h3><p class="local-relevance"><b>LUGAR:</b> ' +
  esc(item.localScope) + '</p><div class="credit-line">Fuente: <b>' + esc(item.sourceName) +
  '</b> · Autoría: ' + esc(item.originalAuthor || "No informada en la publicación") +
  '</div><div class="card-actions"><a class="source-link" href="' + esc(safeUrl(item.sourceUrl)) +
  '" target="_blank" rel="noopener noreferrer">LEER EN EL MEDIO ↗</a></div></div></article>'
).join("") || '<div class="empty-state"><div class="empty-emblem">ET</div><h3>La selección local está lista para crecer.</h3><p>Cuando se incorporen coberturas con fuente y vínculo territorial, vas a encontrarlas acá.</p></div>';

const sectionFronts = sections.map(name => {
  const items = news.filter(item => item.section === name).sort((a, b) => b.date.localeCompare(a.date));
  if (!items.length) return "";
  const lead = items[0];
  const related = items.slice(1, 3);
  const visual = lead.imageUrl
    ? '<img src="' + esc(lead.imageUrl) + '" alt="Imagen publicada por ' + esc(lead.sourceName) + '" loading="lazy">'
    : '<div class="section-front-placeholder"><span>EN TERRITORIO</span><b>' + esc(name.toLocaleUpperCase("es-AR")) + '</b></div>';
  return '<article class="section-front-card"><header><div><span class="eyebrow">SECCIÓN</span><h3>' + esc(name) + '</h3><p>' + esc(descriptions[name]) + '</p></div><button type="button" data-front-section="' + esc(name) + '">VER TODAS ↗</button></header><div class="section-front-lead">' + visual + '<div><time datetime="' + esc(lead.date) + '">' + esc(formatDate(lead.date)) + '</time><h4><a href="./story.html?id=' + encodeURIComponent(lead.id) + '">' + esc(lead.title) + '</a></h4><small>Fuente: ' + esc(lead.sourceName) + '</small><a href="' + esc(safeUrl(lead.sourceUrl)) + '" target="_blank" rel="noopener noreferrer">LEER EN ORIGEN ↗</a></div></div>' +
    (related.length ? '<div class="section-front-related">' + related.map(item => '<a href="' + esc(safeUrl(item.sourceUrl)) + '" target="_blank" rel="noopener noreferrer"><span>' + esc(formatDate(item.date)) + ' · ' + esc(item.sourceName) + '</span><b>' + esc(item.title) + '</b></a>').join("") + '</div>' : '') + '</article>';
}).filter(Boolean).join("") || '<div class="section-front-empty">Las secciones se completarán a medida que se incorporen coberturas con vínculo territorial.</div>';

const sourceCards = sources.map(source =>
  '<article class="source-card"><small>' + esc(String(source.type).toLocaleUpperCase("es-AR")) +
  '</small><h3>' + esc(source.name) + '</h3><p>' + esc(source.description || source.coverage || "") +
  '</p><a href="' + esc(safeUrl(source.url)) + '" target="_blank" rel="noopener noreferrer">VISITAR FUENTE ↗</a></article>'
).join("") || '<div class="source-empty">El directorio se irá completando con fuentes identificadas.</div>';

const localDateParts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
const localToday = ["year", "month", "day"].map(type => localDateParts.find(part => part.type === type)?.value || "").join("-");

const replacements = {
  "<!--ET_PRERENDER_LATEST-->": ticker,
  "<!--ET_PRERENDER_LEAD-->": lead,
  "<!--ET_PRERENDER_DECK-->": deck,
  "<!--ET_PRERENDER_SECTION_FRONTS-->": sectionFronts,
  "<!--ET_PRERENDER_NEWS-->": cards,
  "<!--ET_PRERENDER_SOURCES-->": sourceCards,
  "<!--ET_PRERENDER_TOTAL_NEWS-->": String(news.length),
  "<!--ET_PRERENDER_TOTAL_SOURCES-->": String(sources.length),
  "<!--ET_PRERENDER_DIRECTORY_COUNT-->": String(sources.length),
  "<!--ET_PRERENDER_LATEST_DATE-->": latest ? esc(new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short" }).format(new Date(latest.date + "T12:00:00")).toLocaleUpperCase("es-AR")) : "—",
  "<!--ET_PRERENDER_EDITION_DATE-->": "EDICIÓN · " + esc(formatDate(localToday).toLocaleUpperCase("es-AR")),
  "<!--ET_PRERENDER_RESULTS_COUNT-->": news.length + (news.length === 1 ? " resultado" : " resultados")
};

let output = html;
for (const [marker, value] of Object.entries(replacements)) {
  if (!output.includes(marker)) throw new Error("Falta el marcador de portada: " + marker);
  output = output.replace(marker, () => value);
}
await mkdir("dist/data", { recursive: true });
await Promise.all([
  copyFile("styles.css", "dist/styles.css"),
  copyFile("app.js", "dist/app.js"),
  copyFile("story.html", "dist/story.html"),
  copyFile("story.js", "dist/story.js"),
  copyFile("story.css", "dist/story.css"),
  writeFile("dist/data/news.json", JSON.stringify(news, null, 2) + "\n", "utf8"),
  copyFile("data/sources.json", "dist/data/sources.json"),
  copyFile(".nojekyll", "dist/.nojekyll")
]);
await writeFile("dist/index.html", output, "utf8");
console.log("[EN TERRITORIO] Build público: " + news.length + " coberturas, " + sources.length + " fuentes, " + news.filter(item => item.imageUrl).length + " imágenes y portadas por sección en dist/.");


const xmlEsc = value => String(value ?? "").replace(/[&<>"]/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
}[char]));
const feedItems = news.slice(0, 50).map(item => [
  "    <item>",
  "      <title>" + xmlEsc(item.title) + "</title>",
  "      <link>" + xmlEsc(safeUrl(item.sourceUrl)) + "</link>",
  "      <guid isPermaLink=\"false\">" + xmlEsc(item.id) + "</guid>",
  "      <pubDate>" + new Date(item.date + "T12:00:00Z").toUTCString() + "</pubDate>",
  "      <category>" + xmlEsc(item.section) + "</category>",
  "      <description>" + xmlEsc("Fuente: " + item.sourceName + " · Vínculo local: " + item.localScope) + "</description>",
  "    </item>"
].join("\n")).join("\n");
const feed = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
  "  <channel>",
  "    <title>EN TERRITORIO · San Patricio del Chañar</title>",
  "    <link>https://eliasmartinezcultural-glitch.github.io/EN-TERRITORIO/</link>",
  "    <description>Índice de coberturas periodísticas vinculadas con San Patricio del Chañar. Cada elemento enlaza a su fuente original.</description>",
  "    <language>es-AR</language>",
  '    <atom:link href="https://eliasmartinezcultural-glitch.github.io/EN-TERRITORIO/feed.xml" rel="self" type="application/rss+xml" />',
  "    <lastBuildDate>" + new Date().toUTCString() + "</lastBuildDate>",
  feedItems,
  "  </channel>",
  "</rss>"
].join("\n") + "\n";
await writeFile("dist/feed.xml", feed, "utf8");

const siteUrl = "https://eliasmartinezcultural-glitch.github.io/EN-TERRITORIO/";
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  "  <url><loc>" + siteUrl + "</loc><lastmod>" + localToday + "</lastmod></url>",
  ...news.map(item => "  <url><loc>" + siteUrl + "story.html?id=" + encodeURIComponent(item.id) + "</loc><lastmod>" + item.date + "</lastmod></url>"),
  "</urlset>"
].join("\n") + "\n";
await Promise.all([
  writeFile("dist/sitemap.xml", sitemap, "utf8"),
  writeFile("dist/robots.txt", "User-agent: *\nAllow: /\nSitemap: " + siteUrl + "sitemap.xml\n", "utf8")
]);
