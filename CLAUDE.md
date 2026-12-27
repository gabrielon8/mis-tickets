# Mis tickets: notas para Claude

App de gastos y tickets para uso doméstico. Lee también `README.md`. Este repositorio es **público**: nunca pongas aquí datos personales, correos, claves, tickets ni extractos.

## Cómo trabajar
- Habla en español, claro y paso a paso; quien la usa no programa. Quiere una app **sencilla**: antes de añadir una pantalla, mira si cabe en una que ya existe.
- Los cambios van directos a `main`, sin pull request. GitHub Pages publica solo; comprueba que la acción acaba bien.
  Web: https://gabrielon8.github.io/mis-tickets/
- **En cada publicación sube el número de caché de `sw.js`** (`tickets-app-N`). Si no, los móviles siguen viendo lo antiguo.
- Es una app aparte del «Cuaderno del profesor» (trabajo): no mezclar datos, ni cuenta, ni ID de cliente de Google.

## Pruebas
- `npm test`: la lógica (rápido).
- `node pruebas/navegador.cjs`: la app en un móvil simulado, con Drive y Gemini de mentira (necesita Playwright). Mira las capturas si cambias algo visual, también a 320 px.
- Sin comprobar con datos reales, que se sepa (diciembre de 2026): foto de ticket hasta Drive, extracto de un banco de verdad y hoja rellena del cuaderno.

## Decisiones tomadas
- **Aspecto:** siempre fondo negro (`data-theme="dark"`), con azul claro `#a5dbf5` en cabecera, botones e icono. Los cuadros del presupuesto conservan sus colores, como los del cuaderno de papel. Rojo solo para avisar.
- **Carpetas de Drive:** `Categoría / 2026 / 12 Diciembre`. En Ajustes se puede volver a año, trimestre, mes y categoría.
- **Resumen:** círculo grande y barras en el presupuesto; círculos pequeños por categoría en «Cuánto quiero gastar».
- **Se repite cada mes:** vivienda, recibos, suscripciones, «fijo» del cuaderno e inversiones se marcan solos. Seguros e impuestos no: van en «Gastos anuales». Si se desmarca a mano (`noFijo`), no se vuelve a marcar. El recibo real sustituye al apuntado solo.
- **Nunca contar dos veces:** es la regla más importante al unir ticket, gasto escrito, cuaderno y banco. Si hay duda, se pregunta.
- **Extracto del banco:** se lee en el dispositivo; el archivo no se guarda ni se envía.

## Datos
- Todo está en un JSON del Drive de quien la usa, «Lista de Mis tickets (no borrar)»: `{v, ajustes, tickets, metas, movs, anuales, saltados}`. Hay datos reales: los cambios tienen que leer lo que ya existe.
- Escribe siempre con `cambiar(fn)`, que lee lo último antes de guardar (se usa desde varios dispositivos).
- `movs` son ingresos, ahorros e inversiones: nunca se suman como gasto. Un gasto con `anual` tampoco cuenta en el mes.
- La clave de Gemini se guarda solo en cada dispositivo. No la pidas ni la pongas en el código. El ID de cliente de Google no es secreto; el «secreto de cliente» no hace falta.
- Comparte dominio con el cuaderno: `localStorage` siempre con prefijo `tickets-`, borra solo cachés `tickets-app-*` y no llames a `oauth2.revoke`.
