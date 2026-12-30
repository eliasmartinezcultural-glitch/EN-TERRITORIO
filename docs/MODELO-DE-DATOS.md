# Modelo de datos — EN TERRITORIO

## Archivo público
`data/news.json` es la fuente de publicaciones que consume la portada. Debe ser un array JSON. Se inicia vacío intencionalmente: no se cargan noticias ficticias.

## Campos por noticia
| Campo | Requisito | Uso |
|---|---|---|
| id | obligatorio | Identificador único y estable |
| status | obligatorio | Solo `published` se muestra |
| title | obligatorio | Titular |
| summary | obligatorio | Bajada breve |
| section | obligatorio | Debe coincidir con `data/sections.json` |
| date | obligatorio | Fecha ISO `AAAA-MM-DD` |
| sourceName | obligatorio | Medio, institución o documento de origen |
| sourceUrl | obligatorio | Enlace HTTP/HTTPS a la fuente |
| updatedAt | opcional | Última actualización |
| author | opcional | Firma o redacción |
| articleUrl | opcional | Enlace a nota completa |
| imageUrl | opcional | Imagen HTTP/HTTPS con derechos de uso |
| tags | opcional | Palabras clave |
| featured | opcional | Señal editorial para futuras portadas |

## Ejemplo de estructura (no es una noticia real)
```json
{
  "id": "identificador-unico",
  "status": "published",
  "title": "Titular verificado",
  "summary": "Resumen factual con vínculo explícito con San Patricio del Chañar.",
  "section": "Actualidad",
  "date": "2026-12-30",
  "sourceName": "Nombre de la fuente",
  "sourceUrl": "https://example.org/fuente",
  "author": "Redacción EN TERRITORIO",
  "tags": ["Chañar", "servicios"],
  "featured": false
}
```

## Catálogo de secciones
Los nombres canónicos están en `data/sections.json`. No crear variantes de escritura para una misma sección.
