# Arquitectura de EN TERRITORIO

## 1. Objetivo operativo

Reunir referencias informativas públicas que mencionen explícitamente San Patricio del Chañar. La primera edición no debe diluirse con resultados de Neuquén capital, Centenario u otras localidades. La expansión territorial se habilitará en una fase separada.

## 2. Flujo de datos

```text
GitHub Actions
   |
   v
Pruebas automáticas
   |
   v
Google News RSS + GDELT
   |
   v
Normalización de texto, fecha y URL
   |
   v
Filtro local explícito
   |
   v
Clasificación temática + relevancia
   |
   v
Deduplicación por URL
   |
   v
JSON de edición + consolidación del archivo histórico
   |
   v
Persistencia segura de datos en main
   |
   v
Validación y publicación en GitHub Pages
```

## 3. Modelo de cada referencia

Cada registro puede incluir:
- `id`: identificador estable derivado del enlace.
- `title`: titular de la fuente.
- `url`: enlace original normalizado.
- `summary`: extracto disponible.
- `source` y `source_domain`: procedencia.
- `published_at`: fecha normalizada en UTC o cadena vacía si no existe.
- `provider`: proveedor de descubrimiento.
- `category`: clasificación temática automática.
- `relevance`: puntaje heurístico, no evaluación periodística.
- `freshness`: marca temporal aproximada.
- `scope` y `location`: alcance territorial asignado por esta edición.

## 4. Reglas de calidad

- Rechazar enlaces que no sean HTTP o HTTPS.
- Normalizar parámetros de seguimiento y fragmentos.
- Exigir mención textual inequívoca del nombre local en título o resumen.
- Deduplicar por URL normalizada.
- Conservar la fecha desconocida como desconocida; nunca inventarla.
- Registrar errores por proveedor y continuar con el resto.
- No transformar una referencia en una afirmación propia.
- Mostrar siempre un aviso de recopilación automática y acceso a la fuente original.

## 5. Interpretación de estados

- `ok`: se encontraron referencias y no se registraron errores de proveedores.
- `partial`: se encontraron referencias, pero uno o más proveedores fallaron.
- `empty`: no hubo referencias y no se registraron errores.
- `error`: no hubo referencias y se registraron errores.

Un estado `ok` significa que el proceso técnico terminó sin errores conocidos; no certifica que la cobertura informativa sea completa.

## 6. Seguridad y mantenimiento

- No almacenar credenciales ni claves en el repositorio.
- Usar endpoints públicos y respetar términos y límites de los proveedores.
- Mantener permisos mínimos en GitHub Actions.
- Validar JSON y ejecutar pruebas antes de desplegar.
- No permitir que los datos de noticias modifiquen archivos de código.
- Evitar procesos de rastreo indiscriminado o acceso a contenido restringido.

## 7. Próxima arquitectura

### Etapa A — cobertura local
Curar fuentes oficiales, medios regionales y feeds directos. Registrar para cada fuente su URL, tipo, frecuencia, última consulta, resultado y fiabilidad operativa.

### Etapa B — contexto territorial
Agregar reglas para distinguir noticia local, noticia regional que afecta al Chañar y mención incidental. Las menciones incidentales no deben competir en la portada local.

### Etapa C — archivo y consulta
Crear histórico por fecha, categorías y fuente, manteniendo el JSON como formato de intercambio.

### Etapa D — expansión regional
Añadir localidades como capas independientes, cada una con su propio filtro, puntaje y prioridad. No activar hasta validar cobertura local.

## 8. Archivo histórico

- El sistema combina los resultados de cada ciclo con el archivo anterior.
- La clave de deduplicación se basa en el identificador de la referencia y su URL original.
- Se conservan hasta 365 días y un máximo de 2.000 referencias.
- La fecha de publicación se mantiene separada de la fecha de descubrimiento.
- El workflow persiste únicamente los archivos JSON de datos y reintenta el envío mediante rebase si la rama avanzó.
- Los cambios automáticos en los datos no disparan un ciclo nuevo.

## 9. Experiencia web y modo offline

- El frontend usa HTML, CSS y JavaScript sin frameworks ni servicios pagos.
- El manifiesto describe la instalación como aplicación web progresiva, sujeta a las capacidades del navegador.
- El service worker conserva recursos esenciales y una copia de los datos para lecturas posteriores sin conexión.
- Los datos se solicitan primero a la red; la copia local funciona como respaldo y puede estar desactualizada.
- La interfaz informa el estado de conexión y la fecha de la última edición cargada.

## 10. Principio editorial

EN TERRITORIO es un sistema de descubrimiento y organización de información. La publicación de una referencia no implica que el medio la haya confirmado. La verificación, el contexto y la responsabilidad editorial siguen siendo tareas distintas de la automatización.
