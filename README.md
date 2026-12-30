# EN TERRITORIO

Diario digital automatizado con foco inicial exclusivo en **San Patricio del Chañar, Neuquén**.

## Estado del proyecto

Plataforma en desarrollo y validación. El objetivo es detectar referencias públicas, organizarlas y publicarlas con trazabilidad. La automatización no equivale a una redacción periodística ni a una verificación independiente.

## Arquitectura

- `public/`: diario digital responsive con secciones editoriales, clima, radar de temas, agenda, servicios locales, datos de edición, manifiesto PWA, icono y caché offline.
- `scripts/collect.py`: motor de consulta, normalización, clasificación, deduplicación y generación de datos.
- `config/sources.json`: consultas y límites territoriales.
- `tests/`: pruebas automatizadas del motor.
- La interfaz incluye búsqueda ampliada, orden cronológico/por circulación/medio y paginación progresiva para evitar cargar cientos de tarjetas de una sola vez.
- `.github/workflows/diario.yml`: pruebas, recopilación y despliegue.
- `docs/ARQUITECTURA.md`: diseño técnico, criterios de datos y hoja de ruta.

## Ciclo automático

1. GitHub Actions inicia el ciclo cada 30 minutos o por ejecución manual.
2. Se ejecutan las pruebas automáticas.
3. El recopilador consulta Google News RSS y GDELT mediante endpoints públicos.
4. Se normalizan fechas y enlaces; los enlaces de Google News intentan resolverse al dominio editorial original y conservan el enlace del agregador como respaldo; se filtra por mención explícita de San Patricio del Chañar y se agrupan duplicados.
5. Se generan indicadores de estado, conteos y errores por proveedor.
6. Se integra la edición al archivo histórico de hasta 365 días y 2.000 referencias.
7. Se validan los JSON, la sintaxis JavaScript, el manifiesto y los recursos offline.
8. Los datos se guardan en la rama principal con rebase y reintentos ante cambios concurrentes.
9. El sitio y sus datos se publican juntos en GitHub Pages.

La persistencia del archivo histórico requiere guardar los dos JSON de datos en `main`. El flujo limita los cambios a esos archivos, los excluye de los disparadores recursivos y reintenta el push mediante rebase si la rama avanzó durante la ejecución.

## Secciones públicas del diario

- **Portada y actualidad:** noticias agrupadas por temas y secciones (comunidad, producción, gestión, deportes, cultura, tránsito y ambiente).
- **Clima local:** condiciones actuales y pronóstico de cinco días para San Patricio del Chañar mediante Open-Meteo, con temperatura, sensación térmica, humedad, viento, probabilidad de lluvia, índice UV, amanecer y atardecer. Requiere conexión; puede mostrar el último dato guardado en ese dispositivo si la consulta falla. Se incluye atribución al proveedor y acceso a alertas oficiales del SMN.
- **Radar local:** temas con mayor circulación detectada y volumen de referencias por sección. La cantidad de publicaciones mide cobertura detectada, no confirmación independiente.
- **Agenda y actividad:** selección automática de referencias sobre cultura, deportes, convocatorias y actividades. No equivale a una agenda oficial completa.
- **Información útil:** enlaces a la Municipalidad, información de la localidad, Servicio Meteorológico Nacional y parte diario de rutas de Vialidad Provincial.

El estado de rutas se consulta en la fuente oficial externa: el sitio no interpreta ni reproduce automáticamente el parte vial.

## Criterios editoriales y técnicos

- El foco territorial local es obligatorio en esta etapa.
- La expansión regional permanece desactivada.
- Se conserva el enlace original y el dominio de cada publicación.
- No se inventan titulares, fechas ni fuentes.
- Los resultados son referencias encontradas automáticamente; no constituyen verificación periodística independiente.
- Los fallos de un proveedor se registran sin cancelar las consultas restantes.
- La frecuencia programada es una intención operativa de GitHub Actions, no una garantía de ejecución exacta al minuto.

## Experiencia móvil y disponibilidad

- El sitio incluye manifiesto instalable y diseño adaptable a pantallas pequeñas.
- Un service worker conserva recursos esenciales y la última edición disponible para consultas sin conexión, cuando el navegador permite almacenamiento.
- La instalación depende del navegador y del dispositivo; no todos muestran el mismo aviso.
- El modo offline puede mostrar una edición anterior: la fecha de actualización siempre debe consultarse.
- El archivo histórico conserva hasta 365 días y 2.000 referencias, sujeto a los resultados que hayan sido detectados por las fuentes.

## Activación y control

1. En GitHub, abrir **Settings → Pages → Build and deployment** y seleccionar **GitHub Actions** como fuente, si todavía no está configurado.
2. Abrir la pestaña **Actions** y revisar el resultado del flujo.
3. Confirmar que la publicación de Pages finalice correctamente.
4. Comparar el estado de la portada con el JSON generado y con las fuentes originales.

## Límites conocidos

- Google News RSS y GDELT no representan todas las publicaciones existentes.
- Una noticia puede ser local aunque no incluya el nombre completo del pueblo; el filtro conservador puede dejarla afuera.
- Una mención local no demuestra por sí sola que todo el contenido trate sobre la localidad.
- No se rastrean sitios indiscriminadamente ni se eluden controles de acceso.
- Los indicadores de relevancia y categoría son reglas automáticas, no juicio editorial humano.

## Próximas etapas

1. Incorporar un catálogo curado de RSS y fuentes oficiales directas.
2. Medir cobertura, frescura, duplicados y fallos por proveedor.
3. Mejorar la detección de contexto local sin incorporar falsos positivos.
4. Crear archivo histórico y páginas por tema.
5. Habilitar la región solo con reglas territoriales separadas y prioridad local explícita.

No requiere claves API ni servicios pagos para la arquitectura actual. La disponibilidad y frecuencia de los resultados dependen de los proveedores públicos y de GitHub Actions.
