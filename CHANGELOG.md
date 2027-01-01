# 📋 CHANGELOG

> `package.json`: 1.5.0. Historial reconstruido desde el repositorio el 1/1/2027 (726 cambios, de enero a diciembre de 2026) y agrupado por etapas. Detalle en [`docs/FUNCIONAMIENTO.md`](docs/FUNCIONAMIENTO.md).

## 2027-01
- **Seguridad:** se retira una ruta de diagnóstico que la app no usaba.

## 2026-12
- **Agentes externos:** alta de un apunte por frase (solo crea, simula por defecto; traspasos entre cuentas propias, ingresos en familia de gasto como reembolso, búsqueda de cuentas por palabras, entrada ya repasada si se valida) y **borrado por identificador** (simula por defecto, copia previa y registro).
- **Aviso matutino de Telegram** breve: tabla de ancho fijo con los movimientos, resumen, **cuadre de cuentas** en tabla y botón **«Revisar y aprobar N movimientos»** (página de un solo uso con «Cerrar y volver a Telegram»).
- **Sincronización:** reconoce movimientos que cambian de fecha y detecta traspasos entre cuentas propias sin duplicar.
- **Tickets:** reconoce la cuota fija mensual; la subida manual se renombra a `AAAA-MM-DD Comercio importe EUR`.
- **Gráficos:** «Volver» en el drill-down y tabla de movimientos de mayor a menor importe al llegar a la categoría; se quita el bloque Patrimonio neto duplicado. Dentro del mismo día, el apunte más reciente arriba.

## 2026-11
- **Claves de acceso (Face ID / huella / PIN, WebAuthn)** con oferta tras el acceso, interruptor en Seguridad 2FA y explicación de por qué no salta.
- **Resumen para el móvil** (tarjeta de patrimonio y ahorro, pestañas Gastos/Ingresos, botón +), cabeceras compactas y menú de usuario en el móvil; zoom con la pinza y deslizar para actualizar.
- **Tickets:** emparejado también por el importe y las fechas del propio PDF y por comercio (hasta 10 días), visor de PDF de varias páginas con zoom, tickets desacoplados a ficheros en disco.
- **Punteo** (revisión de movimientos), importador inteligente con extracción de comercio, correcciones de signos en la sincronización y de reembolsos.
- **Guardado más rápido** (solo se reescribe lo que cambia; espera 1 s; guarda al pasar a segundo plano).
- **Seguridad:** `JWT_SECRET` obligatoria, claves fuera del código, despliegue seguro documentado; correo por servicio central o SMTP.
- README con demostración animada, desarrollo local y sección «Sobre el autor».

## 2026-01 a 2026-03
- Primeras versiones: estructura de cuentas, familias y categorías, entrada de apuntes, favoritos y recurrentes, importador CSV/XLSX, exportación a PDF, gráficos con flujo de categorías, copias de seguridad, multi-contabilidad y colaboración, 2FA, **Open Banking (Enable Banking)**, buzón de tickets, PWA y despliegue en Docker; servicio de correo central y Tailwind servido en local.
