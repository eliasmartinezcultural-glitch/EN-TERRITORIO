(() => {
  const dateNode = document.getElementById("today");
  const yearNode = document.getElementById("year");
  const today = new Date();
  if (dateNode) dateNode.textContent = new Intl.DateTimeFormat("es-AR", { weekday:"long", day:"numeric", month:"long", year:"numeric" }).format(today).toUpperCase();
  if (yearNode) yearNode.textContent = today.getFullYear();

  const menuToggle = document.getElementById("menuToggle");
  const nav = document.getElementById("navInner");
  const navShell = document.querySelector(".main-nav");
  if (menuToggle && navShell) {
    menuToggle.addEventListener("click", () => {
      const opened = navShell.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(opened));
      menuToggle.textContent = opened ? "×" : "☰";
    });
    nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
      navShell.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.textContent = "☰";
    }));
  }

  const grid = document.getElementById("newsGrid");
  const search = document.getElementById("searchInput");
  const pills = [...document.querySelectorAll("[data-filter]")];
  const navLinks = [...document.querySelectorAll(".nav-inner a[data-section]")];
  let activeFilter = "Todas";
  let articles = [];

  function render() {
    if (!grid) return;
    const term = (search?.value || "").trim().toLocaleLowerCase("es-AR");
    const visible = articles.filter(item => (activeFilter === "Todas" || item.section === activeFilter) &&
      (!term || [item.title,item.summary,item.section].join(" ").toLocaleLowerCase("es-AR").includes(term)));
    if (!visible.length) {
      grid.innerHTML = '<div class="empty-news"><div class="empty-symbol">ET</div><h3>No hay noticias para mostrar.</h3><p>Cuando haya información publicada en esta sección, aparecerá aquí con su fecha, categoría y fuente.</p><span>EN TERRITORIO · INFORMACIÓN LOCAL</span></div>';
      return;
    }
    grid.innerHTML = visible.map(item => `<article class="news-card"><time datetime="${item.date || ""}">${item.dateLabel || "Actualización reciente"}</time><div><span class="category">${escapeHTML(item.section || "Actualidad")}</span><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.summary || "")}</p>${item.sourceUrl ? `<a class="text-link" href="${safeUrl(item.sourceUrl)}" target="_blank" rel="noopener">LEER FUENTE ORIGINAL ↗</a>` : ""}</div></article>`).join("");
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  }
  function safeUrl(value) {
    try { const url = new URL(value, location.href); return ["https:","http:"].includes(url.protocol) ? url.href : "#"; } catch { return "#"; }
  }
  pills.forEach(button => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    pills.forEach(p => p.classList.toggle("selected", p === button));
    navLinks.forEach(link => link.classList.toggle("active", link.dataset.section === activeFilter || (activeFilter === "Todas" && link.dataset.section === "Todas")));
    render();
  }));
  search?.addEventListener("input", render);
  navLinks.forEach(link => link.addEventListener("click", () => {
    activeFilter = link.dataset.section || "Todas";
    pills.forEach(p => p.classList.toggle("selected", p.dataset.filter === activeFilter));
    render();
  }));
  document.querySelectorAll("[data-card-section]").forEach(card => card.addEventListener("click", () => {
    activeFilter = card.dataset.cardSection;
    pills.forEach(p => p.classList.toggle("selected", p.dataset.filter === activeFilter));
    render();
  }));

  fetch("data/news.json", { cache:"no-store" })
    .then(response => response.ok ? response.json() : [])
    .then(data => { articles = Array.isArray(data) ? data : []; render(); })
    .catch(() => render());
})();