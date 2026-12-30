# Marco legal y reglas de publicación de EN TERRITORIO

## Alcance

EN TERRITORIO es un índice digital automatizado de publicaciones de terceros vinculadas con San Patricio del Chañar. No reproduce artículos completos ni se presenta como autor de las coberturas originales. Esta política es un estándar operativo conservador, no un dictamen jurídico ni una garantía de cumplimiento en todos los países.

## Reglas obligatorias

1. **Enlaces antes que reproducciones.** La ficha pública conserva título, fecha, medio, autoría disponible, sección, vínculo local y enlace a la publicación original. No copia el cuerpo del artículo.
2. **No republicar fotografías, videos, audios ni ilustraciones ajenas** salvo licencia, autorización o permiso verificable. La ausencia de una imagen no impide publicar una ficha.
3. **Atribución visible.** Identificar al medio y al autor cuando la fuente lo informa. Nunca inventar una firma.
4. **Sin reescritura automática.** No generar bajadas, resúmenes, citas ni interpretaciones propias que puedan alterar la publicación fuente.
5. **Vínculo local inequívoco.** La coincidencia de palabras clave debe identificar a la localidad o a una entidad local conocida. “Neuquén”, “Vaca Muerta”, “Añelo” o “Chañar” aislado no bastan.
6. **Presunción de inocencia y atribución.** En policiales y judiciales se conserva el título del medio y se enlaza la fuente. No se agregan nombres, domicilios, imágenes ni datos sensibles que no sean necesarios.
7. **Protección de niñas, niños y personas vulnerables.** No incorporar datos identificatorios, imágenes o información íntima innecesaria. Los casos de violencia sexual, salud y menores requieren especial cautela.
8. **Privacidad y minimización.** No crear perfiles de personas, recopilar datos de lectores ni mantener información personal que no sea necesaria para indexar la publicación.
9. **Corrección y retiro.** Si una fuente corrige, elimina o reclama una publicación, el registro debe poder actualizarse o retirarse. La automatización debe conservar la URL original y la fecha de detección para facilitar la trazabilidad.
10. **Transparencia de automatización.** La portada informa que la detección y clasificación son automáticas y que puede haber errores. No afirmar verificación humana cuando no existió.
11. **Respeto técnico.** No eludir paywalls, autenticaciones, CAPTCHAs ni medidas de acceso; respetar límites de frecuencia, condiciones de uso y mecanismos de exclusión de los sitios.
12. **Jurisdicción.** Cuando una fuente o titular esté sujeto a reglas de otro país, evaluar la normativa aplicable antes de reutilizar cualquier contenido más allá de un enlace y metadatos mínimos.

## Normas de referencia

- **Argentina — Ley 11.723 de Propiedad Intelectual.** Los artículos 1 y 2 protegen obras y facultades de reproducción; el artículo 28 contempla el uso de noticias de interés general y exige expresar la fuente cuando se publican en su versión original. EN TERRITORIO adopta el criterio más prudente: metadatos mínimos, atribución y enlace, sin copiar artículos ni imágenes.
- **Argentina — Ley 25.326 de Protección de Datos Personales.** Aplicar finalidad, pertinencia, calidad, seguridad y confidencialidad. Evitar convertir las noticias en perfiles o bases de datos personales.
- **Unión Europea — Directiva (UE) 2019/790, artículo 15.** Reconoce derechos específicos de editores de publicaciones de prensa para determinados usos en línea, pero excluye los actos de hiperenlace y el uso de palabras individuales o extractos muy breves dentro de su ámbito. No debe extrapolarse como regla mundial.
- **Convenio de Berna.** Marco internacional de protección de obras literarias y artísticas, aplicado mediante las legislaciones nacionales. Los alcances y excepciones dependen de cada jurisdicción.
- **Unión Europea — Reglamento General de Protección de Datos (RGPD/GDPR), Reglamento (UE) 2016/679.** Si el tratamiento entra en su ámbito territorial, aplicar licitud, transparencia, limitación de finalidad, minimización, exactitud, limitación de conservación, seguridad y responsabilidad proactiva.
- **Estados Unidos — Copyright Act, sección 512 (DMCA).** Puede resultar relevante para servicios alcanzados por la normativa estadounidense y contempla un procedimiento de notificación y retiro de material presuntamente infractor. No es una regla universal ni sustituye el análisis de la ley aplicable.

## Criterio de automatización

La publicación automática solo se habilita si se cumplen todas estas condiciones: fecha válida y reciente, fuente registrada y activa, título con una identificación local inequívoca, URL canónica del medio de origen y ausencia de duplicado. Si falla una condición, el sistema descarta la coincidencia y conserva las publicaciones ya incorporadas.

Este documento establece reglas de producto. Antes de monetizar, sindicar contenido o incorporar material de terceros, corresponde una revisión jurídica profesional en las jurisdicciones relevantes.


## Dependencia técnica de enlaces

El monitor utiliza `@webcrawlerapi/google-news-url-resolver` (versión 0.1.0, licencia MIT) para convertir los enlaces agregadores de Google News en URLs de los medios originales. El resolvedor depende de un mecanismo interno no documentado por Google y puede verse afectado por cambios, límites de frecuencia o bloqueos. Si no obtiene una URL del medio, no publica esa ficha.
