# EN TERRITORIO — Guía editorial y carga de publicaciones
Versión del esquema: 1.0 · Sitio: EN TERRITORIO 1.7

## Principio de publicación única
Cada noticia se registra una sola vez en `data/news.json`. Portada, sección, búsqueda, archivo y artículo individual consultan ese registro. No se deben copiar noticias a archivos separados ni escribir titulares manualmente en las plantillas.

## Catálogo de secciones
El catálogo canónico está en `data/sections.json`. Cada publicación usa el valor exacto de `slug` de una sección. No crear variantes ni categorías improvisadas sin actualizar el catálogo.

## Esquema de una publicación
```json
{
  "id": "identificador-unico-en-minusculas",
  "status": "draft",
  "title": "Título informativo y preciso",
  "subtitle": "Bajada opcional",
  "summary": "Resumen breve para portada y resultados",
  "body": "Primer párrafo.\n\nSegundo párrafo.",
  "section": "sociedad",
  "tags": ["comunidad", "instituciones"],
  "author": "Nombre de autoría o redacción",
  "publishedAt": "2027-01-02",
  "updatedAt": null,
  "imageUrl": null,
  "imageAlt": null,
  "imageCredit": null,
  "sourceName": "Nombre de la fuente consultada",
  "sourceUrl": null,
  "featured": false
}
```

## Campos y reglas
- `id`: obligatorio, único, estable. Se usa en el enlace `noticia.html?id=...`.
- `status`: usar `draft`, `review` o `published`. Solo `published` aparece al público.
- `title`, `section`, `publishedAt`: obligatorios para publicar.
- `publishedAt`: fecha ISO `AAAA-MM-DD`, no fecha/hora local ambigua.
- `summary`: recomendado; debe ser fiel al artículo y no agregar información nueva.
- `body`: texto plano con párrafos separados por una línea en blanco. No introducir HTML.
- `tags`: etiquetas breves, útiles y no redundantes.
- `author`: persona responsable o “Redacción EN TERRITORIO”.
- `imageUrl`: URL HTTPS de imagen autorizada; si no hay fotografía, dejar `null`. Nunca usar una foto ilustrativa como si documentara el hecho.
- `imageAlt`: descripción objetiva de la imagen.
- `imageCredit`: autoría o procedencia del material visual.
- `sourceName` y `sourceUrl`: atribución y enlace verificable cuando corresponda.
- `featured`: reservado para futuras jerarquías de portada; no reemplaza el criterio editorial.

## Flujo recomendado
1. Crear el registro con estado `draft`.
2. Verificar nombres, fechas, cifras, atribuciones, enlaces y material visual.
3. Cambiar a `review` mientras esté pendiente de revisión.
4. Cambiar a `published` únicamente cuando esté listo para difusión.
5. Confirmar que el ID no esté repetido y que la sección exista.
6. Guardar `data/news.json` y revisar portada, sección, búsqueda, archivo y página individual.

## Criterio editorial
Separar noticia, opinión, comunicación institucional, agenda y servicio. Identificar claramente la naturaleza de cada contenido en futuras mejoras del esquema. No publicar rumores como hechos confirmados. Si una información está incompleta, explicitar qué se sabe y qué falta verificar.

## Límites técnicos actuales
- Sitio estático: no hay base de datos, usuarios, login ni panel privado de administración.
- La carga se hace editando el JSON en GitHub.
- La búsqueda funciona sobre las publicaciones públicas descargadas en el navegador.
- No se recopilan datos personales ni se envían formularios a servidores.
- El contenido se sirve como archivos estáticos y no requiere hosting pago.


## Versión 1.6 · 1 de enero de 2027
- Primera tanda de cinco publicaciones locales y de interés directo para San Patricio del Chañar.
- Cada noticia incluye un resumen amplio, atribución del medio original y enlace directo mediante el botón «Ir a la noticia completa».
- Las piezas de opinión se identifican como editoriales y se distinguen de los informes y datos comprobables.
- No se incorporaron fotografías no verificadas ni imágenes genéricas como si fueran locales.


## Versión 1.7 · 1 de enero de 2027
- Se amplió el catálogo de fuentes con páginas institucionales locales, fuentes judiciales/electorales, datos económicos, educación, ciencia y medios regionales.
- Se incorporó estado de verificación de fuentes; los RSS heredados quedaron marcados como no revalidados y no deben asumirse operativos.
- Se amplió el banco de información territorial con activos locales, educación, turismo, producción y metodología de cobertura.
- Se crearon `data/editorial-dossiers.json` con 15 carpetas de investigación y `data/coverage-plan.json` con banco de temas, calendario estacional y estándares de publicación.
- No se agregaron notas públicas: las carpetas son material interno de planificación, no noticias confirmadas.


## Versión 1.8 · 2 de enero de 2027
- La portada deja de utilizar una presentación genérica y jerarquiza automáticamente la publicación destacada o, en su ausencia, la noticia más reciente.
- Se incorporan fotografía principal, bajada, autoría, fecha, tarjetas editoriales y enlaces de lectura en portada.
- Las páginas de noticia admiten una galería de imágenes y videos de YouTube mediante el arreglo `media`; cada recurso requiere URL HTTPS, texto alternativo, epígrafe y crédito.
- Las publicaciones actuales incluyen `media: []` porque todavía no hay fotografías locales autorizadas incorporadas al repositorio.
- No se reutilizan fotografías de terceros sin autorización ni imágenes de archivo como si documentaran el hecho actual. Las imágenes de archivo deben llevar fecha y aclaración visible.
- Los recursos gráficos de reemplazo se identifican expresamente como diseño editorial y no como fotografías documentales.


## Versión 1.9 · 2 de enero de 2027
- Se amplía la agenda hacia hechos regionales y provinciales con impacto posible en San Patricio del Chañar.
- Se incorporan coberturas sobre el proyecto de polo de invernaderos mencionado para Chañar en la agenda de Vaca Muerta, el stock regional de fruta en frío, el monitoreo provincial de aguas y la planificación regional de obras.
- Cada cobertura distingue el alcance local o regional, la etapa administrativa y los datos que todavía deben confirmarse.
- Se incorpora fotografía de fuente original en seis publicaciones, con crédito, epígrafe, texto alternativo y enlace al origen. Las imágenes de contexto o archivo se identifican como tales.
- Se amplía la biblioteca multimedia y el catálogo de fuentes regionales.
- La portada incorpora un bloque independiente para noticias regionales y etiquetas de alcance.
- No se presentan como hechos locales datos provinciales o regionales que no estén desagregados para San Patricio del Chañar.


## Versión 1.10 · ajuste de publicación visual
Se actualiza el identificador de caché del sitio tras los últimos cambios de portada, créditos de imagen y filtros de noticias con fotografía.


## Versión 1.11 · portada visual final de esta etapa
La noticia destacada se selecciona entre publicaciones con fotografía disponible; la portada y el bloque regional priorizan notas con imágenes cargadas y crédito. Se corrigió la limpieza de marcas de énfasis en el cuerpo de las noticias.
