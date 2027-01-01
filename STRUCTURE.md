# 📁 Estructura del proyecto

> Al día con la v1.5 (1/1/2027). Cómo funciona: [`docs/FUNCIONAMIENTO.md`](docs/FUNCIONAMIENTO.md). El código está en la raíz del repositorio.

```
contamiki/
├── server.js                      # servidor Express: API, usuarios, datos, copias, tareas programadas
├── bankService.js                 # Open Banking (Enable Banking)
├── syncEngine.js · syncMatching.js   # sincronización bancaria y reglas de emparejado (funciones puras)
├── ticketNaming.js                # nombres estándar de los tickets
├── notificationService.js · morningTelegram.js   # avisos matutinos (Telegram y correo)
├── approvals.js                   # botón «Aprobar» del aviso (enlaces de un solo uso)
├── agentCreate.js · agentDelete.js   # alta por frase y borrado por id para agentes externos
├── mailer.js                      # correo (SMTP o servicio central)
├── index.html · index.tsx · App.tsx · Layout.tsx · LoginView.tsx
├── Dashboard.tsx · TransactionView.tsx · ChartsView.tsx   # Resumen, Diario y Gráficos
├── components/                    # SettingsView, BankSyncSettingsTab, AIInsights, PdfViewer
├── services/                      # authService, dataService, geminiService, iconService
├── types.ts · tsconfig.json · vite.config.ts · tailwind.*   # tipos y configuración
├── bundle.js                      # interfaz empaquetada (se genera con npm run build)
├── Dockerfile · docker-compose.yml · package.json
├── manifest.json · iconos (favicon, apple-touch-icon, icon-*.png)
├── Subir_a_ContaMiki.shortcut     # atajo del iPhone para subir tickets
├── README.md
├── Manual_Usuario_ContaMiki.md · Manual_Usuario.html
├── CHANGELOG.md · AGENTS.md
└── docs/
    ├── FUNCIONAMIENTO.md          # referencia completa
    ├── DESARROLLO.md              # cómo probar y mantener
    └── contamiki_pc.gif · contamiki_m.gif   # demostración del README
```
Los datos (`/app/data`) son un volumen y no están en el repositorio.
