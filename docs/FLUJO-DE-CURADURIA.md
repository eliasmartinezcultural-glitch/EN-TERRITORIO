# Flujo operativo de EN TERRITORIO

## Detección automática
1. **Consultar:** el monitor ejecuta las búsquedas configuradas cada hora.
2. **Identificar la fuente:** el medio debe coincidir con una fuente activa del directorio.
3. **Comprobar territorio:** el título o el extracto RSS deben incluir una frase local directa o una entidad local registrada. Una mención genérica no basta.
4. **Comprobar fecha:** solo se admiten publicaciones dentro de la ventana de retención configurada.
5. **Resolver el origen:** el enlace debe conducir al dominio del medio identificado; los enlaces agregadores sin resolver se descartan.
6. **Evitar duplicados:** comparar URL y huella del registro.
7. **Clasificar:** sugerir una sección por palabras clave. La clasificación automática es orientativa.
8. **Filtro sensible:** no publicar automáticamente coberturas sobre menores, violencia sexual, suicidio o femicidio; quedan excluidas del proceso automático.
9. **Publicar ficha:** incorporar título, fecha, medio, autoría disponible, localización y enlace original.

## Qué significa publicar
La publicación automática confirma que el registro superó filtros técnicos de fuente, fecha, enlace y coincidencia territorial. **No significa que una persona haya verificado de manera independiente todos los hechos del artículo original.** El sitio debe explicarlo claramente y no usar expresiones como “verificado por la redacción” si no hubo revisión humana.

## Validación y publicación técnica
- Validar el archivo antes y después de cada recolección.
- Exigir HTTPS, dominio coincidente con el medio registrado, IDs seguros y ausencia de duplicados.
- El flujo de publicación vuelve a validar antes de construir el sitio.
- El monitor no despliega por su cuenta: el commit de nuevas fichas dispara una sola publicación de Pages.

## Control editorial humano
- Revisar periódicamente enlaces, fechas, atribuciones y clasificación.
- Corregir o retirar fichas con errores, rectificaciones o solicitudes fundadas.
- Revisar especialmente policiales, violencia, salud, menores y datos personales.
- No reproducir artículos, fotografías, videos o audios ajenos sin autorización o licencia.
- Diferenciar comunicados oficiales de coberturas periodísticas independientes.

## Límites
El monitor depende de Google News RSS, de las fuentes indexadas y del resolvedor de enlaces. Puede omitir coberturas, detectar duplicados imperfectamente o clasificar mal. El enlace original es la referencia para ampliar información.

## Próxima mejora
Desarrollar un panel privado autenticado para revisión, correcciones, archivo, seguimiento de rectificaciones y registro de decisiones editoriales.
