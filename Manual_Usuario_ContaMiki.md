# 📊 Manual de Usuario: ContaMiki

**Versión 1.5 (enero de 2027).** Cómo se usa. Instalación y configuración: [`README.md`](README.md). Funcionamiento por dentro: [`docs/FUNCIONAMIENTO.md`](docs/FUNCIONAMIENTO.md).

---

## 1. Qué hace
ContaMiki es tu **contabilidad personal y familiar**: anotas o importas tus movimientos, se **sincroniza con tu banco**, **empareja tus tickets** con los cargos, y te da **gráficos** y un **aviso cada mañana**. Tus datos están en tu propio servidor.

---

## 2. Entrar
1.  **Regístrate** con tu correo y verifica con el enlace que recibirás.
2.  Activa el **doble factor** (app autenticadora) en el **menú de usuario → Seguridad 2FA**.
3.  Activa **Face ID / huella**: al entrar con contraseña y código, la app te ofrece activarlo; después entras con un toque.
4.  Instala la app en el móvil («Añadir a pantalla de inicio»).

---

## 3. Cuentas, familias y categorías
*   **Cuentas:** tus cuentas corrientes, ahorro, efectivo o tarjetas, cada una con su divisa, icono y saldo.
*   **Familias:** grandes bloques (Hogar, Alimentación, Transporte, Ocio, Salud, Nóminas…).
*   **Categorías:** dentro de cada familia, lo concreto (Mercadona, Carnicería, Restaurantes…).
*   Puedes tener **varias contabilidades** (Casa, Negocio…) y cambiar entre ellas al instante.

---

## 4. Apuntes
*   **Nuevo apunte:** fecha, cuenta, importe y categoría. Un cobro que asignas a una familia de gasto se queda como **reembolso** (resta del gasto, no cambia de signo).
*   **⭐ Favoritos:** guarda los apuntes que repites (el pan, el café) y créalos con **un toque**.
*   **🔁 Recurrentes:** alquiler, nóminas, suscripciones… con periodicidad mensual, quincenal, trimestral o anual y aviso de pendientes.
*   **Transferencias** entre tus cuentas.
*   **Revisar:** cada apunte está *pendiente de revisar* o *validado* (✓). «Puntear» revisa varios.
*   **Importar** extractos Excel o CSV: se detectan las columnas y ves una vista previa antes de confirmar.

---

## 4 bis. Tickets y facturas
*   Adjunta **PDF o fotos** a un movimiento y ábrelos en el visor (zoom, pantalla completa, descargar).
*   **Buzón de tickets:** deja PDFs o fotos en la carpeta compartida, o súbelos desde el iPhone con el atajo **«Subir a ContaMiki»** (Compartir → Subir a ContaMiki). Al pulsar **«Conciliar tickets del buzón ahora»** (o en el barrido diario) se emparejan con el cargo del banco por importe y fecha.
*   Lo que subes a mano se renombra al formato `AAAA-MM-DD Comercio 12.34 EUR.pdf`.

---

## 5. Banco
En *Ajustes → Bancos & Tickets* conecta tu banco con **Open Banking** (guía en el README), asigna cada cuenta del banco a una de tus cuentas y la app **sincroniza sola cada mañana** (o a mano, todas las cuentas o solo una). No duplica movimientos, reconoce los que cambian de fecha y detecta los **traspasos** entre tus cuentas. Comprueba que los **saldos cuadran** con los del banco.

---

## 6. Gráficos y resumen
*   **Resumen:** patrimonio, ahorro del periodo, gastos e ingresos por familias; en el móvil, una tarjeta y pestañas *Gastos / Ingresos*.
*   **Gráficos:** pulsa una familia y luego una categoría; al llegar verás los **movimientos que suman esa cifra**, de mayor a menor importe. «Volver» sube un nivel.
*   **Análisis con IA** (si está configurada).

---

## 7. Avisos de cada mañana
En *Ajustes → Bancos & Tickets* activa **Telegram** (crea tu bot con @BotFather, pon el token y tu Chat ID y pulsa *Probar*) y/o **correo**. Recibes una tabla con los movimientos nuevos, un resumen y el **cuadre de cuentas**. El botón **«Revisar y aprobar N movimientos»** abre una página de un solo uso para darlos por repasados sin tocar categorías ni importes.

---

## 8. Compartir con otras personas
Invita a tu pareja o socios a una contabilidad con permiso de **edición** o de **solo lectura** (*Ajustes → Usuarios*).

---

## 9. Copias de seguridad
Hay una **copia diaria automática** de cada contabilidad; se restauran desde *Ajustes → Gestión*.

---

## 10. Solución de problemas
*   **No entra Face ID:** la pantalla de acceso explica por qué (no admitido, no activado, cancelado…). Actívalo tras entrar con contraseña y código.
*   **Un movimiento aparece dos veces:** revisa si es un traspaso entre tus cuentas; la app lo detecta al sincronizar.
*   **Un ticket no se empareja:** comprueba que el importe y la fecha coinciden (±3 días) o pon el comercio en el nombre del fichero.
*   **No llega el correo de verificación:** revisa el correo no deseado y la configuración de correo del servidor.
*   **Los cambios no se guardan:** el indicador de guardado muestra el estado; recarga la app.

---
*Manual de ContaMiki v1.5 — enero de 2027.*
