# Modelo de datos de coberturas

El archivo público `data/news.json` contiene fichas de curaduría, no artículos propios.

Campos requeridos para una ficha publicada:
- `id`: identificador único.
- `status`: draft, review, published o archived.
- `title`: título mostrado; por defecto, título original.
- `originalTitle`: título exacto del medio si el título mostrado fue adaptado.
- `section`: categoría del catálogo.
- `date`: fecha de la publicación original (AAAA-MM-DD).
- `sourceName`: medio o periodista que publicó originalmente.
- `sourceUrl`: enlace directo a la publicación.
- `originalAuthor`: autoría tal como aparece en la fuente; si no consta, declarar que no está identificada.
- `localScope`: ámbito territorial identificado en la publicación; requerido para publicar.
- `localRelevance`: opcional. Explicación concreta del vínculo local, redactada por una persona y respaldada por la fuente.
- `summary`: opcional. Bajada breve redactada por una persona, sin copiar el texto original. Si no existe, la ficha debe indicar que se consulte la fuente.
- `imageUrl`: opcional; solo imágenes propias, autorizadas, de dominio público o con licencia compatible.
- `imageAlt`, `imageCredit` e `imageRights`: obligatorios cuando existe `imageUrl`; el texto alternativo debe describir la imagen sin inventar contexto. Para imágenes autorizadas también se exige `imageRightsEvidence`.
- `tags`: etiquetas opcionales.

El sitio solo muestra registros publicados que tengan fuente, enlace y vínculo local explícito.

## Ejemplo de ficha ficticia (estructura, no noticia real)
```json
{
  "id": "ejemplo-001",
  "status": "review",
  "title": "Título original de la publicación",
  "originalTitle": "Título original de la publicación",
  "section": "Actualidad",
  "date": "2026-12-30",
  "sourceName": "Nombre del medio",
  "sourceUrl": "https://example.org/publicacion",
  "originalAuthor": "Nombre que figura en la fuente",
  "localRelevance": "El hecho ocurre en San Patricio del Chañar.",
  "summary": "Descripción breve escrita con palabras propias, sin reproducir el artículo.",
  "tags": ["Chañar"]
}
```


## Directorio de fuentes: `data/sources.json`

El directorio público solo muestra fuentes con `verified: true` y `status: "active"`. Cada registro debe incluir:

- `id`: identificador único.
- `name`: nombre oficial del medio, periodista o institución.
- `type`: categoría (radio, diario, portal, periodista, institución u otra).
- `url`: sitio o perfil oficial verificable.
- `status`: `active` o `inactive`.
- `verified`: booleano. Solo `true` habilita su aparición pública.
- `coverage`: alcance geográfico o temático conocido.
- `description`: descripción breve, opcional.

No cargar teléfonos, correos ni personas de contacto sin fuente pública y verificación. No inventar fuentes para completar el directorio.
