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
const [html, rawNews, rawSources, storyTemplate, rawSections] = await Promise.all([
  read("index.html"),
  read("data/news.json"),
  read("data/sources.json"),
  read("story.html"),
  read("data/sections.json")
]);
const sectionCatalog = JSON.parse(rawSections);
const sections = sectionCatalog.map(item => item.name);
const descriptions = Object.fromEntries(sectionCatalog.map(item => [item.name, item.description || "Coberturas locales"]));
let news = JSON.parse(rawNews)
  .filter(item => item?.status === "published" && item.id && item.title &&
    sections.includes(item.section) && validDate(item.date) &&
    safeUrl(item.sourceUrl) && item.sourceName && item.localScope)
  .sort((a, b) => b.date.localeCompare(a.date));

// No extraer imágenes de sitios de terceros. Solo se muestran imágenes incorporadas
// manualmente con derechos y crédito declarados en la ficha editorial.
news = news.map(item => ({ ...item, imageUrl: item.imageUrl || "", imageCredit: item.imageCredit || "" }));

const sources = JSON.parse(rawSources)
  .filter(item => item?.verified === true && item.status === "active" && item.name && safeUrl(item.url));

const latest = news[0];
const storyPath = id => "./coberturas/" + encodeURIComponent(id) + "/";
const ticker = news.slice(0, 5).map(item =>
  '<a href="' + esc(safeUrl(item.sourceUrl)) + '" target="_blank" rel="noopener noreferrer"><span>' +
  esc(item.section) + '</span>' + esc(item.title) + '</a>'
).join('<i aria-hidden="true">•</i>') || "Todavía no hay coberturas incorporadas.";

const lead = latest
  ? '<div class="lead-story-main"><div class="lead-story-visual">' +
    (latest.imageUrl ? '<div class="lead-story-photo"><img src="' + esc(latest.imageUrl) + '" alt="' + esc(latest.imageAlt || ("Imagen de " + latest.imageCredit)) + '" loading="eager"></div>' : '<div class="lead-story-photo lead-story-photo-placeholder" aria-hidden="true"></div>') +
    '<div class="lead-story-meta"><span class="lead-story-section">' + esc(latest.section.toLocaleUpperCase("es-AR")) + '</span><small>' + esc(formatDate(latest.date)) + '</small><span class="image-credit">' + (latest.imageUrl ? 'IMAGEN · ' + esc(latest.imageCredit||latest.sourceName) : 'ESPACIO FOTOGRÁFICO · 16:9') + '</span></div></div><div class="lead-story-copy"><span class="eyebrow">ÚLTIMA INCORPORACIÓN</span><h2><a href="' + storyPath(latest.id) + '">' +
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
  '<article class="news-card">' + (item.imageUrl ? '<div class="news-card-media"><img class="news-card-image" src="' + esc(item.imageUrl) + '" alt="' + esc(item.imageAlt || ("Imagen de " + item.imageCredit)) + '" loading="lazy"><small>IMAGEN · ' + esc(item.imageCredit||item.sourceName) + '</small></div>' : '<div class="news-card-media"><div class="news-card-placeholder section-' + esc(item.section.toLowerCase().replace(/[^a-z]+/g, '-')) + '" aria-hidden="true"><span>ESPACIO FOTOGRÁFICO</span><small>' + esc(item.section) + '</small></div></div>') + '<div class="news-card-content"><div class="news-card-top"><time datetime="' +
  esc(item.date) + '">' + esc(formatDate(item.date)) + '</time><span class="category">' + esc(item.section) +
  '</span></div><h3><a class="news-card-title-link" href="' + storyPath(item.id) + '">' + esc(item.title) + '</a></h3><p class="local-relevance"><b>LUGAR:</b> ' +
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
    ? '<div class="section-front-photo"><img src="' + esc(lead.imageUrl) + '" alt="' + esc(lead.imageAlt || ("Imagen de " + lead.imageCredit)) + '" loading="lazy"></div>'
    : '<div class="section-front-photo section-front-placeholder" aria-hidden="true"><span>EN TERRITORIO</span><b>' + esc(name.toLocaleUpperCase("es-AR")) + '</b></div>';
  return '<article class="section-front-card"><header><div><span class="eyebrow">SECCIÓN</span><h3>' + esc(name) + '</h3><p>' + esc(descriptions[name]) + '</p></div><button type="button" data-front-section="' + esc(name) + '">VER TODAS ↗</button></header><div class="section-front-lead">' + visual + '<div><time datetime="' + esc(lead.date) + '">' + esc(formatDate(lead.date)) + '</time><h4><a href="' + storyPath(lead.id) + '">' + esc(lead.title) + '</a></h4><small>Fuente: ' + esc(lead.sourceName) + '</small><a href="' + esc(safeUrl(lead.sourceUrl)) + '" target="_blank" rel="noopener noreferrer">LEER EN ORIGEN ↗</a></div></div>' +
    (related.length ? '<div class="section-front-related">' + related.map(item => '<a href="' + esc(storyPath(item.id)) + '" ><span>' + esc(formatDate(item.date)) + ' · ' + esc(item.sourceName) + '</span><b>' + esc(item.title) + '</b></a>').join("") + '</div>' : '') + '</article>';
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
  copyFile("data/sections.json", "dist/data/sections.json"),
  copyFile(".nojekyll", "dist/.nojekyll")
]);
await writeFile("dist/index.html", output, "utf8");

// Generar una ficha HTML independiente por cobertura para indexación, accesibilidad y enlaces compartibles.
const staticStoryContent = item => {
  const source = safeUrl(item.sourceUrl);
  const deck = "Una cobertura vinculada con " + item.localScope + ". Publicada originalmente por " + item.sourceName + ".";
  const summary = item.summary || "Ficha de referencia. Consultá la publicación original para conocer el desarrollo completo.";
  const flag = Array.isArray(item.tags) && item.tags.includes("automático")
    ? '<div class="story-origin-flag">DETECCIÓN AUTOMÁTICA · CONSULTAR Y CONTRASTAR EN LA FUENTE ORIGINAL</div>' : "";
  const photo = item.imageUrl
    ? '<figure class="story-hero"><img src="' + esc(item.imageUrl) + '" alt="' + esc(item.imageAlt) + '" loading="eager"><figcaption>Imagen acreditada a ' + esc(item.imageCredit) + '.</figcaption></figure>'
    : '<div class="story-no-photo">EN TERRITORIO <span>Espacio fotográfico · imagen no disponible en la ficha</span></div>';
  const related = news.filter(n => n.status === "published" && n.id !== item.id && n.section === item.section)
    .sort((a,b) => (b.date || "").localeCompare(a.date || "")).slice(0,3);
  const relatedBlock = related.length
    ? '<section class="story-related"><div class="eyebrow">SEGUIR LEYENDO</div><h2>Más coberturas de ' + esc(item.section) + '</h2><div class="story-related-grid">' +
      related.map(n => '<article><time>' + esc(formatDate(n.date)) + '</time><h3><a href="' + esc(storyPath(n.id)) + '">' + esc(n.title) + '</a></h3><span>' + esc(n.sourceName) + '</span></article>').join("") +
      '</div></section>' : "";
  return '<nav class="story-breadcrumb"><a href="./">Portada</a><span>›</span><span>' + esc(item.section) + '</span></nav>' +
    '<article class="story-article"><header class="story-header"><div class="story-kicker"><span>' + esc(item.section.toLocaleUpperCase("es-AR")) + '</span><time>' + esc(formatDate(item.date)) + '</time></div>' +
    '<h1>' + esc(item.title) + '</h1><p class="story-deck">' + esc(deck) + '</p><div class="story-byline"><span>FICHA DE REFERENCIA · EN TERRITORIO</span><span>PUBLICACIÓN ORIGINAL · ' + esc(item.sourceName.toLocaleUpperCase("es-AR")) + '</span></div>' + flag + '</header>' +
    photo + '<div class="story-body"><p class="story-lead">' + esc(summary) + '</p><div class="story-editorial-note"><b>Sobre esta publicación</b><p>EN TERRITORIO identifica, clasifica y organiza referencias periodísticas vinculadas con San Patricio del Chañar. Esta ficha no reproduce el artículo original ni implica una verificación independiente de todos sus datos. Consultá el medio de origen para acceder al desarrollo completo y su contexto.</p>' +
    '<a class="story-source-button" href="' + esc(source) + '" target="_blank" rel="noopener noreferrer">LEER LA PUBLICACIÓN ORIGINAL ↗</a><div class="story-share-actions"><button id="shareStoryLink" type="button">COMPARTIR FICHA ↗</button><button id="copyStoryLink" type="button">COPIAR ENLACE</button></div></div>' +
    '<section class="story-facts"><h2>Datos de la publicación</h2><dl><div><dt>Sección</dt><dd>' + esc(item.section) + '</dd></div><div><dt>Fecha</dt><dd>' + esc(formatDate(item.date)) + '</dd></div><div><dt>Ámbito local</dt><dd>' + esc(item.localScope) + '</dd></div><div><dt>Medio de origen</dt><dd>' + esc(item.sourceName) + '</dd></div><div><dt>Autoría original</dt><dd>' + esc(item.originalAuthor || "No identificada en la ficha consultada") + '</dd></div></dl></section></div>' +
    relatedBlock + '<footer class="story-end"><span>FIN DE LA FICHA</span><h2>La información continúa en su fuente original.</h2><p>Consultá la publicación completa y su contexto directamente en el medio que la realizó.</p><a href="' + esc(source) + '" target="_blank" rel="noopener noreferrer">IR A LA FUENTE ORIGINAL ↗</a><div class="story-credits"><b>EN TERRITORIO · DIARIO DIGITAL LOCAL</b><span>Selección y organización de coberturas vinculadas con San Patricio del Chañar.</span><span>Diseño y desarrollo: Elías Martínez.</span><span>Los derechos de textos e imágenes corresponden a sus respectivos titulares.</span></div></footer></article>';
};
const canonicalBaseUrl = "https://eliasmartinezcultural-glitch.github.io/EN-TERRITORIO/";
await Promise.all(news.map(async item => {
  const canonical = canonicalBaseUrl + "coberturas/" + encodeURIComponent(item.id) + "/";
  const description = "Ficha de referencia: " + item.title + ". Publicada originalmente por " + item.sourceName + " el " + formatDate(item.date) + ". EN TERRITORIO conserva el enlace a la fuente original.";
  const structured = JSON.stringify({"@context":"https://schema.org","@type":"WebPage","name":item.title + " | EN TERRITORIO","description":description,"url":canonical}).replace(/</g,"\\u003c");
  let page = storyTemplate
    .replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="../../">')
    .replace(/<meta id="storyDescription"[^>]*>/,'<meta id="storyDescription" name="description" content="' + esc(description) + '">')
    .replace(/<meta id="storyOgTitle"[^>]*>/,'<meta id="storyOgTitle" property="og:title" content="' + esc(item.title + " | EN TERRITORIO") + '">')
    .replace(/<meta id="storyOgDescription"[^>]*>/,'<meta id="storyOgDescription" property="og:description" content="' + esc(description) + '">')
    .replace(/<meta id="storyOgUrl"[^>]*>/,'<meta id="storyOgUrl" property="og:url" content="' + esc(canonical) + '">')
    .replace(/<link id="storyCanonical"[^>]*>/,'<link id="storyCanonical" rel="canonical" href="' + esc(canonical) + '">')
    .replace('<title>EN TERRITORIO | Cobertura local</title>','<title>' + esc(item.title) + ' | EN TERRITORIO</title>')
    .replace('<main class="story-shell wrap" id="storyContent"><div class="story-loading">Cargando cobertura…</div></main>','<main class="story-shell wrap" id="storyContent">' + staticStoryContent(item) + '</main>')
    .replace('</head>','<script type="application/ld+json">' + structured + '</script></head>');
  const folder = "dist/coberturas/" + encodeURIComponent(item.id);
  await mkdir(folder,{recursive:true});
  await writeFile(folder + "/index.html",page,"utf8");
}));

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
  ...news.map(item => "  <url><loc>" + siteUrl + "coberturas/" + encodeURIComponent(item.id) + "/</loc><lastmod>" + item.date + "</lastmod></url>"),
  "</urlset>"
].join("\n") + "\n";
await Promise.all([
  writeFile("dist/sitemap.xml", sitemap, "utf8"),
  writeFile("dist/robots.txt", "User-agent: *\nAllow: /\nSitemap: " + siteUrl + "sitemap.xml\n", "utf8")
]);
