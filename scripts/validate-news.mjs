import { readFile } from "node:fs/promises";

const fail = message => { console.error("✖ " + message); process.exitCode = 1; };
const readJSON = async path => JSON.parse(await readFile(path, "utf8"));
const allowedStatuses = new Set(["draft", "review", "published", "archived"]);
const normalize = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-AR").trim();
const parseURL = value => { try { return new URL(value); } catch { return null; } };
const validDate = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const date = new Date(value + "T12:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const hostMatches = (candidate, expected) => candidate === expected || candidate.endsWith("." + expected);
const canonical = value => {
  const url = parseURL(value);
  if (!url) return "";
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(key)) url.searchParams.delete(key);
  return url.href;
};

try {
  const [news, sections, sources, indexHtml] = await Promise.all([
    readJSON("data/news.json"),
    readJSON("data/sections.json"),
    readJSON("data/sources.json"),
    readFile("index.html", "utf8")
  ]);
  if (!Array.isArray(news)) throw new Error("data/news.json debe ser un array.");
  if (!Array.isArray(sections) || !sections.length) throw new Error("data/sections.json debe ser un array no vacío.");
  if (!Array.isArray(sources)) throw new Error("data/sources.json debe ser un array.");

  const sectionNames = new Set(sections.map(section => section.name));
  const sectionIds = new Set(sections.map(section => section.id));
  if (sectionNames.size !== sections.length) fail("Hay nombres de sección duplicados.");
  if (sectionIds.size !== sections.length) fail("Hay identificadores de sección duplicados.");
  for (const section of sections) {
    if (!section.id || !/^[a-z0-9-]{2,40}$/.test(section.id) || !section.name || !section.description) {
      fail("Cada sección requiere ID seguro, nombre y descripción.");
    }
  }
  const filterNames = [...indexHtml.matchAll(/data-filter="([^"]+)"/g)].map(match => match[1]);
  const expectedFilters = ["Todas", ...sections.map(section => section.name)];
  if (filterNames.length !== expectedFilters.length || filterNames.some((name, index) => name !== expectedFilters[index])) {
    fail("Los filtros de index.html no coinciden con data/sections.json.");
  }
  const sourceByName = new Map();
  for (const source of sources) {
    const aliases = Array.isArray(source.aliases) ? source.aliases : [];
    for (const name of [source.name, ...aliases]) {
      const key = normalize(name);
      const previous = sourceByName.get(key);
      if (previous && previous.id !== source.id) fail("Alias de fuente ambiguo: " + name + ".");
      sourceByName.set(key, source);
    }
  }

  const newsIds = new Set();
  const newsUrls = new Set();
  for (const [index, item] of news.entries()) {
    const where = "Cobertura #" + (index + 1);
    for (const field of ["id", "status", "title", "section", "date", "sourceName", "sourceUrl", "localScope"]) {
      if (!item[field]) fail(where + ": falta el campo obligatorio " + field + ".");
    }
    if (item.id && !/^[a-z0-9][a-z0-9-]{2,79}$/.test(item.id)) fail(where + ": ID debe usar solo letras minúsculas, números y guiones (3 a 80 caracteres).");
    if (item.id && newsIds.has(item.id)) fail(where + ": ID duplicado " + item.id + ".");
    if (item.id) newsIds.add(item.id);
    if (item.status && !allowedStatuses.has(item.status)) fail(where + ": estado no permitido.");
    if (item.section && !sectionNames.has(item.section)) fail(where + ": sección inexistente: " + item.section + ".");
    if (item.date && !validDate(item.date)) fail(where + ": date debe ser una fecha real en formato AAAA-MM-DD.");

    const url = parseURL(item.sourceUrl);
    if (item.sourceUrl && (!url || !["http:", "https:"].includes(url.protocol))) {
      fail(where + ": sourceUrl debe ser HTTP o HTTPS.");
    }
    if (item.imageUrl) {
      const image = parseURL(item.imageUrl);
      if (!image || image.protocol !== "https:") {
        fail(where + ": imageUrl debe usar HTTPS.");
      }
      if (!item.imageCredit || !item.imageAlt || item.imageAlt.length > 180 || !["propia", "autorizada", "dominio-publico", "licencia-compatible"].includes(item.imageRights)) {
        fail(where + ": una imagen requiere texto alternativo, crédito e identificación de derechos.");
      }
      if (item.imageRights === "autorizada" && !item.imageRightsEvidence) {
        fail(where + ": una imagen autorizada requiere referencia de autorización.");
      }
    }
    if (item.summary !== undefined && typeof item.summary !== "string") {
      fail(where + ": summary debe ser texto.");
    }
    if (item.localRelevance !== undefined && typeof item.localRelevance !== "string") {
      fail(where + ": localRelevance debe ser texto.");
    }
    if (item.localRelevance && item.localRelevance.length > 360) {
      fail(where + ": localRelevance debe ser concreta y breve (máximo 360 caracteres).");
    }
    if (item.tags !== undefined && (!Array.isArray(item.tags) || item.tags.some(tag => typeof tag !== "string"))) {
      fail(where + ": tags debe ser una lista de textos.");
    }

    if (item.status === "published") {
      if (!item.sourceName || !item.sourceUrl || !item.localScope) {
        fail(where + ": una ficha publicada requiere fuente, enlace original y vínculo territorial.");
      }
      if (url && url.protocol !== "https:") fail(where + ": las publicaciones visibles deben enlazar por HTTPS.");
      const source = sourceByName.get(normalize(item.sourceName));
      if (!source) fail(where + ": la fuente no está registrada en data/sources.json.");
      else {
        if (source.verified !== true || source.status !== "active") {
          fail(where + ": la fuente no está verificada y activa en el directorio.");
        }
        const expectedHost = parseURL(source.url)?.hostname.toLowerCase().replace(/^www\./, "") || "";
        const actualHost = url?.hostname.toLowerCase().replace(/^www\./, "") || "";
        if (!expectedHost || !actualHost || !hostMatches(actualHost, expectedHost)) {
          fail(where + ": el dominio del enlace no coincide con el dominio registrado de la fuente.");
        }
      }
      const key = canonical(item.sourceUrl);
      if (key && newsUrls.has(key)) fail(where + ": URL original duplicada.");
      if (key) newsUrls.add(key);
      if (item.summary && item.summary.length > 420) {
        fail(where + ": summary demasiado extenso; usar una bajada breve y propia.");
      }
    }
  }

  const sourceIds = new Set();
  for (const [index, source] of sources.entries()) {
    const where = "Fuente #" + (index + 1);
    for (const field of ["id", "name", "type", "url", "status"]) {
      if (!source[field]) fail(where + ": falta el campo obligatorio " + field + ".");
    }
    if (source.id && sourceIds.has(source.id)) fail(where + ": ID duplicado " + source.id + ".");
    if (source.id) sourceIds.add(source.id);
    const url = parseURL(source.url);
    if (source.url && (!url || url.protocol !== "https:")) fail(where + ": la URL de la fuente debe usar HTTPS.");
    if (source.status && !["active", "inactive"].includes(source.status)) fail(where + ": status debe ser active o inactive.");
    if (source.verified !== undefined && typeof source.verified !== "boolean") fail(where + ": verified debe ser booleano.");
    if (source.status === "active" && source.verified !== true) {
      console.warn("⚠ " + where + ": no se mostrará en el directorio hasta verificarla.");
    }
  }

  if (process.exitCode) throw new Error("La validación encontró errores.");
  console.log("✓ Curaduría validada: " + news.length + " fichas y " + sources.length + " fuentes; dominios, estados y duplicados revisados.");
} catch (error) {
  fail(error.message);
}
