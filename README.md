# Mis tickets

App web para casa: se hace una foto de un ticket o factura y se guarda en Google Drive por año, trimestre, mes y categoría.
Con buscador, garantías, devoluciones y resumen de gastos. Funciona en iPhone y Android desde el navegador.

- Sin compilación: se publica tal cual con GitHub Pages (rama `main`, carpeta raíz). Pruebas: `npm test`.
- `app.js`: la app. `leer.js`: entiende el texto de un ticket sin IA. `sw.js`: sin conexión y «Compartir» de Android.
- Los datos están solo en el Drive de quien la usa. Aquí no hay tickets ni claves.
