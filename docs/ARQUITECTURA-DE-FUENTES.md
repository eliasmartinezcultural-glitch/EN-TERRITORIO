# EN TERRITORIO · Arquitectura de fuentes y monitoreo

## Objetivo
Reunir publicaciones de distintos medios, radios, portales y organismos cuando tengan relación directa y demostrable con San Patricio del Chañar.

## Capas del sistema
1. Directorio (data/sources.json): registra identidad, tipo, URL y alcance. verified=true confirma la existencia de la fuente y su URL; no certifica la veracidad de cada noticia.
2. Monitoreo (data/monitoring.json): contiene consultas de descubrimiento ejecutadas mediante Google News RSS.
3. Bandeja (data/inbox.json): almacena candidatos con título, medio, enlace original, fecha, consulta y sección sugerida.
4. Clasificación: el algoritmo propone una sección por palabras clave. Es una sugerencia, nunca una decisión editorial definitiva.
5. Verificación humana: abrir la publicación original y comprobar existencia, fecha, localidad, contexto, autoría y estado del hecho.
6. Publicación (data/news.json): solo fichas aprobadas con status="published" aparecen en el diario.

## Secciones
- Policiales: seguridad, investigaciones, siniestros y actuaciones judiciales. Diferenciar denuncia, sospecha, imputación, procesamiento, condena y absolución.
- Política: instituciones, elecciones, gestión pública, Concejo Deliberante y decisiones políticas.
- Economía: producción, empleo, empresas, comercio, energía e inversiones con impacto local.
- Cultura: patrimonio, arte, música, fiestas, eventos y expresiones culturales.
- Deportes: clubes, deportistas, competencias y resultados.
- Sociedad: comunidad, barrios, educación, salud, organizaciones y vida cotidiana.
- Servicios: cortes, alertas, tránsito, transporte, trámites y avisos útiles.
- Región: hechos externos con impacto concreto y explicado en San Patricio del Chañar.
- Actualidad: asuntos locales que no encajan mejor en otra sección.

## Reglas editoriales
- El vínculo local debe ser explícito: el hecho ocurre en Chañar o tiene consecuencias concretas en la localidad.
- La sección depende del contenido, no del medio.
- Conservar el título original, medio, autoría si figura, fecha y URL.
- No redactar bajadas, resúmenes ni versiones propias de las noticias. La ficha solo agrega metadatos: sección, fecha, fuente y localización.
- No copiar artículos completos ni imágenes protegidas sin autorización.
- Identificar los comunicados oficiales como información institucional, no como cobertura independiente.
- En policiales, usar lenguaje presuntivo y atribuir cada dato a su fuente.
- Agrupar duplicados sobre un mismo hecho sin borrar coberturas diferentes.
- Si la publicación desaparece, el enlace falla o no se confirma el vínculo local, no se publica.

## Automatización y límites
El workflow consulta RSS cada tres horas y también puede ejecutarse manualmente. Los resultados son candidatos, no noticias publicadas. Google News RSS no garantiza cobertura exhaustiva, orden cronológico perfecto ni acceso a todos los medios. Se deben sumar fuentes y consultas gradualmente, respetando límites técnicos y condiciones de cada sitio.

## Próxima evolución
Construir un panel privado de revisión para aprobar, corregir sección, marcar duplicados y promover fichas a data/news.json. No exponer un panel de administración público sin autenticación. La portada pública muestra exclusivamente fichas publicadas y conserva los títulos y enlaces originales.
