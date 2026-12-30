import { readFile } from "node:fs/promises";

const fail = message => { console.error("✖ " + message); process.exitCode = 1; };
const readJSON = async path => JSON.parse(await readFile(path, "utf8"));
const allowedStatuses = new Set(["draft", "review", "published", "archived"]);
const httpURL = value => {
  try { return ["http:", "https:"].includes(new URL(value).protocol); }
  catch { return false; }
};
const validDate = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) return false;
  const date = new Date(value + "T12:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

try {
  const [news, sections, sources] = await Promise.all([
    readJSON("data/news.json"),
    readJSON("data/sections.json"),
    readJSON("data/sources.json")
  ]);
  if (!Array.isArray(news)) throw new Error("data/news.json debe ser un array.");
  if (!Array.isArray(sections) || !sections.length) throw new Error("data/sections.json debe ser un array no vacío.");
  if (!Array.isArray(sources)) throw new Error("data/sources.json debe ser un array.");

  const sectionNames = new Set(sections.map(section => section.name));
  const newsIds = new Set();
  for (const [index, item] of news.entries()) {
    const where = "Cobertura #" + (index + 1);
    for (const field of ["id", "status", "title", "section", "date", "sourceName", "sourceUrl", "localScope"]) {
      if (!item[field] && !(field === "localScope" && item.status === "published")) fail(where + ": falta el campo obligatorio " + field + ".");
    }
    if (item.id && newsIds.has(item.id)) fail(where + ": ID duplicado " + item.id + ".");
    if (item.id) newsIds.add(item.id);
    if (item.status && !allowedStatuses.has(item.status)) fail(where + ": estado no permitido.");
    if (item.section && !sectionNames.has(item.section)) fail(where + ": sección inexistente: " + item.section + ".");
    if (item.date && !validDate(item.date)) fail(where + ": date debe ser una fecha real en formato AAAA-MM-DD.");
    if (item.sourceUrl && !httpURL(item.sourceUrl)) fail(where + ": sourceUrl debe ser HTTP o HTTPS.");
    if (item.imageUrl && !httpURL(item.imageUrl)) fail(where + ": imageUrl debe ser HTTP o HTTPS.");
    if (item.status === "published" && (!item.sourceName || !item.sourceUrl || !item.localScope)) {
      fail(where + ": una cobertura publicada requiere fuente, enlace original y localización comprobable.");
    }
    if (item.status === "published" && item.summary && item.summary.length > 420) {
      fail(where + ": summary demasiado extenso; usar una bajada breve y propia.");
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
    if (source.url && !httpURL(source.url)) fail(where + ": url debe ser HTTP o HTTPS.");
    if (source.status && !["active", "inactive"].includes(source.status)) fail(where + ": status debe ser active o inactive.");
    if (source.verified !== undefined && typeof source.verified !== "boolean") fail(where + ": verified debe ser booleano.");
    if (source.status === "active" && source.verified !== true) {
      console.warn("⚠ " + where + ": no se mostrará en el directorio hasta verificarla.");
    }
  }

  if (process.exitCode) throw new Error("La validación encontró errores.");
  console.log("✓ Curaduría validada: " + news.length + " fichas y " + sources.length + " fuentes revisadas.");
} catch (error) {
  fail(error.message);
}