(() => {
  "use strict";

  const CONFIG = Object.freeze({
    newsUrl: "./data/news.json",
    sectionsUrl: "./data/sections.json",
    cache: "no-store",
    maxResults: 60
  });

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const state = { articles: [], sections: [], filter: "Todas", query: "", loading: true, error: false };

  const date = new Date();
  const dateNode = $("#today");
  const yearNode = $("#year");
  if (dateNode) dateNode.textContent = new Intl.DateTimeFormat("es-AR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).format(date).toLocaleUpperCase("es-AR");
  if (yearNode) yearNode.textContent = date.getFullYear();

  function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function safeURL(value) {
    try {
      const url = new URL(value, location.href);
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  }

  function formatDate(value) {
    if (!value) return "Fecha no informada";
    const parsed = new Date(value + "T12:00:00");
    if (Number.isNaN(parsed.getTime())) return "Fecha no informada";
    return new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" }).format(parsed);
  }

  function normalizeArticle(item) {
    if (!item || typeof item !== "object") return null;
    if (item.status !== "published") return null;
    if (!item.id || !item.title || !item.summary || !item.section || !item.date) return null;
    const sectionExists = state.sections.some(section => section.name === item.section);
    if (!sectionExists) return null;
    const sourceUrl = safeURL(item.sourceUrl);
    if (!sourceUrl || !item.sourceName) return null;
    return {
      id: String(item.id),
      title: String(item.title).trim(),
      summary: String(item.summary).trim(),
      section: String(item.section),
      date: String(item.date),
      updatedAt: item.updatedAt ? String(item.updatedAt) : "",
      author: item.author ? String(item.author) : "Redacción EN TERRITORIO",
      sourceName: String(item.sourceName),
      sourceUrl,
      articleUrl: safeURL(item.articleUrl),
      imageUrl: safeURL(item.imageUrl),
      tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
      featured: item.featured === true
    };
  }

  function visibleArticles() {
    const query = state.query.trim().toLocaleLowerCase("es-AR");
    return state.articles
      .filter(item => state.filter === "Todas" || item.section === state.filter)
      .filter(item => !query || [
        item.title, item.summary, item.section, item.sourceName, ...item.tags
      ].join(" ").toLocaleLowerCase("es-AR").includes(query))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, CONFIG.maxResults);
  }

  function renderNews() {
    const grid = $("#newsGrid");
    if (!grid) return;
    const items = visibleArticles();

    if (state.loading) {
      grid.innerHTML = '<div class="empty-news"><div class="empty-symbol">ET</div><h3>Cargando la edición.</h3><p>Estamos consultando el archivo editorial.</p></div>';
      return;
    }
    if (state.error) {
      grid.innerHTML = '<div class="empty-news"><div class="empty-symbol">ET</div><h3>No pudimos cargar las noticias.</h3><p>La portada sigue disponible. El archivo editorial podrá consultarse nuevamente más tarde.</p><span>ESTADO DE SERVICIO</span></div>';
      return;
    }
    if (!items.length) {
      const message = state.articles.length
        ? "No encontramos publicaciones que coincidan con tu búsqueda. Probá con otra palabra o sección."
        : "El espacio está preparado para las publicaciones de la redacción. No mostramos titulares inventados ni información sin verificar.";
      grid.innerHTML = '<div class="empty-news"><div class="empty-symbol">ET</div><h3>' +
        (state.articles.length ? "No hay coincidencias." : "La edición está preparada.") +
        '</h3><p>' + escapeHTML(message) + '</p><span>EN TERRITORIO · INFORMACIÓN LOCAL</span></div>';
      return;
    }

    grid.innerHTML = items.map(item => {
      const image = item.imageUrl
        ? '<img class="news-thumb" src="' + escapeHTML(item.imageUrl) + '" alt="" loading="lazy">'
        : '<div class="news-thumb news-thumb-placeholder" aria-hidden="true">ET</div>';
      const articleLink = item.articleUrl
        ? '<a class="text-link" href="' + escapeHTML(item.articleUrl) + '">LEER NOTA ↗</a>'
        : "";
      return '<article class="news-card" data-article-id="' + escapeHTML(item.id) + '">' +
        image +
        '<div class="news-card-copy"><time datetime="' + escapeHTML(item.date) + '">' + escapeHTML(formatDate(item.date)) + '</time>' +
        '<span class="category">' + escapeHTML(item.section) + '</span>' +
        '<h3>' + escapeHTML(item.title) + '</h3><p>' + escapeHTML(item.summary) + '</p>' +
        '<div class="news-meta"><span>Fuente: ' + escapeHTML(item.sourceName) + '</span><span>' + escapeHTML(item.author) + '</span></div>' +
        '<div class="news-actions"><a class="text-link" href="' + escapeHTML(item.sourceUrl) + '" target="_blank" rel="noopener noreferrer">FUENTE ORIGINAL ↗</a>' + articleLink + '</div>' +
        '</div></article>';
    }).join("");
  }

  function setFilter(value) {
    state.filter = value || "Todas";
    $$("[data-filter]").forEach(button => button.classList.toggle("selected", button.dataset.filter === state.filter));
    $$(".nav-inner [data-section]").forEach(link => link.classList.toggle("active", link.dataset.section === state.filter));
    renderNews();
  }

  function bindNavigation() {
    const menuToggle = $("#menuToggle");
    const navShell = $(".main-nav");
    const nav = $("#navInner");
    if (menuToggle && navShell) {
      menuToggle.addEventListener("click", () => {
        const opened = navShell.classList.toggle("open");
        menuToggle.setAttribute("aria-expanded", String(opened));
        menuToggle.setAttribute("aria-label", opened ? "Cerrar menú" : "Abrir menú");
        menuToggle.textContent = opened ? "×" : "☰";
      });
      $$("a", nav).forEach(link => link.addEventListener("click", () => {
        navShell.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.textContent = "☰";
      }));
    }

    $$("[data-filter]").forEach(button => button.addEventListener("click", () => setFilter(button.dataset.filter)));
    $$(".nav-inner [data-section]").forEach(link => link.addEventListener("click", () => setFilter(link.dataset.section)));
    $$("[data-card-section]").forEach(card => card.addEventListener("click", () => setFilter(card.dataset.cardSection)));

    const search = $("#searchInput");
    search?.addEventListener("input", () => {
      state.query = search.value;
      renderNews();
    });
  }

  async function loadJSON(url) {
    const response = await fetch(url, { cache: CONFIG.cache, headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("HTTP " + response.status + " al cargar " + url);
    return response.json();
  }

  async function init() {
    bindNavigation();
    renderNews();
    try {
      const [sections, articles] = await Promise.all([
        loadJSON(CONFIG.sectionsUrl),
        loadJSON(CONFIG.newsUrl)
      ]);
      state.sections = Array.isArray(sections) ? sections : [];
      state.articles = (Array.isArray(articles) ? articles : [])
        .map(normalizeArticle).filter(Boolean);
      state.error = false;
    } catch (error) {
      console.error("[EN TERRITORIO] No se pudo cargar el contenido editorial:", error);
      state.error = true;
    } finally {
      state.loading = false;
      renderNews();
    }
  }

  init();
})();