# EN TERRITORIO

Diario digital automatizado con foco inicial exclusivo en San Patricio del Chañar, Neuquén.

## Arquitectura inicial
- `public/`: sitio estático publicado en GitHub Pages.
- `scripts/collect.py`: recopilación programada desde fuentes públicas.
- `config/sources.json`: consultas y fuentes configurables.
- `.github/workflows/diario.yml`: actualización y publicación programadas.

## Funcionamiento
GitHub Actions ejecuta el recopilador cada 30 minutos. El sistema consulta Google News RSS y GDELT, aplica filtros geográficos conservadores, elimina duplicados y genera `public/data/news.json`. La portada muestra titulares, fecha, fuente y enlace al contenido original.

## Criterios editoriales y técnicos
- No se inventan noticias ni se reescriben titulares como si fueran hechos.
- Cada elemento conserva el enlace y la fuente original.
- La coincidencia geográfica es obligatoria para la primera etapa local.
- Las noticias repetidas se agrupan por URL/título.
- Los resultados son una recopilación automatizada, no una verificación periodística independiente.
- Los errores de una fuente no deben impedir procesar las demás.

## Activación
1. Habilitar GitHub Pages en Settings → Pages → Build and deployment → GitHub Actions.
2. Revisar la pestaña Actions y ejecutar el workflow manualmente una vez.
3. El workflow también corre automáticamente cada 30 minutos.

## Próximas etapas
1. Auditoría de fuentes locales y regionales.
2. Ampliación de fuentes oficiales y RSS directos.
3. Mejoras de relevancia, detección de duplicados y trazabilidad.
4. Expansión regional sin perder prioridad local.
5. Panel público de estado del sistema y métricas de actualización.

No requiere claves API ni servicios pagos para esta primera versión. La disponibilidad y frecuencia real de los resultados dependen de las fuentes consultadas y de GitHub Actions.
