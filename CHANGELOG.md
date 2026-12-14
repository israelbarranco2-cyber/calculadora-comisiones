# Historial de actualizaciones — Comisiones y Préstamos (Mr. Lana)

Cada actualización tiene un número consecutivo (No.), una versión y un código de compilación `AAAA-MM-DD-N`.
El número y el código se ven al final de la app y en `version.json`.

| No. | Versión | Código | Fecha | Commit | Resumen |
|----:|:-------:|:-------|:------|:-------|:--------|
| 1 | 1.0 | 2026-11-17-1 | 2026-11-17 | e90484d | Calculadora de Comisiones como app instalable. |
| 2 | 1.1 | 2026-11-17-2 | 2026-11-17 | cf16cb0 | Nueva calculadora de préstamos: productos editables, interés + IVA, pago por periodo, descuentos y cálculos guardados. |
| 3 | 1.2 | 2026-11-17-3 | 2026-11-17 | 3b86d4d | Préstamos: redondeo por la cifra después de las milésimas. |
| 4 | 1.3 | 2026-11-17-4 | 2026-11-17 | ae0d501 | Redondeo fijo por la cifra después de las milésimas, sin opción en ajustes. |
| 5 | 1.4 | 2026-11-17-5 | 2026-11-17 | fde6803 | Pantalla de acceso por suscripción (se activa al poner la URL del servidor); el service worker no guarda respuestas de acceso. |
| 6 | 1.5 | 2026-11-17-6 | 2026-11-17 | a047bdc | Acceso nivel 2: la calculadora se publica cifrada (app.enc), prueba gratis, clave por celular y catálogo del administrador. |
| 7 | 1.6 | 2026-11-17-7 | 2026-11-17 | 36ed1ae | Modo gratis por defecto (interruptor «Cobro activo»); textos sin pagos cuando es gratis. |
| 8 | 1.7 | 2026-12-08-1 | 2026-12-08 | e4a2212 | Productos i20, i30 e i40; tasa editable por producto; interés diario = tasa ÷ 30 × días; seguro automático (menos de $7,000 = $100, desde $7,000 = 1.5 %); botón Recalcular; pagos pendientes descontados del importe a entregar. |
| 9 | 1.8 | 2026-12-13-1 | 2026-12-13 | e90ebca | Buscador de actualizaciones (al abrir, cada 30 min, al volver a la app) con aviso y botón «Actualizar ahora»; número de actualización visible; protección básica (CSP, bloqueo de marcos y de dominios no autorizados); caché v4; los datos se guardan solo en cada equipo y la app ya no puede enviar información a ningún servidor; botón «Enviar sugerencia» para la mejora continua; ideas de negocio en NEGOCIO.md; acceso por teléfono preparado y apagado: modo autónomo (registro con aviso de privacidad, activación inmediata, datos solo en cada equipo, interruptores en `version.json`) y modo servidor opcional (código por WhatsApp, sesión de 20 min con cierre a los 3 min sin uso, confirmación del número cada 24 h) y servidor en `acceso-servidor/` con hojas de eventos y resumen solo para el administrador; tasas por sucursal (10 sucursales editables) e informe mensual por sucursal con botón de copiar. |
| 10 | 1.9 | 2026-12-13-2 | 2026-12-13 | f3d9a1c | Versión básica gratis: calculadora de comisiones y préstamos con registro de usuario (nombre y celular), aviso de privacidad completo con responsable, domicilio y correo, y datos guardados solo en cada equipo. Se actualiza sola en los equipos que ya la tienen. |
| 11 | 1.10 | 2026-12-13-3 | 2026-12-13 | a67ab95 | Sugerencias de mejora y reporte de fallas en el cálculo (con opción de incluir el último cálculo, sin el nombre del cliente) que llegan al administrador; envío por correo como alternativa; registro privado de usuarios, accesos y uso para el administrador preparado (se activa al conectar la hoja privada); servidor con hoja de sugerencias y protección contra fórmulas inyectadas. |
| 12 | 1.10 | 2026-12-13-4 | 2026-12-13 | 91fe9bb | Se activa el registro privado para el administrador: la app ya envía altas, accesos y uso a la hoja privada del administrador (antes solo quedaba en cada equipo). No cambia nada para quien usa la calculadora. |
| 13 | 1.11 | 2026-12-13-5 | 2026-12-13 | — | Control de versiones y permisos desde el panel del administrador: cada aviso a la hoja privada dice qué actualización usa la persona. Al abrir, la app pregunta si su acceso sigue activo; si el administrador la suspendió, la bloqueó o la dio de baja, lo dice con claridad (y en la baja ofrece borrar sus datos del equipo). Sin internet sigue funcionando. Se publicó junto con la 14. |
| 14 | 1.12 | 2026-12-13-6 | 2026-12-13 | e2141c3 | El botón «Sugerencias o quejas» ahora también recibe quejas, además de sugerencias de mejora y fallas en un cálculo; todo llega al panel del administrador, que las revisa y decide cuáles se hacen. Primera actualización que llega a GitHub Pages desde la 7 (la página se publicaba desde la rama gh-pages, que se quedó en el 17 de noviembre): con ella llegan también las mejoras de la 8 a la 13. |
| 15 | 1.13 | 2026-12-13-7 | 2026-12-13 | pendiente | Préstamos: al agregar una sucursal o cambiarle el nombre, el nombre nuevo aparece de inmediato en todas partes (lista de la calculadora, «Tasas por sucursal», resultado e informe mensual); antes «Tasas por sucursal» seguía diciendo «Nueva sucursal» hasta salir y volver a entrar. Lo mismo al cambiar el nombre o el % de un producto. El último cambio se guarda aunque la app se cierre de inmediato. |

## Cómo registrar una actualización nueva
1. Subir `n` y `build` en `version.json` y la constante `N`/`BUILD` en `index.html`.
2. Agregar una fila a esta tabla y una línea en `MEJORAS.md`.
3. Hacer commit y push.
