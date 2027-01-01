# ContaMiki — Funcionamiento completo (referencia)

> Revisado contra el código el 1/1/2027 (v1.5.0). Uso: [`../Manual_Usuario_ContaMiki.md`](../Manual_Usuario_ContaMiki.md). Mantenimiento: [`DESARROLLO.md`](DESARROLLO.md). Instalación, Open Banking, correo y variables con todo detalle: [`../README.md`](../README.md).

## 1. Qué es
Una **contabilidad personal y familiar auto-alojada**: cuentas, familias y categorías, apuntes manuales o importados, **sincronización bancaria automática** (Open Banking PSD2), **buzón de tickets** que se empareja con los cargos, gráficos, avisos matutinos por Telegram y correo, varias contabilidades y colaboración entre usuarios. Los datos viven en ficheros JSON de tu servidor; no hay nube de terceros salvo los servicios opcionales (Enable Banking, Gemini, Telegram).

## 2. Arquitectura
| Pieza | Detalle |
|---|---|
| Servidor | **Node.js 20 + Express** (`server.js`); se arranca con `node server.js` |
| Interfaz | **React + TypeScript + Tailwind**, empaquetada con **esbuild** en `bundle.js` durante el `docker build`; PWA instalable (iPhone, iPad, PC) |
| Vistas | `Dashboard.tsx` (Resumen), `TransactionView.tsx` (Diario y apuntes), `ChartsView.tsx` (Gráficos), `components/SettingsView.tsx` y `BankSyncSettingsTab.tsx` (Ajustes y bancos), `LoginView.tsx`, `components/PdfViewer.tsx`, `components/AIInsights.tsx` |
| Servicios del cliente | `services/authService.ts`, `dataService.ts`, `geminiService.ts`, `iconService.ts` |
| Módulos del servidor | `bankService.js` (Enable Banking), `syncEngine.js` + `syncMatching.js` (sincronización y emparejado), `ticketNaming.js` (nombres estándar de tickets), `notificationService.js` + `morningTelegram.js` (avisos), `approvals.js` (botón «Aprobar»), `agentCreate.js` + `agentDelete.js` (agentes externos), `mailer.js` (correo) |
| Contenedor | `contamiki`, puerto **3000**, imagen `node:20-slim` |
| Datos | Volumen `/app/data` (ver §3) |
| Dependencias destacadas | `express`, `jsonwebtoken`, `bcryptjs`, `speakeasy` + `qrcode` (2FA), `@simplewebauthn/server`, `@google/genai`, `nodemailer`, `pdf-parse` (lectura de PDF), `xlsx` (importador), `jspdf`, `recharts`, `react-markdown`, `dompurify` |

## 3. Datos
```
data/
├── users.json                  usuarios y credenciales (contraseñas con bcrypt)
├── bank_config.json            configuración de Open Banking
├── bank_connections.json       conexiones bancarias autorizadas y mapeos de cuentas
├── enablebanking.pem           clave privada de Open Banking
├── approval_batches.json       lotes del botón «Aprobar» del aviso matutino
├── agent_borrados.log · agent_creados.log   registros de los agentes
├── tickets_inbox/              buzón de facturas y tickets pendientes de conciliar
└── users/<usuario>/
    ├── metadata.json           contabilidades y permisos
    ├── backups/<libro>/        copias diarias automáticas (y previas a borrados de agente)
    └── <libro>/
        ├── config.json         cuentas, familias, categorías, favoritos y periódicos
        └── transactions_<año>.json   movimientos por año
```
Al guardar **solo se reescriben los ficheros que cambian**; la app guarda 1 s después del último cambio y al pasar a segundo plano. Hay copia de seguridad automática diaria por contabilidad, restaurable desde Ajustes → Gestión.

## 4. Funcionalidades
- **Estructura:** cuentas (divisa, icono, saldo), **familias** y **categorías**; reembolsos (un cobro en una familia de gasto se mantiene como ingreso que resta del gasto neto).
- **Apuntes:** entrada rápida, **favoritos** de un toque, **recurrentes** (mensual, quincenal, trimestral, anual), transferencias entre cuentas, estado *pendiente de revisar* / *validado* (✓ y «Puntear»). En el mismo día, el apunte más reciente sale arriba.
- **Tickets:** PDF, JPG o PNG adjuntos a un movimiento, con **visor nativo** (ajuste al ancho, zoom, pantalla completa). El **buzón `tickets_inbox`** recibe ficheros por carpeta de red, por el atajo del iPhone o por la API; en el barrido diario o con «Conciliar tickets del buzón ahora» se analiza el PDF (fecha e importe reales) y se **empareja con el cargo** (mismo importe y fecha cercana ±3 días; hasta 10 días si el nombre indica el comercio; reconoce cuotas fijas mensuales). Lo subido a mano se renombra al formato `AAAA-MM-DD Comercio 12.34 EUR.pdf`.
- **Importador** de extractos Excel y CSV con vista previa; **auto-categorización** que aprende del histórico.
- **Sincronización bancaria** (Enable Banking, más de 100 entidades): barrido diario a las **06:00** (parametrizable) y sincronización manual selectiva; **anti-duplicados**, reconocimiento de movimientos que cambian de fecha y de **traspasos entre cuentas propias** (un solo apunte), y cuadre de saldos con el banco.
- **Gráficos** con drill-down Resumen → familia → categoría y, al final, la tabla de movimientos ordenados de mayor a menor importe; **resumen para el móvil** con patrimonio y ahorro, pestañas Gastos/Ingresos.
- **IA** (Gemini, opcional): análisis y sugerencias en el panel.
- **Avisos matutinos** por **Telegram** (tabla de movimientos nuevos, resumen y cuadre de cuentas; botón **«Revisar y aprobar N movimientos»**) y por **correo**, con enlace «Abrir ContaMiki».
- **Multi-contabilidad y colaboración:** varias contabilidades independientes; invitar a otros usuarios con permiso de edición o solo lectura.
- **Exportación** a PDF de transacciones.

## 5. Rutas
Todas llevan `/api/…` salvo indicación; las marcadas «público» no exigen sesión, el resto exige `Authorization: Bearer <token>`.

| Grupo | Rutas | Qué hacen |
|---|---|---|
| Acceso (público) | `POST /api/register`, `/verify`, `/resend-verification`, `/login`, `/login/2fa`, `/forgot-password`, `/reset-password`, `/accept-invite`; `/api/passkeys/login/{options,verify}` | Alta, verificación, entrada, 2FA, recuperación, invitaciones y Face ID/huella |
| Cuenta | `POST /api/change-password`, `/delete-account`, `/api/2fa/{setup,verify-setup,disable}`, `GET /api/2fa/status`; `/api/passkeys` (listar, alta, baja) | Gestión de la cuenta, doble factor y claves de acceso |
| Datos | `GET/POST /api/data` | Estado completo del usuario (todas sus contabilidades) |
| Contabilidades | `DELETE /api/book/:id`; `GET /api/book/:id/{collaborators,backups,logo}`; `POST /api/book/:id/backups/:fichero/restore`; `DELETE …/collaborators/:usuario`, `…/invitations/:correo`; `POST /api/invite`; `GET …/attachments/:fichero` | Colaboradores, copias de seguridad, logotipo y adjuntos |
| Bancos | `GET /api/bank/{status,aspsps,callback}`, `POST /api/bank/{credentials,auth-url,map-account,sync}`, `DELETE /api/bank/connection/:id` | Open Banking |
| Tickets | `GET /api/tickets/inbox`, `POST /api/tickets/inbox/upload` | Buzón de tickets |
| Avisos | `GET/POST /api/notifications/settings`, `POST /api/notifications/test-telegram`, `POST /api/test-email` | Telegram y correo |
| Sistema | `GET /api/health` (público), `GET /api/config`, `GET /api/system/logo` | Salud y configuración del cliente |
| Aprobación (público, enlace de un solo uso) | `GET/POST /aprobar/:id` | Confirmar los movimientos del aviso matutino |
| Agentes (opcionales, cabecera `x-agent-key`) | `POST /api/agent/transactions/create`, `POST /api/agent/transactions/delete` | Alta por frase y borrado por identificador desde un agente de confianza (ver §7) |

## 6. Usuarios y seguridad
- **JWT** firmado con `JWT_SECRET` (**obligatoria**; sin ella no arranca), contraseñas con **bcrypt**, verificación del correo por enlace, recuperación de contraseña, **2FA TOTP** y **claves de acceso** (Face ID / huella / PIN, WebAuthn) que cuentan como todos los factores.
- Permisos por contabilidad: edición o solo lectura. Copias diarias y copia previa a cualquier borrado por agente.
- Correo por SMTP (`SMTP_*`) o por servicio central (`CENTRAL_EMAIL_URL` + `CENTRAL_EMAIL_KEY`, ver `cartero`); sin ninguno, los mensajes salen en el registro.
- Las claves de los agentes (`AGENT_CREATE_KEY`, `AGENT_DELETE_KEY`) exigen al menos **32 caracteres**; sin ellas los endpoints **no existen** (404).
- Las credenciales de Open Banking (Application ID y `.pem`) se guardan en el volumen de datos, no en el repositorio.

## 7. Agentes externos
- **Alta por frase** (`/api/agent/transactions/create`): solo **crea**, **simula por defecto** y enseña el apunte ya resuelto (cuenta, familia, categoría); con `execute: true` lo guarda como «pendiente de revisar» (o ya repasado si se indica `validado`), marcado como creado por agente y anotado para poder deshacerlo.
- **Borrado por identificador** (`/api/agent/transactions/delete`): solo **borra**, simula por defecto, máximo 20 ids, todo o nada, los apuntes con ticket exigen `conTicket: true`, con **copia previa** del libro y registro.
- Los clientes con la app abierta deben **recargarla** después de un borrado por agente.
- **Lectura:** los agentes consultan las cifras con una herramienta de solo lectura que lee los ficheros de datos (`contamiki_query.py` en el NAS, fuera de este repositorio).

## 8. Variables de entorno
Obligatoria: `JWT_SECRET`. Recomendadas: `APP_URL`, `NODE_ENV=production`. Correo: `SMTP_*` o `CENTRAL_EMAIL_*`. Opcionales: `PORT`, `DATA_DIR`, `AGENT_CREATE_KEY`, `AGENT_DELETE_KEY`, `API_KEY` (clave de Gemini para los análisis), `ENABLE_BANKING_APP_ID` y `ENABLE_BANKING_KEY_PATH` (lo habitual es configurarlo desde Ajustes). Detalle en el [`README`](../README.md).

## 9. Limitaciones conocidas
- Datos en ficheros JSON (sin base de datos): pensado para uso personal y familiar, no para muchos usuarios simultáneos.
- El guardado es del **estado completo** desde el cliente: por eso, tras un borrado por agente hay que recargar la app.
- Open Banking depende de Enable Banking y de que cada banco devuelva datos coherentes (fechas y referencias que cambian al contabilizar).
- La clave de IA (`API_KEY`) es del servidor y se entrega al navegador de los usuarios con sesión para los análisis.
- No hay pruebas automáticas; la comprobación de tipos es con `tsc --noEmit`.
- La raíz del repositorio conserva ficheros heredados (un ejecutable de Tailwind, iconos duplicados, el atajo `Subir_a_ContaMiki.shortcut`) y el código no está en subcarpetas.

## 10. Mantenimiento de la documentación
Todo cambio se refleja en este documento, en el manual, en `CHANGELOG.md` y, si cambia la instalación o las variables, en el `README`.
