import { readFile } from "node:fs/promises";

const fail = message => { console.error("✖ " + message); process.exitCode = 1; };
const readJSON = async path => JSON.parse(await readFile(path, "utf8"));

try {
  const [news, sections] = await Promise.all([
    readJSON("data/news.json"),
    readJSON("data/sections.json")
  ]);
  if (!Array.isArray(news)) throw new Error("data/news.json debe ser un array.");
  if (!Array.isArray(sections) || !sections.length) throw new Error("data/sections.json debe ser un array no vacío.");

  const sectionNames = new Set(sections.map(section => section.name));
  const ids = new Set();
  const allowedStatuses = new Set(["draft", "review", "published", "archived"]);
  const httpURL = value => {
    try { return ["http:", "https:"].includes(new URL(value).protocol); }
    catch { return false; }
  };

  for (const [index, item] of news.entries()) {
    const where = "Noticia #" + (index + 1);
    for (const field of ["id", "status", "title", "summary", "section", "date", "sourceName", "sourceUrl"]) {
      if (!item[field]) fail(where + ": falta el campo obligatorio " + field + ".");
    }
    if (item.id && ids.has(item.id)) fail(where + ": ID duplicado " + item.id + ".");
    if (item.id) ids.add(item.id);
    if (item.status && !allowedStatuses.has(item.status)) fail(where + ": estado no permitido.");
    if (item.section && !sectionNames.has(item.section)) fail(where + ": sección inexistente: " + item.section + ".");
    if (item.date && !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) fail(where + ": date debe usar AAAA-MM-DD.");
    if (item.sourceUrl && !httpURL(item.sourceUrl)) fail(where + ": sourceUrl debe ser HTTP o HTTPS.");
    if (item.articleUrl && !httpURL(item.articleUrl)) fail(where + ": articleUrl debe ser HTTP o HTTPS.");
    if (item.imageUrl && !httpURL(item.imageUrl)) fail(where + ": imageUrl debe ser HTTP o HTTPS.");
    if (item.status === "published" && (!item.sourceName || !item.sourceUrl)) fail(where + ": una publicación requiere fuente y enlace.");
  }

  if (process.exitCode) throw new Error("La validación encontró errores.");
  console.log("✓ Validación editorial correcta: " + news.length + " registros revisados.");
} catch (error) {
  fail(error.message);
}
