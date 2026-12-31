# EN TERRITORIO · Arquitectura de fuentes y monitoreo

## Objetivo
Reunir publicaciones de medios y organismos cuando exista una relación territorial explícita y comprobable con San Patricio del Chañar.

## Capas operativas
1. **Directorio — data/sources.json:** identifica fuentes habilitadas. `verified=true` confirma la identidad y URL de la fuente; no certifica la veracidad de cada publicación.
2. **Monitoreo — data/monitoring.json:** define consultas de descubrimiento mediante Google News RSS. El workflow se ejecuta cada hora y también puede iniciarse manualmente.
3. **Detección territorial:** se exige una frase directa de la localidad o una entidad local reconocida en el título o extracto RSS. Los términos amplios, la mención aislada de Neuquén, Vaca Muerta, Añelo o Chañar no bastan.
4. **Resolución del enlace:** se intenta obtener la URL del medio original. Si el enlace no se resuelve en el dominio esperado, se descarta.
5. **Clasificación:** el algoritmo sugiere una sección a partir del título. Puede equivocarse y no reemplaza el criterio periodístico.
6. **Publicación automática:** las coincidencias que superan los filtros técnicos se incorporan a data/news.json. La etiqueta automática indica detección algorítmica, no verificación humana independiente.
7. **Filtro de sensibilidad:** publicaciones que mencionen menores, violencia sexual o de género, violencia familiar, abuso, lesiones graves, desapariciones, suicidio, femicidio o trata quedan fuera de la publicación automática y requieren revisión humana.
8. **Presentación pública:** el diario conserva título, fecha, fuente, autoría disponible, vínculo territorial y enlace a la publicación original.

## Publicación web y distribución
- Antes de cada publicación, `scripts/validate-news.mjs` comprueba campos, fechas, secciones, dominios, duplicados, IDs seguros y derechos de imagen. El workflow horario valida antes y después de recolectar; el flujo de Pages vuelve a validar antes de publicar.
- `scripts/prerender.mjs` genera el paquete público `dist/` con portada HTML, titulares, secciones, estadísticas, fuentes, CSS, JavaScript y los JSON que necesita el navegador. También genera una página HTML estática, con título, descripción, URL canónica y metadatos propios, para cada ficha publicada.
- El pre-renderizado permite que buscadores y lectores sin JavaScript encuentren los enlaces y titulares principales.
- El mismo proceso genera `feed.xml` en formato RSS 2.0 con título, fecha, sección, fuente y enlace original; no copia el cuerpo de los artículos.
- También crea `sitemap.xml` con las URLs individuales de las coberturas y `robots.txt` para facilitar el rastreo.
- GitHub Pages publica el resultado estático. Los cambios manuales disparan el flujo de Pages; el monitor horario, cuando detecta novedades, valida, guarda, genera y publica dentro de su propio flujo porque los pushes realizados con `GITHUB_TOKEN` no disparan otros workflows. Ambos comparten el grupo de concurrencia `pages` para evitar publicaciones simultáneas. La interacción del buscador y los filtros se completa en el navegador con `app.js`.

## Secciones
- **Policiales:** seguridad, investigaciones, siniestros y actuaciones judiciales. Diferenciar denuncia, sospecha, imputación, procesamiento, condena y absolución.
- **Política:** instituciones, elecciones, gestión pública, Concejo Deliberante y decisiones políticas.
- **Economía:** producción, empleo, empresas, comercio, energía e inversiones con impacto local.
- **Cultura:** patrimonio, arte, música, fiestas, eventos y expresiones culturales.
- **Deportes:** clubes, deportistas, competencias y resultados.
- **Sociedad:** comunidad, barrios, educación, salud, organizaciones y vida cotidiana.
- **Servicios:** cortes, alertas, tránsito, transporte, trámites y avisos útiles.
- **Región:** hechos externos con impacto concreto y explicado en San Patricio del Chañar.
- **Actualidad:** asuntos locales que no encajan mejor en otra sección.

## Reglas editoriales
- La sección depende del contenido, no del medio.
- Conservar el título original, medio, autoría si figura, fecha y URL.
- No copiar artículos completos ni imágenes protegidas sin autorización. El pre-renderizado no descarga ni reutiliza imágenes de páginas de terceros; solo admite imágenes incorporadas con crédito y derechos declarados.
- No inventar bajadas, resúmenes, citas, autores ni datos que no estén en la fuente.
- Identificar los comunicados oficiales como información institucional, no como cobertura independiente.
- En policiales, conservar la atribución y el lenguaje presuntivo del medio; proteger especialmente a víctimas, menores y personas vulnerables.
- Agrupar duplicados sin borrar coberturas diferentes.
- Corregir o retirar fichas cuando el enlace, la atribución o el vínculo territorial sean incorrectos.
- La inclusión de una ficha no debe presentarse como confirmación independiente de todos los hechos publicados por terceros.

## Límites
Google News RSS no garantiza cobertura exhaustiva, orden cronológico perfecto ni acceso a todos los medios. La automatización puede omitir noticias o clasificar mal una publicación. La portada debe informar esta limitación y dirigir siempre a la fuente original. Se respetan límites técnicos, condiciones de uso y medidas de acceso de cada sitio.

## Evolución prevista
Incorporar una bandeja de revisión privada y autenticada para corregir secciones, marcar duplicados, gestionar rectificaciones y distinguir publicaciones revisadas por una persona. No exponer herramientas de administración sin autenticación.
