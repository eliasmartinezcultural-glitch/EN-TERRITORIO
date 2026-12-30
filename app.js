(() => {
  "use strict";
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const state = { items: [], filter: "Todas", query: "", loading: true, failed: false };
  const today = new Date();
  const dateFormat = new Intl.DateTimeFormat("es-AR",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  $("#today").textContent = dateFormat.format(today).toLocaleUpperCase("es-AR");
  $("#editionDate").textContent = "EDICIÓN · " + new Intl.DateTimeFormat("es-AR",{day:"numeric",month:"long",year:"numeric"}).format(today).toLocaleUpperCase("es-AR");
  $("#year").textContent = today.getFullYear();

  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const safeURL = value => {
    try { const url = new URL(value); return ["https:","http:"].includes(url.protocol) ? url.href : ""; }
    catch { return ""; }
  };
  const formatDate = value => {
    const d = new Date(value + "T12:00:00");
    return Number.isNaN(d.getTime()) ? "Fecha no informada" : new Intl.DateTimeFormat("es-AR",{day:"numeric",month:"long",year:"numeric"}).format(d);
  };
  function normalize(item) {
    if (!item || item.status !== "published") return null;
    const sourceUrl = safeURL(item.sourceUrl);
    if (!item.id || !item.title || !item.section || !item.date || !sourceUrl || !item.sourceName || !item.localRelevance) return null;
    return {
      id:String(item.id), title:String(item.title), section:String(item.section), date:String(item.date),
      sourceName:String(item.sourceName), sourceUrl, originalAuthor:String(item.originalAuthor || "Autoría no identificada en la publicación"),
      summary:String(item.summary || ""), localRelevance:String(item.localRelevance),
      imageUrl:safeURL(item.imageUrl), tags:Array.isArray(item.tags) ? item.tags.map(String) : [],
      originalTitle:String(item.originalTitle || item.title)
    };
  }
  function filtered() {
    const q = state.query.trim().toLocaleLowerCase("es-AR");
    return state.items.filter(x => state.filter === "Todas" || x.section === state.filter)
      .filter(x => !q || [x.title,x.summary,x.section,x.sourceName,x.originalAuthor,x.localRelevance,...x.tags].join(" ").toLocaleLowerCase("es-AR").includes(q))
      .sort((a,b) => b.date.localeCompare(a.date));
  }
  function render() {
    const grid = $("#newsGrid");
    if (state.loading) { grid.innerHTML = '<div class="empty-state"><div class="empty-mark">ET</div><h3>Preparando la selección local.</h3><p>Consultando el archivo de coberturas.</p></div>'; return; }
    if (state.failed) { grid.innerHTML = '<div class="empty-state"><div class="empty-mark">ET</div><h3>No se pudo consultar el archivo.</h3><p>Intentá nuevamente más tarde.</p></div>'; return; }
    const items = filtered();
    if (!items.length) {
      const empty = state.items.length ? "No hay coberturas que coincidan con esos filtros." : "Todavía no hay coberturas incorporadas. Cuando se agreguen publicaciones sobre San Patricio del Chañar, aparecerán acá con el crédito y el enlace a su fuente original.";
      grid.innerHTML = '<div class="empty-state"><div class="empty-mark">ET</div><h3>'+(state.items.length ? "No encontramos resultados." : "La selección local está lista para crecer.")+'</h3><p>'+escapeHTML(empty)+'</p><span>NO CREAMOS NI REEMPLAZAMOS LAS NOTICIAS DE OTROS MEDIOS</span></div>';
      return;
    }
    grid.innerHTML = items.map(item => {
      const image = item.imageUrl ? '<img class="news-card-image" src="'+escapeHTML(item.imageUrl)+'" alt="" loading="lazy">' : '<div class="news-card-placeholder" aria-hidden="true">ET</div>';
      return '<article class="news-card" data-id="'+escapeHTML(item.id)+'">'+image+'<div class="news-card-content"><div class="news-card-top"><time datetime="'+escapeHTML(item.date)+'">'+escapeHTML(formatDate(item.date))+'</time><span class="category">'+escapeHTML(item.section)+'</span></div><h3>'+escapeHTML(item.title)+'</h3>'+(item.summary ? '<p>'+escapeHTML(item.summary)+'</p>' : '')+'<p class="local-relevance"><b>Vínculo con Chañar:</b> '+escapeHTML(item.localRelevance)+'</p><div class="credit-line">Publicado originalmente en <b>'+escapeHTML(item.sourceName)+'</b> · Autoría: '+escapeHTML(item.originalAuthor)+'</div><a class="source-link" href="'+escapeHTML(item.sourceUrl)+'" target="_blank" rel="noopener noreferrer">LEER EN EL MEDIO ORIGINAL ↗</a></div></article>';
    }).join("");
  }
  function setFilter(value) {
    state.filter = value;
    $$("[data-filter]").forEach(b => b.classList.toggle("selected",b.dataset.filter === value));
    $$(".nav-inner [data-section]").forEach(a => a.classList.toggle("active",a.dataset.section === value));
    render();
  }
  const menu = $("#menuToggle"), nav = $(".primary-nav");
  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menu.setAttribute("aria-expanded",String(open));
    menu.textContent = open ? "×" : "☰";
  });
  $$(".nav-inner a").forEach(a => a.addEventListener("click",() => {
    if (a.dataset.section) setFilter(a.dataset.section);
    nav.classList.remove("open"); menu.setAttribute("aria-expanded","false"); menu.textContent="☰";
  }));
  $$("[data-filter]").forEach(b => b.addEventListener("click",() => setFilter(b.dataset.filter)));
  $("#searchInput").addEventListener("input",e => { state.query = e.target.value; render(); });
  async function init() {
    try {
      const response = await fetch("./data/news.json",{cache:"no-store",headers:{Accept:"application/json"}});
      if (!response.ok) throw new Error("HTTP "+response.status);
      const raw = await response.json();
      state.items = (Array.isArray(raw) ? raw : []).map(normalize).filter(Boolean);
    } catch (error) {
      console.error("[EN TERRITORIO] Error al cargar coberturas:",error);
      state.failed = true;
    } finally {
      state.loading = false; render();
    }
  }
  init();
})();