# Monitor informativo horario — EN TERRITORIO

## Qué hace
- Consulta periódicamente los canales RSS habilitados en `data/sources.json`.
- Busca referencias territoriales y temáticas mediante `data/keywords.json`.
- Normaliza enlaces y evita guardar dos veces la misma URL.
- Conserva titulares, sumarios breves, fecha publicada, fuente, enlace y términos coincidentes en `data/inbox.json`.
- Descarta elementos con más de 14 días cuando el feed informa una fecha interpretable.
- Mantiene un máximo de 1.000 candidatos en la bandeja.

## Qué no hace
- No redacta artículos completos.
- No copia el cuerpo íntegro de los medios.
- No verifica por sí solo que una noticia sea verdadera o que tenga impacto directo en San Patricio del Chañar.
- No publica automáticamente: todo elemento ingresa con estado `pending_review`.
- No modifica `data/news.json`, la portada, las secciones ni las páginas públicas del diario.

## Frecuencia
El workflow `.github/workflows/monitor-hourly.yml` usa `17 * * * *`: una ejecución por hora, en UTC, y también permite ejecución manual desde GitHub Actions (`workflow_dispatch`). Se eligió el minuto 17 para reducir la congestión que GitHub advierte al inicio de cada hora. La programación puede sufrir demoras y no constituye una garantía de ejecución exacta al minuto.

En repositorios públicos, GitHub puede desactivar los workflows programados luego de 60 días sin actividad en el repositorio. Si ocurre, hay que reactivarlo desde la pestaña Actions.

## Fuentes
- Los RSS habilitados son fuentes de detección, no avales editoriales.
- Las páginas oficiales y técnicas sin RSS quedan documentadas como fuentes de consulta manual.
- La Municipalidad de San Patricio del Chañar está incluida como fuente primaria, pero no se automatiza su web porque no se confirmó un RSS público ni se incorporó un extractor HTML específico.
- El monitor registra errores por fuente en el log de la ejecución. Si fallan todas las fuentes RSS, el workflow termina con error.

## Flujo editorial recomendado
1. Revisar el enlace original y su fecha.
2. Confirmar si el hecho involucra a San Patricio del Chañar o si solo es una noticia provincial/regional.
3. Contrastar nombres, cifras, fechas y estado de obras con fuentes primarias.
4. Identificar si es noticia, comunicación institucional, agenda, servicio, análisis u opinión.
5. Redactar una pieza propia y atribuir la fuente.
6. Cargarla en `data/news.json` solo después de la revisión editorial.

## Archivos
- `data/sources.json`: catálogo de fuentes.
- `data/keywords.json`: anclas geográficas y vocabulario temático.
- `data/knowledge-base.json`: antecedentes y contexto territorial.
- `data/inbox.json`: bandeja de candidatos detectados.
- `scripts/monitor_sources.py`: lector RSS y clasificador.
- `.github/workflows/monitor-hourly.yml`: programación horaria.

## Límites y mantenimiento
El sistema usa Python estándar, sin servicios externos pagos ni claves API. Los sitios pueden cambiar sus feeds, bloquear solicitudes o publicar títulos sin contexto suficiente. Revisar periódicamente los registros de Actions y actualizar el catálogo. La base de conocimiento contiene contexto fechado: no convertir antecedentes históricos en datos actuales.


## Ampliación editorial 1.7
El catálogo `data/sources.json` ahora distingue fuentes verificadas en consulta web de feeds heredados pendientes de revalidación. Un sitio puede ser fuente útil aunque no disponga de RSS; esas páginas se consultan manualmente y no se consideran monitoreadas automáticamente.

Se agregaron carpetas editoriales en `data/editorial-dossiers.json` y un plan maestro en `data/coverage-plan.json`. Son herramientas internas: no constituyen noticias publicadas ni hechos confirmados. Cada tema requiere investigación, fuentes, derecho a respuesta y actualización de su estado.
