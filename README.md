# ContaMiki 📊

<div align="center">
  <img width="500" alt="ContaMiki - Contabilidad Personal en la Nube" src="contamiki.png" />

  <h3>Tu centro de mando financiero personal y familiar: potente, 100% privado y auto-alojado.</h3>

  <p>
    <strong>ContaMiki</strong> es una plataforma financiera moderna y completa diseñada para recuperar el control total de tu dinero. Olvídate de hojas de cálculo tediosas, suscripciones mensuales abusivas o apps comerciales que monetizan tus datos. Con ContaMiki dispones de <strong>Open Banking oficial europeo (PSD2)</strong>, <strong>categorización automática</strong>, <strong>buzón inteligente de facturas y tickets</strong>, <strong>importador masivo</strong> y <strong>análisis visual en tiempo real</strong>, todo corriendo bajo tu propio techo.
  </p>

  <p>
    <a href="#-características-y-operativa-completa"><img src="https://img.shields.io/badge/Operativa-Completa-indigo?style=for-the-badge&logo=cashapp" alt="Operativa" /></a>
    <a href="#-despliegue-con-docker-en-2-minutos"><img src="https://img.shields.io/badge/Docker-Listo_en_2_min-blue?style=for-the-badge&logo=docker" alt="Docker" /></a>
    <a href="#-sincronización-bancaria-open-banking-psd2"><img src="https://img.shields.io/badge/PSD2-Open_Banking_Activo-emerald?style=for-the-badge&logo=bank" alt="Open Banking" /></a>
    <a href="#-licencia"><img src="https://img.shields.io/badge/Licencia-MIT-purple?style=for-the-badge" alt="Licencia" /></a>
  </p>
</div>

<p align="center">
  <picture>
    <source media="(min-width: 900px)" srcset="docs/contamiki_pc.gif" />
    <img src="docs/contamiki_m.gif" width="300" alt="Demostración animada de ContaMiki con datos ficticios" />
  </picture>
  <br /><sub>Demostración con datos ficticios (conexión bancaria, volcado diario con categorización automática, tickets, importador, favoritos y recurrentes).</sub>
</p>

---

## 📚 Documentación
- [Manual de usuario](Manual_Usuario_ContaMiki.md) · [versión imprimible](Manual_Usuario.html)
- [Funcionamiento completo (referencia)](docs/FUNCIONAMIENTO.md) · [Guía de desarrollo](docs/DESARROLLO.md)
- [Estructura](STRUCTURE.md) · [Historial de cambios](CHANGELOG.md) · [AGENTS.md](AGENTS.md) (para asistentes de IA)

---

## ✨ ¿Por qué ContaMiki?

| Característica | Aplicaciones bancarias típicas | Hojas de cálculo tradicionales | ContaMiki 📊 |
| :--- | :---: | :---: | :---: |
| **Privacidad de tus datos** | ❌ En servidores de terceros | ✅ Local | ✅ **100% tuyo (Self-Hosted en Docker)** |
| **Sincronización bancaria** | ⚠️ Solo su propio banco | ❌ Manual | ✅ **Automática multientidad (PSD2)** |
| **Buzón y archivo de tickets** | ❌ Rara vez disponible | ❌ Complejo de enlazar | ✅ **Adjunto PDF/Foto con visor nativo** |
| **Apuntes recurrentes** | ⚠️ Básico o limitado | ❌ Fórmulas manuales | ✅ **Automatización de cobros y pagos periódicos** |
| **Apuntes favoritos** | ❌ No disponible | ❌ Duplicación manual | ✅ **Plantillas rápidas con 1 solo toque** |
| **Multi-Contabilidad (Hogar, Negocio...)** | ❌ No disponible | ⚠️ Archivos separados | ✅ **Cambio de contabilidad con un solo clic** |
| **Colaboración familiar** | ❌ Un solo usuario | ⚠️ Conflictos de edición | ✅ **Multi-usuario con roles y 2FA** |
| **Sin cuotas ni suscripciones** | ❌ Suscripciones mensuales | ✅ Gratuito | ✅ **Gratis, libre y 100% tuyo** |

---

## 🎯 Operativa y Funcionalidades en Detalle

<details open>
<summary><b>Mostrar / ocultar</b></summary>

```mermaid
flowchart LR
    A["🏦 Bancos Españoles / PSD2"] -->|Sincronización 06:00 AM| D["🧠 Motor ContaMiki"]
    B["📲 Atajo iOS / Buzón de Tickets"] -->|Subida PDF & Foto| D
    C["📑 Extractos Excel / CSV"] -->|Importador Inteligente| D
    E["✍️ Apuntes Manuales, Favoritos & Recurrentes"] --> D
    
    D --> F["🏷️ Auto-Categorización por IA"]
    D --> G["📎 Emparejamiento de Tickets"]
    D --> H["📊 Gráficos y Flujo de Caja"]
    D --> I["🔔 Notificaciones (Telegram, Email, App)"]
```

### 1. 🏛️ Estructura Financiera Profesional: Cuentas, Familias y Categorías
ContaMiki no se limita a anotar gastos sueltos: te ofrece un modelo contable de tres niveles intuitivo y flexible:
- **Cuentas Bancarias y Monederos:**  
  Configura todas tus cuentas corrientes, cuentas de ahorro remuneradas, efectivo en cartera, depósitos o tarjetas. Cada cuenta cuenta con su divisa, icono personalizado y saldo consolidado en tiempo real.
- **Familias (Nivel Macro):**  
  Grandes bloques presupuestarios para entender tu estructura de gastos e ingresos de un vistazo (ej. *Hogar*, *Alimentación*, *Transporte*, *Ocio & Viajes*, *Salud*, *Nóminas*, *Inversiones*).
- **Categorías (Nivel Quirúrgico):**  
  Dentro de cada familia, define categorías precisas (ej. dentro de *Alimentación*: *Mercadona*, *Carnicería*, *Restaurantes*, *Cafeterías*). Así sabrás con exactitud matemática a dónde va cada euro.

---

### 2. ✍️ Entrada de Apuntes Manual y Accesos Rápidos
Registrar un movimiento en el día a día es una experiencia inmediata y agradable:
- **Entrada Ultra-Rápida:** Formularios optimizados para móvil y ordenador con selector rápido de fecha, cuenta de cargo/abono, importe e imputación de categoría.
- **Reembolsos:** un cobro (devolución de una tienda, anulación de un pago, Bizum de un amigo que te paga su parte) que categorizas en una familia de gasto se mantiene como **ingreso** dentro de esa familia y resta del gasto neto; no cambia de signo.
- **En el móvil:** zoom con la pinza, deslizar hacia abajo desde arriba para actualizar y menú de usuario en la cabecera.
- **Gráficos con los movimientos que justifican la cifra:** al bajar hasta una categoría (Resumen → familia → categoría), bajo la gráfica de evolución aparece la tabla de movimientos del periodo, **ordenados de mayor a menor importe** (no por fecha), con fecha, concepto, ajuste (reembolso o devolución que resta de la cifra) e importe, y el total al que suman. Un botón **Volver** a la izquierda de las migas de pan retrocede un paso (categoría → familia → resumen).
- **Subida manual con el mismo nombre que las facturas del bot:** lo que se sube a la bandeja de tickets a mano (desde Ajustes, el atajo del iPhone o la API) se renombra solo al formato estándar `AAAA-MM-DD Comercio 12.34 EUR.pdf`. Se respeta la fecha, el importe y el comercio que ya traiga el nombre; lo que falte se lee del PDF (fecha de la factura, total y razón social del emisor) y, si no hay forma, queda «Factura» y la fecha de hoy. Si ya existe un fichero con ese nombre se añade « (2)». La app confirma con qué nombre quedó guardado.
- **Alta de un apunte por frase desde un agente externo (opcional):** `POST /api/agent/transactions/create` con la cabecera `x-agent-key` (variable `AGENT_CREATE_KEY` o, si no existe, `AGENT_DELETE_KEY`; sin clave de al menos 32 caracteres el endpoint responde 404). Recibe fecha, importe, tipo (gasto o ingreso), concepto, cuenta y, si se quiere, categoría; **por defecto solo simula** y devuelve el apunte ya resuelto (cuenta, familia y categoría, esta última por nombre o aprendida del comercio con el mismo motor que la sincronización bancaria) y los posibles duplicados; con `execute: true` lo guarda (con `validado: true`, si tiene categoría, entra ya como repasado; si no, «pendiente de revisar»). Un **ingreso en una categoría de gasto se guarda como reembolso** (resta del gasto, igual que a mano) y un gasto en una de ingresos resta de ese ingreso; la simulación lo indica en `ajuste`. Con `tipo: traspaso` (cuenta origen en `cuenta` y destino en `cuentaDestino`) crea un **traspaso entre cuentas propias** en el mismo formato que los que detecta la sincronización (origen, destino, importe positivo, categoría «Traspaso entre cuentas»); las cuentas se buscan por nombre aproximado («Santander cuenta común»). **Solo crea** (nunca borra ni modifica), un apunte por llamada, importe hasta 20.000 € y fecha entre hace 400 días y mañana; el apunte queda marcado como creado por el agente, y cada alta se anota en `agent_creados.log` con su id para poder deshacerla.
- **Orden de los movimientos del mismo día:** dentro de una misma fecha, el apunte creado más recientemente sale arriba (orden descendente). Cada apunte nuevo (a mano, importado, de la sincronización bancaria o creado por un agente) lleva su momento de creación; los antiguos, sin esa marca, conservan el orden de antes y quedan por debajo de los nuevos del mismo día. El saldo acumulado por cuenta usa el mismo criterio.
- **Resumen pensado para el móvil:** una tarjeta con el patrimonio global (toca para ver el desglose por cuentas) y el ahorro del periodo; debajo, pestañas **Gastos / Ingresos** con una sola lista de familias que se despliegan para ver sus categorías (y tocar una categoría para ver sus movimientos, su gráfica o crear un apunte). La barra superior con el periodo anterior/siguiente queda fija al bajar en el móvil, y los botones de plantillas, banco, importar y nuevo apunte van en una fila justo encima de la tarjeta. El **Diario** comparte la misma cabecera (título, avisos, periodo, barra fija y fila de iconos de entrada).
- **⭐ Apuntes Favoritos:**  
  ¿Compras el pan a diario o tomas café en el mismo bar? Guarda tus gastos e ingresos más repetitivos como apuntes favoritos para generarlos con **un solo toque** en pantalla desde el diario o el resumen, sin volver a rellenar nada.
- **🔁 Apuntes Recurrentes y Periódicos:**  
  Automatiza tus cobros y pagos fijos: alquiler, hipoteca, nóminas, suscripciones (Netflix, Spotify), recibos de luz, seguros o cuotas de comunidad. Define la periodicidad (mensual, quincenal, trimestral, anual) con avisos de pendientes y validación en un clic.
- **Transferencias entre cuentas:**  
  Registra traspasos de fondos entre tus propias cuentas con trazabilidad perfecta de origen y destino.
- **Conciliación y Validación:**  
  Los movimientos cuentan con un indicador de estado (*«Pendiente de revisar»* vs *«Validado con check verde»*). Así siempre sabrás qué movimientos has comprobado y cuáles acaban de entrar.

---

### 3. 📎 Buzón de Tickets Inteligente y Visor Nativo de Facturas
Nunca más perderás una garantía ni un justificante de compra:
- **Adjunta cualquier comprobante:**  
  Soporta facturas en **PDF**, fotos de tickets en **JPG** o **PNG**.
- **🧠 Motor de Análisis y Extracción de PDFs Integrado:**  
  Incorpora un motor nativo de parsing de documentos PDF (basado en `pdf-parse` / Mozilla PDF.js) que descomprime y analiza internamente los flujos de factura digital, extrayendo con total precisión la fecha y el importe total real, incluso en tickets digitales de Mercadona, Amazon, recibos de suministros o facturas complejas sin fecha ni importe en el nombre del archivo. Si el nombre del archivo trae otro importe (p. ej. el bruto de la factura) o el cargo llega días después de la emisión, la conciliación también prueba el «Total a pagar» y las fechas del propio documento (el cargo puede llegar hasta 15 días después de la factura).
- **Visor Interactivo Integrado:**  
  Abre cualquier transacción y previsualiza el PDF o la foto directamente en un visor nativo integrado en la aplicación, con opciones de pantalla completa, zoom y descarga. Al abrir un PDF se **ajusta al ancho de la pantalla** (también en el móvil); el botón «Ajustar» vuelve a ese tamaño.
- **📥 Buzón de Tickets Inbox (`tickets_inbox`):**  
  Deja tus PDFs o fotos en la carpeta compartida de red de tu NAS o envíalos desde tu teléfono móvil. En el barrido diario (o pulsando el botón **«Conciliar tickets del buzón ahora»**), ContaMiki analiza el documento y lo **empareja automáticamente con el movimiento bancario correspondiente**, archivándolo en el apunte y eliminándolo del buzón una vez conciliado.
  Si el fichero llega **sin extensión** (p. ej. desde el atajo del iPhone, con un nombre como «20261118 Mercadona 74,96 €»), ContaMiki detecta por su cabecera si es PDF, JPG o PNG y le añade la extensión; un punto decimal del nombre (74.96) ya no se confunde con una extensión.
  El emparejamiento exige el **mismo importe** y una fecha cercana (±3 días); si el nombre del fichero indica el comercio («2026-11-12 Rituals 31.80 EUR.pdf») y el concepto del cargo lo contiene, acepta además cargos de **hasta 10 días después** (compras con tarjeta que el banco carga con retraso).

---

### 4. 📲 Integración con iPhone, iPad y Atajos de Apple (iOS)
Envía tickets a tu buzón en segundos sin abrir la web:
- **Atajo oficial con Apple Intelligence:**  
  Configura en menos de 1 minuto un atajo que aparece en el menú nativo **Compartir** de iOS.
- **Un toque desde cualquier app:**  
  Estés viendo un recibo en Mail, una foto en la galería o un PDF en WhatsApp, pulsas *Compartir* ➔ *«Subir a ContaMiki»* y viajará directo a tu buzón para ser conciliado.

---

### 5. 🧠 Motor de Auto-Categorización Inteligente
- Cuando sincronizas con el banco o importas extractos, ContaMiki analiza los nombres de comercios y conceptos bancarios.
- Aprende de tus categorizaciones históricas: si siempre asignas *"MERCADONA"* a *Alimentación ➔ Supermercado*, el sistema le asignará esa categoría de forma automática en cuanto detecte el cargo.

---

### 6. 📑 Importador Inteligente de Extractos (Excel y CSV)
¿Tienes meses de histórico o extractos de tarjetas de crédito con liquidación diferida?
- Arrastra directamente el archivo Excel (`.xlsx`, `.xls`) o `.csv` descargado de la banca online.
- El asistente inteligente detecta las columnas, formatea los importes y signos, y te muestra una vista previa interactiva antes de confirmar la importación.

---

### 7. 🏦 Sincronización Bancaria Automática (Open Banking PSD2)
- **Conexión Directa y Homologada:**  
  Conexión nativa con la infraestructura europea de **Enable Banking** bajo la estricta normativa bancaria **PSD2**.
- **Bancos Españoles y Europeos:**  
  Compatible con *CaixaBank, Banco Santander, BBVA, Bankinter, Banco Sabadell, ING, Openbank, Abanca, Kutxabank, Unicaja* y más de 100 entidades.
- **Sincronización Matutina Silenciosa:**  
  El servidor ejecuta un barrido automático programable (por defecto a las **06:00 AM**) para que cuando te despiertes a las 07:00 AM tengas tus saldos actualizados y las facturas emparejadas.
- **Protección Anti-Duplicados:**  
  Un movimiento del banco no se importa dos veces aunque solapen las fechas de consulta: se reconoce por el identificador del propio banco (si lo da) o por cuenta, fecha, importe y sentido, dando preferencia al mismo concepto para que un pago no «consuma» el apunte de su anulación. Si ya existe un apunte con el mismo concepto, fecha e importe pero con el signo contrario, no se duplica y se avisa para que lo revises.
- **Fechas que cambian (fecha de operación, fecha valor y contabilización):**  
  Los bancos dan varias fechas y a veces cambian la fecha (y la referencia) de un movimiento al contabilizarlo, por ejemplo una compra del fin de semana que se contabiliza el lunes. Si un apunte importado ya no lo devuelve el banco y llega otro con el mismo importe, el mismo concepto y una fecha cercana (hasta 3 días, mirando las tres fechas), se reconoce como el mismo movimiento y no se duplica. Si el banco sigue devolviendo los dos, son dos movimientos reales. La sincronización avisa de cuáles ha reconocido así.
- **Traspasos entre tus cuentas:**  
  Cuando un importe sale de una cuenta sincronizada y entra en otra (mismo importe, signo contrario, fechas cercanas), se guarda **un solo apunte de traspaso** (origen → destino) y no un gasto más un ingreso, aunque cada banco lo muestre a su manera. También lo reconoce si ya lo creaste a mano. Si hay varias coincidencias posibles, no toca nada y lo importa para que lo revises. Los traspasos detectados aparecen en el resumen de la sincronización.
- **Sincronización Manual Selectiva:**  
  Posibilidad de sincronizar todas las cuentas vinculadas a la vez o abrir el selector interactivo para centrarse únicamente en una o dos cuentas específicas, además de contar con un botón de sincronización directa en cada cuenta individual.

---

### 8. 🔔 Notificaciones Multicanal (Telegram, Envío de Email y App)
Elige cómo quieres recibir tu resumen financiero matutino:
- **🤖 Bot de Telegram:** Recibe cada mañana un mensaje breve, al grano: una **tabla de ancho fijo** con los movimientos nuevos (fecha, comercio, importe y categoría; los que la IA no ha sabido categorizar salen marcados con ⚠), una línea de resumen (categorizados solos, por categorizar, traspasos, facturas emparejadas y tickets esperando cargo) y el **cuadre de cuentas** en una tabla: por cada cuenta, el saldo del banco, el de ContaMiki y la diferencia («✅» si coinciden; «—» si el banco no da el saldo). Si Telegram rechazara el formato, se reenvía en texto plano. El correo conserva su formato detallado.
  - **✅ Botón «Revisar y aprobar N movimientos»:** si hay movimientos que ContaMiki ha categorizado solo, el aviso lleva un botón que abre una página de la app (enlace de un solo uso, no adivinable y válido 7 días) con la lista de esos movimientos. Al confirmar con otro toque pasan a «ya repasados». No cambia ninguna categoría ni importe. La página de confirmación trae un botón **«Cerrar y volver a Telegram»** para salir sin entrar en la app. Es el **único botón** del aviso: la página que abre trae también «Abrir ContaMiki para editar». El botón azul «✏️ Editar categorías» solo sale cuando no hay nada que aprobar pero sí movimientos pendientes de categorizar (el aviso no lleva enlace de texto). Requiere que `APP_URL` sea una dirección pública (https); si Telegram no admite el color de los botones, se reenvían sin color.
  > **¿Cómo configurarlo en 2 minutos?**
  > 1. Abre Telegram y escribe a [@BotFather](https://t.me/BotFather) el comando `/newbot`. Te dará tu **Bot Token** (ej. `**********:AA*******`).
  > 2. Escribe a [@userinfobot](https://t.me/userinfobot) y pulsa *Iniciar* para obtener tu **Chat ID** (ej. `*********`).
  > 3. ¡Importante! Abre el chat de tu nuevo bot y pulsa **«Iniciar»** (`/start`). Pega ambos datos en ContaMiki y pulsa *Probar Telegram*.
- **✉️ Envío de Email:** Envío automático del resumen matutino a tu correo electrónico personal.
- **🔗 Enlace a la app:** ambos avisos terminan con un enlace «Abrir ContaMiki» (la dirección que pongas en `APP_URL`) para seguir desde allí; si `APP_URL` no está definida (localhost), no se añade.

---

### 9. 🏠 Multi-Contabilidad y Colaboración Multi-Usuario Segura
- **Separación total de entornos:**  
  Crea varias contabilidades independientes (ej. *CASA*, *NEGOCIO*, *SEGUNDA RESIDENCIA*, *AHORROS*). Cambia entre ellas al instante sin mezclar presupuestos ni movimientos.
- **Colaboración Familiar:**  
  Invita a tu pareja, familiares o socios. Puedes asignar permisos de edición completa o acceso de solo lectura sobre contabilidades específicas.
- **Máxima Seguridad:**  
  Autenticación con tokens JWT, contraseñas hasheadas con bcrypt y soporte nativo de **Doble Factor de Autenticación (2FA / TOTP)** compatible con Google Authenticator, Authy o 1Password.
- **Claves de acceso (passkeys):**  
  **Entra con Face ID, huella o el PIN de tu dispositivo, sin usuario, contraseña ni código del autenticador** (WebAuthn): la verificación del dispositivo cuenta como todos los factores. Se activa una vez: en la pantalla del código del autenticador hay un interruptor *«Entrar con Face ID / huella la próxima vez»* (activado por defecto; si el navegador exige un toque para crear la clave, aparece una pantalla con el botón *Activar Face ID / huella*), y también se activa o desactiva en cualquier momento con otro interruptor en el menú de usuario → *Seguridad 2FA* → *Face ID / huella en este dispositivo*. El dispositivo se registra solo con su nombre (p. ej. «iPhone · Safari»), sin preguntarlo. En el acceso hay un botón **«Entrar con Face ID / huella»** justo encima del email: **en color** si el dispositivo ya lo tiene activado (y además se pide solo al abrir; iOS puede pedir antes confirmar «Usar llave de acceso»), **atenuado y sin función** si no. Siempre se puede entrar con contraseña. En un dispositivo sin Face ID activado no hay botón de clave de acceso. Se pueden tener varios dispositivos (los demás aparecen en «Otros dispositivos», donde se pueden eliminar); la contraseña y el 2FA siguen funcionando. Requiere **https** (o `localhost`); el dominio sale de `APP_URL` y, si hace falta, se fija con `WEBAUTHN_RP_ID` y `WEBAUTHN_ORIGIN`. Si cambias de dominio, las claves ya creadas dejan de valer (la contraseña y el 2FA siguen funcionando).
- **Copias de Seguridad Automáticas Diarias:**  
  Sistema de backups rotativos automáticos locales por cada contabilidad para que nunca pierdas un solo dato.

</details>

---

## 🔑 Configuración de Open Banking (Enable Banking)

<details open>
<summary><b>Mostrar / ocultar</b></summary>

Todo el proceso de credenciales se gestiona **directamente desde la interfaz web de ContaMiki** (en **Ajustes ➔ Bancos & Tickets ➔ Ajustar Credenciales**):

1. **Alta gratuita:** Regístrate como desarrollador en [enablebanking.com](https://enablebanking.com) (el servicio es gratuito para uso personal y sustituye la antigua API de GoCardless).
2. **Crear aplicación:**
   - En el panel de Enable Banking ve a **API applications** ➔ **Add a new application**.
   - Entorno: **Production**.
   - Generar clave en el navegador: se descargará automáticamente tu archivo **`enablebanking.pem`**.
   - Allowed redirect URLs (puedes copiarlas desde el botón de la app):
     ```text
     https://tu-dominio.com/api/bank/callback
     https://tu-dominio.com/
     ```
3. **Activar en producción:**
   - En el panel de Enable Banking, selecciona tu banco en el cuadro desplegable y pulsa **Link** para autorizar tu primera cuenta personal (la app pasará de `Inactive` a `Active`).
4. **Guardar en ContaMiki:**
   - Entra en ContaMiki en **Ajustes ➔ Bancos & Tickets ➔ Ajustar Credenciales**.
   - Pega tu **Application ID**, carga o pega tu clave **`enablebanking.pem`** y pulsa **Guardar y Verificar**.
   - Pulsa el botón negro **«Vincular Banco»**, autoriza tu entidad y asigna cada cuenta a tu contabilidad correspondiente.

</details>

---

## 📁 Estructura del Almacenamiento Persistente

<details open>
<summary><b>Mostrar / ocultar</b></summary>

Todos tus datos se almacenan de forma ordenada dentro del volumen `/app/data`:

```text
data/
├── users.json                 # Registro de usuarios y credenciales seguras
├── bank_config.json           # Configuración activa de Open Banking
├── bank_connections.json      # Conexiones bancarias autorizadas y mapeos
├── enablebanking.pem          # Clave RSA privada para Open Banking
├── tickets_inbox/             # Buzón temporal de facturas y tickets pendientes
│   └── factura_mercadona.pdf
└── users/
    └── usuario_email_com/
        ├── metadata.json      # Contabilidades y permisos del usuario
        ├── backups/           # Copias de seguridad automáticas diarias
        └── default_book_1/
            ├── config.json    # Cuentas, familias, categorías, favoritos y periódicos
            ├── transactions_2024.json
            ├── transactions_2025.json
            └── transactions_2026.json
```

Al guardar, **solo se reescriben los ficheros que han cambiado** (por ejemplo, solo el año con movimientos nuevos o modificados); la app guarda 1 segundo después de tu último cambio y, además, al instante si la pasas a segundo plano o la cierras.

</details>

---

## 🐳 Despliegue con Docker en 2 minutos

<details open>
<summary><b>Mostrar / ocultar</b></summary>

La forma recomendada de desplegar ContaMiki en un NAS (Synology, QNAP, Unraid), servidor doméstico o VPS es mediante **Docker Compose**.

### 1. `docker-compose.yml`

```yaml
version: '3.8'

services:
  contamiki:
    container_name: contamiki
    image: ghcr.io/mikiaiapp/contamiki:latest  # o build: . si compilas el código fuente
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - PORT=3000
      - NODE_ENV=production
      - JWT_SECRET=${JWT_SECRET:?define JWT_SECRET}   # obligatoria: ver «Variables de entorno»
      - APP_URL=https://conta.tudominio.com  # URL pública o IP con protocolo
      # Necesarias para enviar correos (alta de usuarios, recuperar contraseña…):
      # - CENTRAL_EMAIL_URL=${CENTRAL_EMAIL_URL:-}
      # - CENTRAL_EMAIL_KEY=${CENTRAL_EMAIL_KEY:-}
    volumes:
      - /ruta/a/tu/almacenamiento/data:/app/data
```

### 2. Variables de entorno

ContaMiki lee su configuración de variables de entorno. **Ninguna clave va escrita en el código ni en el repositorio**: defínelas en tu stack (por ejemplo en Portainer, *Environment variables*) o en un fichero `.env` **local que no subas nunca a Git**.

| Variable | ¿Obligatoria? | Descripción |
|---|---|---|
| `JWT_SECRET` | **Sí** | Clave con la que se firman las sesiones. Debe ser larga y aleatoria (64 caracteres o más); por ejemplo, `openssl rand -hex 48`. **Sin ella la aplicación no arranca.** Si la cambias, todos los usuarios tendrán que volver a iniciar sesión. |
| `APP_URL` | Recomendada | URL pública (o IP) con protocolo, por ejemplo `https://conta.tudominio.com`. Se usa en los enlaces de los correos. |
| `PORT` | No | Puerto interno (por defecto `3000`). |
| `NODE_ENV` | No | `production` en producción. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Para el correo (opción A) | Datos de tu servidor de correo saliente. Ver «Envío de correo» más abajo. |
| `AGENT_DELETE_KEY` | No | Activa el borrado de apuntes por identificador para un agente o script de confianza (`POST /api/agent/transactions/delete`, cabecera `x-agent-key`). Mínimo 32 caracteres; sin ella el endpoint no existe. Ver «Borrado por un agente» más abajo. |
| `CENTRAL_EMAIL_URL`, `CENTRAL_EMAIL_KEY` | Para el correo (opción B) | Servicio de correo central que ya tengas montado. Ver «Envío de correo» más abajo. |
| `ENABLE_BANKING_APP_ID` / `ENABLE_BANKING_KEY_PATH` | No | Credenciales de Open Banking. Lo habitual es configurarlas desde la propia aplicación (ver más arriba «Configuración de Open Banking»). |

#### 🤖 Borrado por un agente (opcional)

Si defines `AGENT_DELETE_KEY`, un script o agente de confianza puede **borrar apuntes por su identificador** con `POST /api/agent/transactions/delete` y la cabecera `x-agent-key`. Cuerpo: `{ "username", "bookId", "ids": [...], "execute": false }`. Pensado para uso interno (red local), no para exponerlo a internet.

- **Solo borra**: no crea ni modifica apuntes. Máximo 20 identificadores por llamada, todos distintos.
- **Simula por defecto** (`dryRun`): devuelve lo que borraría. Solo borra con `"execute": true`.
- **Todo o nada**: si algún identificador no existe, no se borra ninguno. Los apuntes con ticket adjunto exigen `"conTicket": true`.
- **Copia previa** del libro completo en `backups/<libro>/borrado_<fecha>.json` y registro en `agent_borrados.log`.
- Los clientes con la app abierta deben **recargarla** después: si guardan un estado antiguo, devolverían los apuntes borrados.

#### ✉️ Envío de correo (alta de usuarios, recuperar contraseña, avisos…)

ContaMiki envía correos al **darse de alta un usuario** (verificación de la cuenta), al **recuperar la contraseña** y en los avisos y el resumen diario. Sin configurar el correo, **no se envía nada** (los mensajes se escriben en el registro del contenedor) y los usuarios nuevos no podrán verificar su cuenta. Hay **dos formas** de configurarlo; elige una:

**Opción A · No tengo un gestor de correo propio → usa un servidor SMTP.** Es la más sencilla: pon los datos de tu proveedor (Gmail, el correo de tu dominio, Brevo, etc.).

| Variable | Descripción |
|---|---|
| `SMTP_HOST` | Servidor SMTP, por ejemplo `smtp.gmail.com`. **Con ella se activa el envío.** |
| `SMTP_PORT` | Puerto (por defecto `587`; el `465` usa TLS directo). |
| `SMTP_SECURE` | `true` fuerza TLS directo; por defecto solo en el puerto `465` (en el `587` se usa STARTTLS). |
| `SMTP_USER` / `SMTP_PASS` | Usuario y contraseña, si el servidor exige autenticación. En Gmail hay que usar una **contraseña de aplicación** (requiere tener activada la verificación en dos pasos), no la contraseña normal de la cuenta. |
| `SMTP_FROM` | Dirección del remitente (por defecto, `SMTP_USER`). |

```yaml
    environment:
      - SMTP_HOST=smtp.gmail.com
      - SMTP_PORT=587
      - SMTP_USER=tu_cuenta@gmail.com
      - SMTP_PASS=${SMTP_PASS}          # contraseña de aplicación, desde las variables del stack
      - SMTP_FROM=tu_cuenta@gmail.com
```

**Opción B · Ya tengo un gestor de correo → ContaMiki le delega el envío.** Si ya dispones de un servicio propio que centraliza el correo de tus aplicaciones, indica su dirección y su clave. Debe aceptar `POST <URL>/send` con un JSON `{ "to", "subject", "text", "html", "key", "fromName" }` y responder `{ "success": true }`.

| Variable | Descripción |
|---|---|
| `CENTRAL_EMAIL_URL` | Dirección del servicio de correo (por ejemplo, `http://mi-servicio:3001`). |
| `CENTRAL_EMAIL_KEY` | Clave que se envía en el campo `key` para autorizar el envío. Trátala como una contraseña: larga, aleatoria y distinta en cada instalación. |

Si defines **las dos**, tiene prioridad la opción B. Para probar la configuración, usa el botón de correo de prueba de la propia aplicación.

> [!IMPORTANT]
> **Seguridad.** Si despliegas con Docker Compose, el `docker-compose.yml` toma `JWT_SECRET` de las variables del stack y **el despliegue falla si falta**, en lugar de arrancar con una clave por defecto. Nunca subas un `.env` con valores reales al repositorio (ya está en el `.gitignore`); usa `.env.example` como plantilla. Si alguna vez publicaste una clave por error, **cámbiala**: borrarla del repositorio no basta, porque queda en el historial.

### 3. Levantar el servicio

```bash
docker compose up -d
```

Accede desde tu navegador a `http://tu-ip:3000` (o a través de tu proxy inverso con HTTPS como Nginx Proxy Manager, Cloudflare Tunnels o Traefik).

</details>

---

## 💻 Desarrollo Local

<details open>
<summary><b>Mostrar / ocultar</b></summary>

Para ejecutar o contribuir al código fuente.

### Requisitos previos

Necesitas **Git** (para clonar el repositorio) y **Node.js 20 o superior** (incluye `npm`; es la versión de la imagen Docker). Comprueba si ya los tienes:

```bash
git --version
node --version     # debe indicar v20 o superior
```

Si falta alguno, instálalo según tu sistema (después **cierra y vuelve a abrir la terminal**):

| Sistema | Comandos |
|---|---|
| **Windows** (PowerShell) | `winget install --id Git.Git -e`<br>`winget install --id OpenJS.NodeJS.LTS -e` |
| **macOS** ([Homebrew](https://brew.sh)) | `brew install git node@20`<br>`brew link --overwrite node@20` |
| **Debian / Ubuntu** | `sudo apt update && sudo apt install -y git curl`<br>`curl -fsSL https://deb.nodesource.com/setup_20.x \| sudo -E bash -`<br>`sudo apt install -y nodejs` |
| **Fedora** | `sudo dnf install -y git nodejs` |

> También puedes descargarlos desde [git-scm.com](https://git-scm.com/downloads) y [nodejs.org](https://nodejs.org) (elige la versión LTS).


> **¿Qué se levanta?** Un servidor (Node/Express) **en el propio equipo donde lo ejecutas**, igual que el contenedor Docker pero sin contenedor: sirve la web y la API en **http://localhost:3000** y guarda los datos en la carpeta `data/` del proyecto (ya está en el `.gitignore`). Al parar el proceso, la aplicación deja de estar disponible.

```bash
# 1. Clonar el repositorio
git clone https://github.com/mikiaiapp/contamiki.git
cd contamiki

# 2. Instalar dependencias
npm install

# 3. Crear tu configuración local (ver más abajo) y definir JWT_SECRET
cp .env.example .env

# 4. Iniciar entorno de desarrollo
npm run dev
```

### Variables de entorno en desarrollo

ContaMiki lee su configuración de **variables de entorno**, igual que en Docker; la diferencia es dónde se escriben. En Docker van en el stack o en el `docker-compose.yml`; en local van en un fichero de texto llamado **`.env`**, que debes crear **en la carpeta del proyecto** (junto a `package.json`). **Ninguna clave va escrita en el código ni en el repositorio.**

#### Paso a paso

1. **Crea tu `.env`** a partir de la plantilla: `cp .env.example .env` (en Windows PowerShell: `Copy-Item .env.example .env`).
2. **Genera una clave para `JWT_SECRET`** (una cadena larga y aleatoria, 64 caracteres o más):
   - con `openssl`: `openssl rand -hex 48`
   - o con Node (sirve en cualquier sistema, también en Windows): `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
3. **Edita `.env`** con cualquier editor de texto. Cada línea tiene el formato `NOMBRE=valor`, **sin espacios** alrededor del `=` y **sin comillas**. Las líneas que empiezan por `#` son comentarios: **quita la `#`** de las que quieras activar. Un `.env` mínimo es:

```ini
JWT_SECRET=pega_aquí_la_cadena_generada_en_el_paso_2
APP_URL=http://localhost:3000
```

4. **Arranca** con `npm run dev`. Al iniciar, la consola debe mostrar `✅ [ENV] Archivo .env cargado correctamente` y `🔐 [CONFIG] JWT_SECRET: definida`. Si cambias el `.env` más tarde, **para el servidor (Ctrl+C) y vuelve a lanzar `npm run dev`**: solo se lee al arrancar.

> Si ves `❌ [CONFIG] Falta JWT_SECRET` y el servidor se detiene, el `.env` no está en la carpeta correcta, la línea sigue comentada con `#`, o el valor está vacío.

#### Qué variables hay

| Variable | ¿Obligatoria? | Descripción |
|---|---|---|
| `JWT_SECRET` | **Sí** | Clave con la que se firman las sesiones. Debe ser larga y aleatoria (64 caracteres o más). **Sin ella la aplicación no arranca.** Si la cambias, todos los usuarios tendrán que volver a iniciar sesión. Usa una **distinta** de la de producción. |
| `APP_URL` | Recomendada | URL con la que accedes a la aplicación, con protocolo: en local, `http://localhost:3000`. Se usa en los enlaces de los correos (verificar cuenta, recuperar contraseña). Si no la defines, se usa `http://localhost:3000`. |
| `DATA_DIR` | No | Carpeta donde se guardan los datos (usuarios, apuntes, tickets…). Por defecto, `data/` dentro del proyecto (ya está en el `.gitignore`). Ejemplo: `DATA_DIR=/home/tu_usuario/contamiki-datos`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Para el correo (opción A) | Datos de tu servidor de correo saliente. Ver «Envío de correo» más abajo. |
| `AGENT_DELETE_KEY` | No | Activa el borrado de apuntes por identificador para un agente o script de confianza (`POST /api/agent/transactions/delete`, cabecera `x-agent-key`). Mínimo 32 caracteres; sin ella el endpoint no existe. Ver «Borrado por un agente» más abajo. |
| `CENTRAL_EMAIL_URL`, `CENTRAL_EMAIL_KEY` | Para el correo (opción B) | Servicio de correo central que ya tengas montado. Ver «Envío de correo» más abajo. |
| `ENABLE_BANKING_APP_ID` / `ENABLE_BANKING_KEY_PATH` | No | Credenciales de Open Banking. Lo habitual es configurarlas desde la propia aplicación (ver más arriba «Configuración de Open Banking»). |

#### ✉️ Envío de correo en desarrollo (alta de usuarios, recuperar contraseña, avisos…)

El correo es **opcional en desarrollo**. Si no lo configuras, **no se envía nada**: los mensajes (verificación de cuenta, recuperar contraseña…) se escriben en la **consola** donde ejecutas `npm run dev`, y los usuarios nuevos no podrán verificar su cuenta por correo. Para que se envíen de verdad, elige **una** de las dos formas:

**Opción A · No tengo un gestor de correo propio → usa un servidor SMTP** (Gmail, el correo de tu dominio, Brevo, etc.). Añade esto a tu `.env`:

```ini
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=tu_cuenta@gmail.com
SMTP_PASS=contraseña_de_aplicación
SMTP_FROM=tu_cuenta@gmail.com
```

| Variable | Descripción |
|---|---|
| `SMTP_HOST` | Servidor SMTP, por ejemplo `smtp.gmail.com`. **Con ella se activa el envío.** |
| `SMTP_PORT` | Puerto (por defecto `587`; el `465` usa TLS directo). |
| `SMTP_SECURE` | `true` fuerza TLS directo; por defecto solo en el puerto `465` (en el `587` se usa STARTTLS). |
| `SMTP_USER` / `SMTP_PASS` | Usuario y contraseña, si el servidor exige autenticación. En Gmail hay que usar una **contraseña de aplicación** (requiere tener activada la verificación en dos pasos), no la contraseña normal de la cuenta. |
| `SMTP_FROM` | Dirección del remitente (por defecto, `SMTP_USER`). |

**Opción B · Ya tengo un gestor de correo → ContaMiki le delega el envío.** Debe aceptar `POST <URL>/send` con un JSON `{ "to", "subject", "text", "html", "key", "fromName" }` y responder `{ "success": true }`. Añade a tu `.env`:

```ini
CENTRAL_EMAIL_URL=http://localhost:3001
CENTRAL_EMAIL_KEY=clave_larga_y_aleatoria
```

| Variable | Descripción |
|---|---|
| `CENTRAL_EMAIL_URL` | Dirección del servicio de correo (por ejemplo, `http://localhost:3001`). |
| `CENTRAL_EMAIL_KEY` | Clave que se envía en el campo `key` para autorizar el envío. Trátala como una contraseña: larga, aleatoria y distinta en cada instalación. |

> **Seguridad.** El fichero `.env` contiene secretos: **nunca lo subas a Git** (está en el `.gitignore`; usa `.env.example` como plantilla, sin valores reales). Si alguna vez publicaste una clave por error, **cámbiala**: borrarla del repositorio no basta, porque queda en el historial. Para compilar el paquete de producción del navegador: `npm run build`.

</details>

---

## 👤 Sobre el autor

Soy **Miguel Ángel Fernández**, Director Financiero (CFO) con más de 20 años en la alta dirección de empresas industriales. Combino la visión estratégica de las finanzas —tesorería, financiación, presupuestos y reporting— con el desarrollo de software y la inteligencia artificial aplicada a la gestión. Estas aplicaciones nacen para resolver necesidades reales de mi día a día y las comparto como código abierto.

🌐 **Web:** [mafede.i234.me](https://mafede.i234.me/) · 💼 **LinkedIn:** [linkedin.com/in/miguelangelfernandezdelgado](https://www.linkedin.com/in/miguelangelfernandezdelgado/)

---

## 📄 Licencia

<details open>
<summary><b>Mostrar / ocultar</b></summary>

Este proyecto está publicado bajo la licencia de código abierto [MIT](LICENSE). Siéntete libre de utilizarlo, modificarlo y compartirlo.

</details>
