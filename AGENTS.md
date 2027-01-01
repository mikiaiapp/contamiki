# ContaMiki — guía para asistentes de IA y mantenedores

**Lee primero** [`docs/FUNCIONAMIENTO.md`](docs/FUNCIONAMIENTO.md) y [`docs/DESARROLLO.md`](docs/DESARROLLO.md). Instalación y variables: [`README.md`](README.md).

## Reglas de trabajo
- Puedes ejecutar comandos y scripts sin pedir confirmación, salvo acciones destructivas (borrar datos o ficheros, `push --force`) o que afecten a secretos y seguridad.
- **Son datos financieros:** nunca pruebes con datos reales; toda operación destructiva hace **copia previa**. Los endpoints de agente solo crean o solo borran, simulan por defecto y exigen clave de al menos 32 caracteres.
- Un **reembolso** es un ingreso dentro de una familia de gasto; un **traspaso** es un único apunte. No cambies estas reglas sin decisión del propietario.
- **La app no arranca sin `JWT_SECRET`**; no añadas valor por defecto. No expongas rutas de diagnóstico sin autenticación.
- Nunca subas `.env`, claves de bancos, tokens de Telegram ni datos de usuarios (`data/`).
- Tras un cambio: `npm run lint` y `npm run build`, y las comprobaciones de `docs/DESARROLLO.md`.
- **Documenta en el mismo cambio:** `docs/FUNCIONAMIENTO.md`, manual, `CHANGELOG.md`, `STRUCTURE.md` y README según corresponda.
- Idioma de la interfaz y de la documentación: **castellano**.
