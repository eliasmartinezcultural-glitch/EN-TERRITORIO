# EN TERRITORIO — Modelo editorial y de contenidos

## Alcance
Medio digital de San Patricio del Chañar. Puede incorporar hechos provinciales, nacionales o internacionales únicamente cuando exista una relación comprobable con la localidad.

## Flujo editorial
1. **Recolección:** identificar el hecho y conservar el enlace o documento de origen.
2. **Verificación:** contrastar datos, fechas, protagonistas y contexto.
3. **Edición:** redactar título, resumen, sección, fecha y atribución de fuente.
4. **Revisión:** comprobar precisión, relevancia local, privacidad y riesgo de daño.
5. **Publicación:** únicamente los registros con `status: "published"` aparecen en la portada.
6. **Corrección/archivo:** actualizar el registro y dejar constancia del cambio editorial.

## Estados
- `draft`: borrador interno; no se muestra.
- `review`: pendiente de revisión; no se muestra.
- `published`: publicación visible.
- `archived`: fuera de portada; se conserva en el archivo editorial.

El sitio estático no incluye un panel privado ni autenticación. Los estados son metadatos del flujo de trabajo; el archivo público `data/news.json` debe contener exclusivamente publicaciones aprobadas.

## Reglas de publicación
- No inventar hechos, citas, cifras, declaraciones ni fuentes.
- Toda noticia debe incluir una fuente identificable y un enlace verificable.
- Diferenciar hechos confirmados, hipótesis, testimonios y versiones.
- En policiales: presunción de inocencia, protección de víctimas y menores, evitar datos que faciliten identificación o revictimización.
- En política: pluralidad, atribución de declaraciones y separación entre información y opinión.
- Corregir con transparencia; no borrar silenciosamente errores sustanciales.
- Las noticias externas deben explicar explícitamente su impacto local.

## Crédito de desarrollo
EN TERRITORIO — un desarrollo de Elías Martínez.
