# Mis tickets

App web para casa: se hace una foto de un ticket o factura y se guarda en Google Drive por temática y fecha (o por fecha y temática, en Ajustes).
También se apuntan gastos escribiéndolos («Mercadona 45,30») o con una foto del cuaderno de gastos.
Con buscador, garantías, devoluciones y resumen de gastos. Funciona en iPhone y Android desde el navegador.

- Sin compilación: se publica tal cual con GitHub Pages (rama `main`, carpeta raíz). Pruebas: `npm test` y `node pruebas/navegador.cjs`.
- `cuentas.js`: gastos escritos, repetidos, gastos fijos, presupuesto del mes y consejos de ahorro.
- `extracto.js`: entiende extractos del banco (Excel, CSV y PDF) sin sacarlos del dispositivo.
- `app.js`: la app. `leer.js`: entiende el texto de un ticket sin IA. `sw.js`: sin conexión y «Compartir» de Android.
- Los datos están solo en el Drive de quien la usa. Aquí no hay tickets ni claves.
