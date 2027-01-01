# ContaMiki — Guía de desarrollo y mantenimiento

> Qué hace: [`FUNCIONAMIENTO.md`](FUNCIONAMIENTO.md). Uso: [`../Manual_Usuario_ContaMiki.md`](../Manual_Usuario_ContaMiki.md). Desarrollo local paso a paso (requisitos, `.env`, correo): [`../README.md`](../README.md).

## Ejecutar en local
    npm install
    # crea un .env local (NO se sube) con, al menos, JWT_SECRET y APP_URL; ver README
    npm run dev          # servidor con tsx; http://localhost:3000
    npm run build        # empaqueta la interfaz (esbuild → bundle.js)
    npm start            # arranca el servidor de producción

Con Docker: `docker compose up --build` (el `Dockerfile` ejecuta `npm run build`).

## Comprobar un cambio
1. **Tipos:** `npm run lint` (`tsc --noEmit`). No hay pruebas automáticas.
2. **Construir:** `npm run build` debe terminar sin errores.
3. **Arranque:** sin `JWT_SECRET` **no debe arrancar**; con él, `GET /api/health` → `{"status":"ok"}`.
4. **A mano** (con datos de prueba, nunca los reales): alta de usuario → verificación → login → crear un apunte → recargar y comprobar que persiste.
5. **Agentes:** `POST /api/agent/transactions/create` sin clave debe dar 404; con clave, **simula** por defecto y solo guarda con `execute: true`.
6. **Sincronización:** las reglas de emparejado son funciones puras en `syncMatching.js`; si las cambias, prueba con un extracto de ejemplo con traspasos y fechas que cambian.

## Reglas del código
- **Los datos financieros no se pierden:** toda operación destructiva hace **copia previa** (`backups/`); los borrados por agente exigen simulación previa, máximo 20 ids y todo o nada.
- **Los agentes solo crean o solo borran** (no modifican) y requieren clave de al menos 32 caracteres; sin clave el endpoint no existe.
- **Un reembolso es un ingreso dentro de una familia de gasto**: no cambies su signo ni lo cuentes como gasto bruto.
- **Un traspaso es un solo apunte** (origen → destino), no un gasto más un ingreso.
- **No se guardan claves** de bancos, Telegram ni IA en el repositorio; van en el volumen de datos o en variables de entorno.
- Guardar reescribe solo lo que cambia; no serializar todo el estado en cada cambio.
- Los nombres de los tickets siguen el formato `AAAA-MM-DD Comercio 12.34 EUR.pdf` (`ticketNaming.js`).
- No exponer rutas de diagnóstico sin autenticación.

## Despliegue
Stack de Portainer o Docker Compose con el volumen `/app/data` persistente. Los clientes con la app abierta deben **recargarla** tras un despliegue o un borrado por agente. Tras desplegar, abrir `/api/health` y entrar.

## Documentación: qué tocar con cada cambio
| Si cambia… | Actualizar |
|---|---|
| Cómo funciona, rutas o datos | `docs/FUNCIONAMIENTO.md` |
| Lo que ve o hace el usuario | `Manual_Usuario_ContaMiki.md` y `Manual_Usuario.html` |
| Instalación o variables | `README.md` y `.env.example` |
| Cualquier versión | `CHANGELOG.md` |
| Archivos o carpetas | `STRUCTURE.md` |
