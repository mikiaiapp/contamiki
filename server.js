
import { nombreEstandar } from './ticketNaming.js';
import express from 'express';
import { promises as fs } from 'fs';
import fsSync from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import dotenv from 'dotenv';
import { BankService } from './bankService.js';
import { NotificationService } from './notificationService.js';
import { SyncEngine } from './syncEngine.js';
import { registerAgentDelete } from './agentDelete.js';
import { registerAgentCreate } from './agentCreate.js';
import { ApprovalStore, registerApprovals } from './approvals.js';
import { loadSmtpConfig, sendViaSmtp } from './mailer.js';
import { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server';

const envConfig = dotenv.config();
if (envConfig.error) {
    console.log("ℹ️ [ENV] No se encontró archivo .env o no se pudo leer (esto es normal si usas variables de entorno de Docker)");
} else {
    console.log("✅ [ENV] Archivo .env cargado correctamente desde el volumen.");
}

import { createServer as createViteServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
    const app = express();
    const PORT = 3000;

    // Helper to read secrets from environment or file
    const getSecret = async (key) => {
        let source = 'NONE';
        let value = undefined;

        // 1. Check process.env
        if (process.env[key] !== undefined && process.env[key] !== null && process.env[key].trim() !== '') {
            value = process.env[key].trim();
            source = 'ENV_VAR';
        } 
        // 2. Check Docker Secrets
        else {
            try {
                const secretPath = `/run/secrets/${key}`;
                await fs.access(secretPath);
                value = (await fs.readFile(secretPath, 'utf-8')).trim();
                source = 'DOCKER_SECRET';
            } catch (e) {
                // Not in secrets
            }
        }

        if (value) {
            console.log(`🔑 [SECRET] ${key} loaded from ${source}`);
        }
        return value;
    };

    const JWT_SECRET = await getSecret('JWT_SECRET');
    if (!JWT_SECRET) {
        console.error('❌ [CONFIG] Falta JWT_SECRET: defínela como variable de entorno. No arranco.');
        process.exit(1);
    }
    const APP_URL = await getSecret('APP_URL') || `http://localhost:${PORT}`;
    
    console.log(`🚀 [CONFIG] APP_URL: ${APP_URL}`);

    // Claves de acceso (passkeys / WebAuthn): el dominio y el origen salen de APP_URL (se pueden fijar con WEBAUTHN_RP_ID y WEBAUTHN_ORIGIN).
    // Los navegadores solo las permiten en https o en localhost.
    const RP_ID = await getSecret('WEBAUTHN_RP_ID') || new URL(APP_URL).hostname;
    const RP_ORIGIN = await getSecret('WEBAUTHN_ORIGIN') || new URL(APP_URL).origin;
    const RP_NAME = 'ContaMiki';
    const retosPasskey = new Map(); // clave -> { challenge, expira }; solo en memoria, un solo uso, 5 minutos
    const guardarReto = (clave, challenge) => {
        const ahora = Date.now();
        for (const [k, v] of retosPasskey) if (v.expira < ahora) retosPasskey.delete(k);
        retosPasskey.set(clave, { challenge, expira: ahora + 5 * 60 * 1000 });
    };
    const tomarReto = (clave) => {
        const r = retosPasskey.get(clave);
        retosPasskey.delete(clave);
        return r && r.expira > Date.now() ? r.challenge : null;
    };
    console.log('🔐 [CONFIG] JWT_SECRET: definida');
    
    const sendEmail = async (to, subject, text, html) => {
        const centralUrl = await getSecret('CENTRAL_EMAIL_URL');
        const centralKey = await getSecret('CENTRAL_EMAIL_KEY');

        if (centralUrl && centralKey) {
            try {
                // Asegurarse de que la URL tiene protocolo
                const url = centralUrl.startsWith('http') ? centralUrl : `https://${centralUrl}`;
                const response = await fetch(`${url}/send`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        to, 
                        subject, 
                        text, 
                        html, 
                        key: centralKey,
                        from: 'mikiaiapp@gmail.com',
                        fromName: 'ContaMiki'
                    })
                });
                const result = await response.json();
                if (result.success) {
                    console.log(`[CENTRAL EMAIL] Enviado a ${to} vía Proxy`);
                    return true;
                } else {
                    console.error("[CENTRAL EMAIL ERROR] Respuesta del servidor:", result);
                    return false;
                }
            } catch (error) {
                console.error("[CENTRAL EMAIL ERROR]", error);
                return false;
            }
        } else {
            // Sin servicio central: envío SMTP directo si hay SMTP_HOST; si no, modo de prueba (se escribe en el registro)
            const smtp = await loadSmtpConfig(getSecret);
            if (smtp) {
                try {
                    await sendViaSmtp(smtp, { to, subject, text, html, fromName: 'ContaMiki' });
                    console.log(`[SMTP] Enviado a ${to}`);
                    return true;
                } catch (error) {
                    console.error("[SMTP ERROR]", error.message);
                    return false;
                }
            }
            console.log("==================================================");
            console.log(`[MOCK EMAIL] To: ${to}`);
            console.log(`Subject: ${subject}`);
            console.log(`Content: ${text}`);
            console.log("==================================================");
            return true;
        }
    };

// DEFINICIÓN DE DIRECTORIO DE DATOS ROBUSTA
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const USERS_DIR = path.join(DATA_DIR, 'users');
const GLOBAL_USERS_FILE = path.join(DATA_DIR, 'users.json');
const SYSTEM_LOGO_FILE = path.join(DATA_DIR, 'system_logo.png');

console.log(`ContaMiki Server: Storage path set to: ${DATA_DIR}`);

const TICKETS_INBOX_DIR = path.join(DATA_DIR, 'tickets_inbox');
try { await fs.mkdir(TICKETS_INBOX_DIR, { recursive: true }); } catch {}

const bankService = new BankService({
    appId: await getSecret('ENABLE_BANKING_APP_ID') || 'a4b70785-ab0e-4c8f-b5da-4688b87f7dcf',
    keyPath: await getSecret('ENABLE_BANKING_KEY_PATH') || path.join(DATA_DIR, 'enablebanking.pem'),
    appUrl: APP_URL,
    dataDir: DATA_DIR
});

const notificationService = new NotificationService({
    dataDir: DATA_DIR,
    appUrl: APP_URL,
    sendEmailFn: sendEmail
});

const approvalStore = new ApprovalStore(DATA_DIR);   // lotes del botón «Aprobar» del aviso matutino de Telegram

const syncEngine = new SyncEngine({
    bankService,
    notificationService,
    ticketsInboxDir: TICKETS_INBOX_DIR,
    approvalStore
});

// DATOS POR DEFECTO (Para inicializar nuevos usuarios con Logo)
const DEFAULT_APP_STATE = {
    accountGroups: [
        { id: 'g1', name: 'Bancos', icon: '🏦' },
        { id: 'g2', name: 'Efectivo', icon: '💶' },
        { id: 'g3', name: 'Tarjetas', icon: '💳' },
        { id: 'g4', name: 'Inversión', icon: '📈' },
    ],
    accounts: [
        { id: 'a1', groupId: 'g1', name: 'Banco Principal', initialBalance: 1000, currency: 'EUR', icon: '🏦', active: true },
        { id: 'a2', groupId: 'g2', name: 'Cartera / Efectivo', initialBalance: 150, currency: 'EUR', icon: '👛', active: true },
    ],
    families: [
        { id: 'f1', name: 'Vivienda', type: 'EXPENSE', icon: '🏠' },
        { id: 'f2', name: 'Alimentación', type: 'EXPENSE', icon: '🍎' },
        { id: 'f3', name: 'Vehículo', type: 'EXPENSE', icon: '🚗' },
        { id: 'f4', name: 'Ingresos Laborales', type: 'INCOME', icon: '💼' },
        { id: 'f5', name: 'Inversiones', type: 'INCOME', icon: '📈' },
    ],
    categories: [
        { id: 'c1', familyId: 'f1', name: 'Alquiler/Hipoteca', icon: '🔑', active: true },
        { id: 'c2', familyId: 'f1', name: 'Luz y Gas', icon: '💡', active: true },
        { id: 'c3', familyId: 'f2', name: 'Supermercado', icon: '🛒', active: true },
        { id: 'c4', familyId: 'f2', name: 'Restaurantes', icon: '🍽️', active: true },
        { id: 'c5', familyId: 'f3', name: 'Gasolina', icon: '⛽', active: true },
        { id: 'c6', familyId: 'f3', name: 'Mantenimiento', icon: '🔧', active: true },
        { id: 'c7', familyId: 'f4', name: 'Nómina Mensual', icon: '💵', active: true },
        { id: 'c8', familyId: 'f5', name: 'Dividendos', icon: '💰', active: true },
    ],
    transactions: [],
    recurrents: [],
    favorites: []
};

// Middleware - AUMENTADO A 500MB PARA SOPORTAR CARGAS EXTREMAS
app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ limit: '500mb', extended: true }));

// Servir tailwind.cdn.js localmente (sin depender de CDN externo)
app.get('/tailwind.cdn.js', (req, res) => {
    res.setHeader('Content-Type', 'application/javascript');
    res.setHeader('Cache-Control', 'public, max-age=86400'); // 1 día de caché
    res.sendFile(path.join(__dirname, 'tailwind.cdn.js'));
});

// Servir bundle.js explícitamente
app.get('/bundle.js', (req, res) => {
    console.log(`[SERVER] Serving bundle.js to ${req.ip}`);
    res.setHeader('Content-Type', 'application/javascript');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(path.join(__dirname, 'bundle.js'));
});

// Fallback para index.tsx en producción (redirección a bundle.js)
if (process.env.NODE_ENV === 'production') {
    app.get('/index.tsx', (req, res) => {
        res.redirect('/bundle.js');
    });
}

app.get('/pdf.worker.mjs', (req, res) => {
    let workerPath = path.join(__dirname, 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.mjs');
    if (!fsSync.existsSync(workerPath)) {
        workerPath = path.join(__dirname, 'pdf.worker.mjs');
    }
    if (fsSync.existsSync(workerPath)) {
        res.setHeader('Content-Type', 'application/javascript');
        return res.sendFile(workerPath);
    }
    res.status(404).send('Worker not found');
});

if (process.env.NODE_ENV === 'production') {
    app.use(express.static(__dirname, { index: false }));
}

// Initialize System Files
const initSystem = async () => {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.mkdir(USERS_DIR, { recursive: true });
    try {
      await fs.access(GLOBAL_USERS_FILE);
    } catch {
      await fs.writeFile(GLOBAL_USERS_FILE, JSON.stringify([]));
    }
  } catch (err) {
    console.error("CRITICAL: Error initializing storage:", err);
  }
};

initSystem();

const SHARED_ACCESS_FILE = path.join(DATA_DIR, 'shared_access.json');
const INVITATIONS_FILE = path.join(DATA_DIR, 'invitations.json');

// --- Shared Access Helpers ---
const readSharedAccess = async () => {
    try {
        const content = await fs.readFile(SHARED_ACCESS_FILE, 'utf-8');
        return JSON.parse(content);
    } catch {
        return [];
    }
};

const saveSharedAccess = async (access) => {
    await fs.writeFile(SHARED_ACCESS_FILE, JSON.stringify(access, null, 2));
};

const readInvitations = async () => {
    try {
        const content = await fs.readFile(INVITATIONS_FILE, 'utf-8');
        return JSON.parse(content);
    } catch {
        return [];
    }
};

const saveInvitations = async (invitations) => {
    await fs.writeFile(INVITATIONS_FILE, JSON.stringify(invitations, null, 2));
};

// --- Auto-Backup Helper ---
const autoBackupBook = async (username, bookId, bookData) => {
    const userDir = getUserDir(username);
    const backupsDir = path.join(userDir, 'backups', bookId);
    await fs.mkdir(backupsDir, { recursive: true });

    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const backupFile = path.join(backupsDir, `backup_${today}.json`);

    try {
        await fs.access(backupFile);
        // Backup already exists for today, skip
        return;
    } catch {
        // Backup doesn't exist, create it
        await fs.writeFile(backupFile, JSON.stringify(bookData, null, 2));
        console.log(`[AUTO-BACKUP] Created backup for ${username} - Book ${bookId} - Date ${today}`);

        // Rotate: keep only 5
        const files = await fs.readdir(backupsDir);
        const backupFiles = files
            .filter(f => f.startsWith('backup_') && f.endsWith('.json'))
            .sort()
            .reverse();

        if (backupFiles.length > 5) {
            const toDelete = backupFiles.slice(5);
            for (const file of toDelete) {
                await fs.unlink(path.join(backupsDir, file));
                console.log(`[AUTO-BACKUP] Deleted old backup: ${file}`);
            }
        }
    }
};

// --- Helper Functions ---
const getSafeUsername = (username) => {
    return username.replace(/[^a-zA-Z0-9]/g, '_');
};

const getUserDir = (username) => {
    return path.join(USERS_DIR, getSafeUsername(username));
};

// Función auxiliar para leer estado estructurado de un directorio dado
const readStructuredState = async (targetDir) => {
    let fullState = {
        booksMetadata: [],
        currentBookId: '',
        booksData: {}
    };

    try {
        const metadataFile = path.join(targetDir, 'metadata.json');
        const metaContent = await fs.readFile(metadataFile, 'utf-8');
        const rootState = JSON.parse(metaContent); // { booksMetadata, currentBookId }
        
        fullState.booksMetadata = rootState.booksMetadata || [];
        fullState.currentBookId = rootState.currentBookId || '';

        // Iterar libros PROPIOS y reconstruir
        for (const book of fullState.booksMetadata) {
            const bookId = book.id;
            const bookDir = path.join(targetDir, bookId);
            
            try {
                // Leer configuración base (cuentas, categorias, etc)
                const configFile = path.join(bookDir, 'config.json');
                const configData = JSON.parse(await fs.readFile(configFile, 'utf-8'));
                
                // Leer transacciones por año
                const files = await fs.readdir(bookDir);
                let allTransactions = [];
                
                for (const file of files) {
                    if (file.startsWith('transactions_') && file.endsWith('.json')) {
                        const content = await fs.readFile(path.join(bookDir, file), 'utf-8');
                        const yearTx = JSON.parse(content);
                        if (Array.isArray(yearTx)) {
                            allTransactions = [...allTransactions, ...yearTx];
                        }
                    }
                }

                fullState.booksData[bookId] = {
                    ...configData,
                    transactions: allTransactions
                };

            } catch (err) {
                console.warn(`Warning: Could not read data for book ${bookId}`, err);
                fullState.booksData[bookId] = { 
                    transactions: [], accounts: [], categories: [], families: [], accountGroups: [] 
                };
            }
        }
    } catch (err) {
        if (err.code !== 'ENOENT') console.error(`Error reading metadata in ${targetDir}:`, err);
    }
    return fullState;
};

// Lee y reconstruye el estado completo desde la estructura de carpetas
const readFullUserState = async (username) => {
    const safeUsername = getSafeUsername(username); // e.g. mailmafernandez_gmail_com
    const strippedUsername = username.replace(/[^a-zA-Z0-9]/g, ''); // e.g. mailmafernandezgmailcom
    
    const userDir = getUserDir(username); // DATA_DIR/users/safe_username
    const strippedUserDir = path.join(USERS_DIR, strippedUsername); // DATA_DIR/users/stripped_username
    
    const legacyFile = path.join(DATA_DIR, `data_${safeUsername}.json`);
    const fallbackUserDir = path.join(DATA_DIR, safeUsername);

    console.log(`[READ STATE] Checking for user ${username}...`);
    console.log(`[READ STATE] 1. Standard Dir: ${userDir}`);
    console.log(`[READ STATE] 2. Stripped Dir: ${strippedUserDir}`);
    console.log(`[READ STATE] 3. Legacy File: ${legacyFile}`);

    let targetDir = userDir;

    // 1. DETERMINAR DIRECTORIO DE DATOS
    try {
        await fs.access(userDir);
    } catch {
        // Si no existe el estándar, probamos el "stripped" (sin guiones bajos)
        try {
            await fs.access(strippedUserDir);
            console.log(`[READ STATE] Found user dir in stripped location: ${strippedUserDir}. Using it.`);
            targetDir = strippedUserDir;
        } catch {
            // Si no, probamos en la raíz (fallback)
            try {
                await fs.access(fallbackUserDir);
                console.log(`[READ STATE] Found user dir in fallback location: ${fallbackUserDir}. Using it.`);
                targetDir = fallbackUserDir;
            } catch (e) {
                // No existe fallback, probamos legacy
                 try {
                    await fs.access(legacyFile);
                    console.log(`MIGRATION: Converting legacy file for ${username} to folder structure...`);
                    const legacyContent = await fs.readFile(legacyFile, 'utf-8');
                    const legacyData = JSON.parse(legacyContent);
                    await saveFullUserState(username, legacyData); // Esto creará la estructura en el lugar correcto (estándar)
                    await fs.rename(legacyFile, `${legacyFile}.bak_migration`); // Backup y ocultar
                    return legacyData;
                } catch (e) {
                    // Usuario nuevo (si no tiene libros compartidos)
                    console.log(`[READ STATE] No data found for ${username}. Returning empty state.`);
                }
            }
        }
    }

    // 2. LECTURA ESTRUCTURADA
    const fullState = await readStructuredState(targetDir);

    // 3. CARGAR LIBROS COMPARTIDOS
    try {
        const sharedAccess = await readSharedAccess();
        const mySharedBooks = sharedAccess.filter(access => access.userId === username);

        for (const access of mySharedBooks) {
            const ownerDir = getUserDir(access.ownerUsername);
            const bookDir = path.join(ownerDir, access.bookId);

            try {
                // Leer metadata del dueño para obtener nombre y detalles
                const ownerMetaFile = path.join(ownerDir, 'metadata.json');
                const ownerMeta = JSON.parse(await fs.readFile(ownerMetaFile, 'utf-8'));
                const bookMeta = ownerMeta.booksMetadata.find(b => b.id === access.bookId);

                if (bookMeta) {
                    // Añadir a metadata con flag isShared
                    fullState.booksMetadata.push({
                        ...bookMeta,
                        owner: access.ownerUsername,
                        isShared: true
                    });

                    // Leer datos del libro
                    const configFile = path.join(bookDir, 'config.json');
                    const configData = JSON.parse(await fs.readFile(configFile, 'utf-8'));
                    
                    const files = await fs.readdir(bookDir);
                    let allTransactions = [];
                    
                    for (const file of files) {
                        if (file.startsWith('transactions_') && file.endsWith('.json')) {
                            const txContent = await fs.readFile(path.join(bookDir, file), 'utf-8');
                            const txs = JSON.parse(txContent);
                            allTransactions = allTransactions.concat(txs);
                        }
                    }

                    fullState.booksData[access.bookId] = {
                        ...configData,
                        transactions: allTransactions
                    };
                }
            } catch (err) {
                console.warn(`Warning: Could not read shared book ${access.bookId} from ${access.ownerUsername}`, err);
            }
        }
    } catch (err) {
        console.error("Error loading shared books:", err);
    }

    // 4. AUTO-BACKUP (Solo libros propios)
    for (const book of fullState.booksMetadata) {
        if (!book.isShared) {
            const bookData = fullState.booksData[book.id];
            if (bookData) {
                // No esperamos a que termine para no bloquear la respuesta
                autoBackupBook(username, book.id, bookData).catch(err => {
                    console.error(`[AUTO-BACKUP ERROR] ${username} - ${book.id}:`, err);
                });
            }
        }
    }

    return fullState;
};

// Guarda el estado fragmentándolo en archivos
// Escribe el fichero (de forma atómica) solo si su contenido cambia: guardar no reescribe lo que no se ha tocado.
const writeIfChanged = async (file, content, previous = null) => {
    if (previous === null) {
        try { previous = await fs.readFile(file, 'utf8'); } catch { previous = null; }
    }
    if (previous === content) return false;
    await fs.writeFile(`${file}.tmp`, content);
    await fs.rename(`${file}.tmp`, file);
    return true;
};

const saveFullUserState = async (username, fullState) => {
    const userDir = getUserDir(username);
    await fs.mkdir(userDir, { recursive: true });

    // Separar libros propios de compartidos
    const ownBooksMeta = [];
    const sharedBooksMeta = [];

    if (fullState.booksMetadata && Array.isArray(fullState.booksMetadata)) {
        for (const book of fullState.booksMetadata) {
            if (book.isShared) {
                sharedBooksMeta.push(book);
            } else {
                ownBooksMeta.push(book);
            }
        }
    }

    // 0. EXTRACCIÓN DE LOGOS (Base64 -> Archivo)
    if (fullState.booksMetadata && Array.isArray(fullState.booksMetadata)) {
        for (const book of fullState.booksMetadata) {
            if (book.logo && book.logo.startsWith('data:image')) {
                let bookTargetDir;
                if (book.isShared) {
                    // Verificar permiso antes de guardar logo en libro compartido
                    const sharedAccess = await readSharedAccess();
                    const hasAccess = sharedAccess.find(a => a.userId === username && a.bookId === book.id && a.ownerUsername === book.owner);
                    if (!hasAccess) continue;
                    bookTargetDir = path.join(getUserDir(book.owner), book.id);
                } else {
                    bookTargetDir = path.join(userDir, book.id);
                }

                await fs.mkdir(bookTargetDir, { recursive: true });
                
                const matches = book.logo.match(/^data:image\/([a-zA-Z]+);base64,(.+)$/);
                if (matches) {
                    const buffer = Buffer.from(matches[2], 'base64');
                    await fs.writeFile(path.join(bookTargetDir, 'logo.png'), buffer);
                    book.logo = `/api/book/${book.id}/logo?v=${Date.now()}`;

                    // Sistema de logo global (solo si es propio)
                    if (!book.isShared) {
                        try {
                            await fs.writeFile(SYSTEM_LOGO_FILE, buffer);
                        } catch (sysErr) {}
                    }
                }
            } else if (book.logo === undefined || book.logo === null) {
                let bookTargetDir;
                if (book.isShared) {
                    bookTargetDir = path.join(getUserDir(book.owner), book.id);
                } else {
                    bookTargetDir = path.join(userDir, book.id);
                }
                try { await fs.unlink(path.join(bookTargetDir, 'logo.png')); } catch (e) {}
            }
        }
    }

    // 1. Guardar Metadatos Raíz (SOLO PROPIOS)
    // Los compartidos no se guardan en metadata.json del usuario, se reconstruyen al leer
    const rootState = {
        booksMetadata: ownBooksMeta,
        currentBookId: fullState.currentBookId || ''
    };
    await writeIfChanged(path.join(userDir, 'metadata.json'), JSON.stringify(rootState, null, 2));

    // 1.5 Actualizar metadatos de libros compartidos (si han cambiado)
    const sharedAccess = await readSharedAccess();
    for (const sharedBook of sharedBooksMeta) {
        try {
            // Verificar permiso de escritura (EDITOR o superior)
            const hasAccess = sharedAccess.find(a => a.userId === username && a.bookId === sharedBook.id && a.ownerUsername === sharedBook.owner);
            if (!hasAccess) continue;

            const ownerDir = getUserDir(sharedBook.owner);
            const ownerMetaFile = path.join(ownerDir, 'metadata.json');
            const ownerMeta = JSON.parse(await fs.readFile(ownerMetaFile, 'utf-8'));
            
            const bookIndex = ownerMeta.booksMetadata.findIndex(b => b.id === sharedBook.id);
            if (bookIndex !== -1) {
                const original = ownerMeta.booksMetadata[bookIndex];
                // Solo actualizar si hay cambios
                if (original.name !== sharedBook.name || original.color !== sharedBook.color || original.logo !== sharedBook.logo) {
                    ownerMeta.booksMetadata[bookIndex] = {
                        ...original,
                        name: sharedBook.name,
                        color: sharedBook.color,
                        logo: sharedBook.logo
                    };
                    await fs.writeFile(ownerMetaFile, JSON.stringify(ownerMeta, null, 2));
                    console.log(`[SHARED META UPDATE] Book ${sharedBook.id} updated by ${username}`);
                }
            }
        } catch (err) {
            console.warn(`Could not update metadata for shared book ${sharedBook.id} of owner ${sharedBook.owner}`, err);
        }
    }

    // 2. Guardar Libros Individualmente
    if (fullState.booksData) {
        const sharedAccess = await readSharedAccess();

        for (const [bookId, bookData] of Object.entries(fullState.booksData)) {
            // Verificar si es compartido
            const sharedInfo = sharedBooksMeta.find(b => b.id === bookId);
            
            let targetDir;
            if (sharedInfo) {
                // Verificar permiso de escritura
                const hasAccess = sharedAccess.find(a => a.userId === username && a.bookId === bookId && a.ownerUsername === sharedInfo.owner);
                if (!hasAccess) {
                    console.warn(`Security: User ${username} tried to write to book ${bookId} without permission.`);
                    continue; 
                }
                targetDir = path.join(getUserDir(sharedInfo.owner), bookId);
            } else {
                // Es propio
                targetDir = path.join(userDir, bookId);
            }

            await fs.mkdir(targetDir, { recursive: true });
            const attachmentsDir = path.join(targetDir, 'attachments');
            await fs.mkdir(attachmentsDir, { recursive: true });

            // Separar transacciones de configuración
            const { transactions, ...configData } = bookData;

            // Desacoplar adjuntos en base64 hacia archivos en disco
            if (Array.isArray(transactions)) {
                for (const tx of transactions) {
                    if (tx.attachment && typeof tx.attachment === 'string' && tx.attachment.startsWith('data:')) {
                        const match = tx.attachment.match(/^data:([^;]+);base64,(.+)$/s);
                        if (match) {
                            const mime = match[1];
                            const b64Data = match[2];
                            let ext = '.jpg';
                            if (mime.includes('pdf')) ext = '.pdf';
                            else if (mime.includes('png')) ext = '.png';
                            else if (mime.includes('webp')) ext = '.webp';
                            const safeTxId = (tx.id || 'att_' + Date.now()).replace(/[^a-zA-Z0-9_-]/g, '_');
                            const attachmentFileName = `${safeTxId}${ext}`;
                            const attachmentPath = path.join(attachmentsDir, attachmentFileName);
                            try {
                                const buffer = Buffer.from(b64Data, 'base64');
                                await fs.writeFile(attachmentPath, buffer);
                                tx.attachment = `/api/book/${bookId}/attachments/${attachmentFileName}`;
                            } catch (attErr) {
                                console.error(`[ATTACHMENT SAVE ERROR] tx ${tx.id}:`, attErr);
                            }
                        }
                    }
                }
            }

            // Guardar Configuración (Overwrite atomic)
            const configFile = path.join(targetDir, 'config.json');
            await writeIfChanged(configFile, JSON.stringify(configData, null, 2));

            // Identificar archivos existentes para limpieza posterior
            let existingFiles = [];
            try {
                existingFiles = (await fs.readdir(targetDir)).filter(f => f.startsWith('transactions_') && f.endsWith('.json'));
            } catch (e) { /* ignore */ }
            const writtenFiles = new Set();

            // Agrupar transacciones por AÑO
            const txByYear = {};
            if (Array.isArray(transactions)) {
                transactions.forEach(tx => {
                    const year = tx.date ? tx.date.substring(0, 4) : 'unknown';
                    if (!txByYear[year]) txByYear[year] = [];
                    txByYear[year].push(tx);
                });
            }

            // Guardar archivos de transacciones por año
            for (const [year, txs] of Object.entries(txByYear)) {
                const filename = `transactions_${year}.json`;
                const yearFile = path.join(targetDir, filename);

                // PROTECCIÓN DE CONCURRENCIA CONTRA PÉRDIDA DE MOVIMIENTOS BANCARIOS:
                // Si en disco ya existen movimientos bancarios sincronizados automáticamente
                // y el cliente (por desfase de caché o sesión abierta) no los incluyó, preservarlos.
                let diskContent = null;
                try {
                    diskContent = await fs.readFile(yearFile, 'utf8');
                    const diskTxs = JSON.parse(diskContent);
                    if (Array.isArray(diskTxs)) {
                        const incomingIds = new Set(txs.map(t => t.id));
                        for (const dt of diskTxs) {
                            if (dt.isFromBankSync && !incomingIds.has(dt.id)) {
                                console.log(`[CONCURRENCY PROTECTION] Preservando movimiento bancario en ${filename}: ${dt.id} (${dt.date} - ${dt.description})`);
                                txs.push(dt);
                                incomingIds.add(dt.id);
                            }
                        }
                    }
                } catch { /* archivo nuevo o inexistente */ }

                // Solo se reescribe el año si ha cambiado (nuevo o modificado): el resto se queda como está
                await writeIfChanged(yearFile, JSON.stringify(txs, null, 2), diskContent);
                writtenFiles.add(filename);
            }
            
            // LIMPIEZA DE AÑOS BORRADOS:
            for (const file of existingFiles) {
                if (!writtenFiles.has(file)) {
                    await fs.unlink(path.join(targetDir, file)).catch(e => console.warn(`Could not delete obsolete file ${file}`, e));
                }
            }
        }
    }
};


// --- Auth Helpers ---
const readUsers = async () => {
    try {
        const content = await fs.readFile(GLOBAL_USERS_FILE, 'utf-8');
        return JSON.parse(content);
    } catch {
        return [];
    }
};

const saveUsers = async (users) => {
    await fs.writeFile(GLOBAL_USERS_FILE, JSON.stringify(users, null, 2));
};

const authenticateToken = (req, res, next) => {
  let token = req.headers['authorization'] && req.headers['authorization'].split(' ')[1];
  
  // Soporte para token por Query Param (para cargar imágenes y archivos adjuntos)
  if (!token && (req.query.key || req.query.token)) {
      token = req.query.key || req.query.token;
  }
  
  if (!token) return res.status(401).json({ error: "No autorizado" });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Token inválido" });
    // Si es un token de pre-autenticación (2FA pendiente), no dar acceso a rutas protegidas
    if (user.isPreAuth) return res.status(403).json({ error: "2FA Requerido" });
    
    req.user = user;
    next();
  });
};

const validateEmail = (email) => {
    return String(email)
      .toLowerCase()
      .match(
        /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|.(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      );
};

// --- Routes ---

app.post('/api/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: "Datos incompletos" });
    if (!validateEmail(username)) return res.status(400).json({ error: "El usuario debe ser un email válido" });
    
    try {
        const users = await readUsers();
        if (users.find(u => u.username === username)) return res.status(400).json({ error: "Usuario/Email ya registrado" });
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const verificationToken = crypto.randomBytes(32).toString('hex');
        
        users.push({ 
            username, 
            password: hashedPassword,
            isVerified: false,
            verificationToken
        });
        
        await saveUsers(users);
        const userDir = getUserDir(username);
        await fs.mkdir(userDir, { recursive: true });

        // Enviar Email Verificación
        const link = `${APP_URL}?action=verify&token=${verificationToken}`;
        await sendEmail(
            username, 
            "Verifica tu cuenta en ContaMiki", 
            `Haz click en este enlace para activar tu cuenta: ${link}`,
            `<p>Bienvenido a ContaMiki.</p><p>Para activar tu cuenta, haz clic aquí:</p><a href="${link}">${link}</a>`
        );

        res.json({ success: true, message: "Usuario creado. Revisa tu email (o la consola del servidor) para activar la cuenta." });
    } catch (err) { 
        console.error("Register Error:", err);
        res.status(500).json({ error: "Error server" }); 
    }
});

app.post('/api/resend-verification', async (req, res) => {
    const { username } = req.body;
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === username);

        if (!user) return res.status(400).json({ error: "Usuario no encontrado" });
        if (user.isVerified) return res.status(400).json({ error: "El usuario ya está verificado" });

        // Regenerar token por si acaso
        const verificationToken = crypto.randomBytes(32).toString('hex');
        user.verificationToken = verificationToken;
        await saveUsers(users);

        const link = `${APP_URL}?action=verify&token=${verificationToken}`;
        await sendEmail(
            username, 
            "Verifica tu cuenta en ContaMiki (Reenvío)", 
            `Haz click en este enlace para activar tu cuenta: ${link}`,
            `<p>Has solicitado reenviar el correo de validación.</p><p><a href="${link}">Activar cuenta ahora</a></p>`
        );

        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error al reenviar email" });
    }
});

app.post('/api/verify', async (req, res) => {
    const { token } = req.body;
    if(!token) return res.status(400).json({ error: "Token requerido" });
    
    try {
        const users = await readUsers();
        const user = users.find(u => u.verificationToken === token);
        
        if (!user) return res.status(400).json({ error: "Token inválido o expirado" });
        
        user.isVerified = true;
        user.verificationToken = null;
        await saveUsers(users);
        
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: "Error server" }); }
});

// LOGIN MEJORADO CON 2FA
// --- Backup Management ---
app.get('/api/book/:bookId/backups', authenticateToken, async (req, res) => {
    const { username } = req.user;
    const { bookId } = req.params;
    const userDir = getUserDir(username);
    const backupsDir = path.join(userDir, 'backups', bookId);

    try {
        const files = await fs.readdir(backupsDir);
        const backupFiles = await Promise.all(
            files
                .filter(f => f.startsWith('backup_') && f.endsWith('.json'))
                .map(async (f) => {
                    const stats = await fs.stat(path.join(backupsDir, f));
                    return {
                        filename: f,
                        date: f.replace('backup_', '').replace('.json', ''),
                        timestamp: stats.mtime.getTime()
                    };
                })
        );
        res.json(backupFiles.sort((a, b) => b.timestamp - a.timestamp));
    } catch (err) {
        res.json([]);
    }
});

app.post('/api/book/:bookId/backups/:filename/restore', authenticateToken, async (req, res) => {
    const { username } = req.user;
    const { bookId, filename } = req.params;
    const userDir = getUserDir(username);
    const backupPath = path.join(userDir, 'backups', bookId, filename);

    try {
        const content = await fs.readFile(backupPath, 'utf-8');
        const backupData = JSON.parse(content);

        // Restaurar el libro (sobrescribir el actual)
        const fullState = await readFullUserState(username);
        fullState.booksData[bookId] = backupData;
        
        await saveFullUserState(username, fullState);
        res.json({ success: true, message: "Copia de seguridad restaurada correctamente" });
    } catch (err) {
        console.error("Error restoring backup:", err);
        res.status(500).json({ error: "Error al restaurar la copia de seguridad" });
    }
});

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === username);
        
        if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ error: "Credenciales inválidas" });
        if (user.isVerified === false) return res.status(403).json({ error: "Cuenta no verificada. Revisa tu email." });

        // VERIFICACIÓN 2FA
        if (user.twoFactorEnabled && user.twoFactorSecret) {
            // Generar token temporal de pre-autorización (solo vale para endpoint /api/login/2fa)
            const tempToken = jwt.sign(
                { username: user.username, isPreAuth: true }, 
                JWT_SECRET, 
                { expiresIn: '5m' } // 5 minutos para poner el código
            );
            return res.json({ 
                requires2fa: true, 
                tempToken: tempToken 
            });
        }

        // Login normal si no hay 2FA
        const token = jwt.sign({ username: user.username }, JWT_SECRET, { expiresIn: '30d' });
        res.json({ token, username: user.username });
    } catch (err) { res.status(500).json({ error: "Error server" }); }
});

// SEGUNDO PASO DE LOGIN (VALIDAR CÓDIGO)
app.post('/api/login/2fa', async (req, res) => {
    const { tempToken, code } = req.body;
    
    try {
        // Verificar el token temporal
        const decoded = jwt.verify(tempToken, JWT_SECRET);
        if (!decoded.isPreAuth) return res.status(401).json({ error: "Token inválido para 2FA" });
        
        const users = await readUsers();
        const user = users.find(u => u.username === decoded.username);
        
        if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
        
        // Verificar código TOTP
        const verified = speakeasy.totp.verify({
            secret: user.twoFactorSecret,
            encoding: 'base32',
            token: code
        });
        
        if (!verified) return res.status(401).json({ error: "Código 2FA incorrecto" });
        
        // Todo OK: Generar token final
        const finalToken = jwt.sign({ username: user.username }, JWT_SECRET, { expiresIn: '30d' });
        res.json({ token: finalToken, username: user.username });
        
    } catch (err) {
        return res.status(401).json({ error: "Sesión 2FA expirada o inválida" });
    }
});

app.post('/api/forgot-password', async (req, res) => {
    const { email } = req.body;
    if(!email) return res.status(400).json({ error: "Email requerido" });
    
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === email);
        if (!user) return res.json({ success: true }); // No revelar si existe o no por seguridad

        const resetToken = crypto.randomBytes(32).toString('hex');
        user.resetToken = resetToken;
        user.resetExpires = Date.now() + 3600000; // 1 hora
        await saveUsers(users);

        const link = `${APP_URL}?action=reset&token=${resetToken}`;
        await sendEmail(
            email, 
            "Recuperación de Contraseña - ContaMiki", 
            `Usa este enlace para cambiar tu contraseña: ${link}`,
            `<p>Has solicitado recuperar tu contraseña.</p><p><a href="${link}">Haz clic aquí para resetearla</a></p><p>Este enlace expira en 1 hora.</p>`
        );

        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: "Error server" }); }
});

app.post('/api/reset-password', async (req, res) => {
    const { token, newPassword } = req.body;
    try {
        const users = await readUsers();
        const user = users.find(u => u.resetToken === token && u.resetExpires > Date.now());
        
        if (!user) return res.status(400).json({ error: "Enlace inválido o expirado" });
        
        user.password = await bcrypt.hash(newPassword, 10);
        user.resetToken = null;
        user.resetExpires = null;
        await saveUsers(users);
        
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: "Error server" }); }
});

app.post('/api/change-password', authenticateToken, async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === req.user.username);
        
        if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
        
        // Verificar contraseña actual
        if (!(await bcrypt.compare(currentPassword, user.password))) {
            return res.status(401).json({ error: "La contraseña actual es incorrecta" });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        await saveUsers(users);
        
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error al cambiar contraseña" });
    }
});

app.post('/api/delete-account', authenticateToken, async (req, res) => {
    try {
        const users = await readUsers();
        const newUsers = users.filter(u => u.username !== req.user.username);
        
        if (users.length === newUsers.length) return res.status(404).json({ error: "Usuario no encontrado" });

        await saveUsers(newUsers);

        // Borrar datos asociados
        const userDir = getUserDir(req.user.username);
        try {
            await fs.rm(userDir, { recursive: true, force: true });
            // Intentar borrar archivo legacy si existe
            const legacyFile = path.join(DATA_DIR, `data_${getSafeUsername(req.user.username)}.json`);
            await fs.unlink(legacyFile).catch(() => {});
        } catch (e) {
            console.error("Error borrando archivos de usuario:", e);
        }
        
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error al eliminar cuenta" });
    }
});

// --- 2FA SETUP ROUTES ---

// Iniciar configuración 2FA (Generar secreto y QR)
app.post('/api/2fa/setup', authenticateToken, async (req, res) => {
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === req.user.username);
        if (!user) return res.status(404).json({ error: "Usuario no encontrado" });

        const secret = speakeasy.generateSecret({
            name: `ContaMiki (${user.username})`
        });

        // Guardar secreto temporalmente (aún no confirmado)
        user.tempTwoFactorSecret = secret.base32;
        await saveUsers(users);

        // Generar QR
        const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url);

        res.json({ 
            secret: secret.base32, 
            qrCode: qrCodeDataUrl 
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Error configurando 2FA" });
    }
});

// Confirmar y Activar 2FA
app.post('/api/2fa/verify-setup', authenticateToken, async (req, res) => {
    const { token } = req.body;
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === req.user.username);
        
        if (!user || !user.tempTwoFactorSecret) return res.status(400).json({ error: "No hay configuración 2FA pendiente" });

        const verified = speakeasy.totp.verify({
            secret: user.tempTwoFactorSecret,
            encoding: 'base32',
            token: token
        });

        if (verified) {
            user.twoFactorSecret = user.tempTwoFactorSecret;
            user.twoFactorEnabled = true;
            user.tempTwoFactorSecret = null;
            await saveUsers(users);
            res.json({ success: true });
        } else {
            res.status(400).json({ error: "Código incorrecto" });
        }
    } catch (err) {
        res.status(500).json({ error: "Error verificando 2FA" });
    }
});

// Desactivar 2FA
app.post('/api/2fa/disable', authenticateToken, async (req, res) => {
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === req.user.username);
        
        if (user) {
            user.twoFactorEnabled = false;
            user.twoFactorSecret = null;
            await saveUsers(users);
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: "Error desactivando 2FA" });
    }
});

app.get('/api/2fa/status', authenticateToken, async (req, res) => {
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === req.user.username);
        res.json({ enabled: !!user?.twoFactorEnabled });
    } catch (err) {
        res.status(500).json({ error: "Error obteniendo estado 2FA" });
    }
});

// --- CLAVES DE ACCESO (PASSKEYS / WEBAUTHN) ---
// Entrar con huella, Face ID o el PIN del dispositivo, sin contraseña ni código del autenticador: la verificación del usuario
// (userVerification: required) ya cuenta como los dos factores. La contraseña + 2FA siguen funcionando como hasta ahora.

app.get('/api/passkeys', authenticateToken, async (req, res) => {
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === req.user.username);
        res.json({ passkeys: (user?.passkeys || []).map(p => ({ id: p.id, name: p.name, createdAt: p.createdAt, lastUsed: p.lastUsed || null })) });
    } catch (err) { res.status(500).json({ error: "Error obteniendo las claves de acceso" }); }
});

app.post('/api/passkeys/register/options', authenticateToken, async (req, res) => {
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === req.user.username);
        if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
        const options = await generateRegistrationOptions({
            rpName: RP_NAME,
            rpID: RP_ID,
            userName: user.username,
            userID: crypto.createHash('sha256').update('contamiki:' + user.username).digest(),
            attestationType: 'none',
            excludeCredentials: (user.passkeys || []).map(p => ({ id: p.id, transports: p.transports })),
            authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
        });
        guardarReto('reg:' + user.username, options.challenge);
        res.json(options);
    } catch (err) {
        console.error("passkeys/register/options:", err);
        res.status(500).json({ error: "No se pudo preparar el registro de la clave" });
    }
});

app.post('/api/passkeys/register/verify', authenticateToken, async (req, res) => {
    const { response, name } = req.body || {};
    try {
        const expectedChallenge = tomarReto('reg:' + req.user.username);
        if (!expectedChallenge) return res.status(400).json({ error: "La operación ha caducado. Inténtalo de nuevo." });
        const v = await verifyRegistrationResponse({
            response, expectedChallenge, expectedOrigin: RP_ORIGIN, expectedRPID: RP_ID, requireUserVerification: true,
        });
        if (!v.verified || !v.registrationInfo) return res.status(400).json({ error: "No se pudo verificar la clave" });
        const { credential, credentialDeviceType, credentialBackedUp } = v.registrationInfo;
        const users = await readUsers();
        const user = users.find(u => u.username === req.user.username);
        if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
        user.passkeys = user.passkeys || [];
        if (users.some(u => (u.passkeys || []).some(p => p.id === credential.id))) return res.status(409).json({ error: "Esa clave ya está registrada" });
        user.passkeys.push({
            id: credential.id,
            publicKey: Buffer.from(credential.publicKey).toString('base64url'),
            counter: credential.counter,
            transports: credential.transports || response?.response?.transports || [],
            deviceType: credentialDeviceType,
            backedUp: credentialBackedUp,
            name: String(name || '').replace(/[<>]/g, '').trim().slice(0, 40) || 'Mi dispositivo',
            createdAt: new Date().toISOString(),
        });
        await saveUsers(users);
        res.json({ success: true });
    } catch (err) {
        console.error("passkeys/register/verify:", err?.message);
        res.status(400).json({ error: "No se pudo registrar la clave de acceso" });
    }
});

app.delete('/api/passkeys/:id', authenticateToken, async (req, res) => {
    try {
        const users = await readUsers();
        const user = users.find(u => u.username === req.user.username);
        const antes = (user?.passkeys || []).length;
        if (!user || !antes) return res.status(404).json({ error: "Clave no encontrada" });
        user.passkeys = user.passkeys.filter(p => p.id !== req.params.id);
        if (user.passkeys.length === antes) return res.status(404).json({ error: "Clave no encontrada" });
        await saveUsers(users);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: "Error eliminando la clave" }); }
});

// Entrada sin escribir nada (credenciales «descubribles»): el navegador ofrece las claves de este sitio.
app.post('/api/passkeys/login/options', async (req, res) => {
    try {
        const options = await generateAuthenticationOptions({ rpID: RP_ID, userVerification: 'required' });
        const challengeId = crypto.randomBytes(16).toString('hex');
        guardarReto('login:' + challengeId, options.challenge);
        res.json({ options, challengeId });
    } catch (err) { res.status(500).json({ error: "No se pudo preparar el acceso con clave" }); }
});

app.post('/api/passkeys/login/verify', async (req, res) => {
    const { challengeId, response } = req.body || {};
    try {
        const expectedChallenge = tomarReto('login:' + String(challengeId || ''));
        if (!expectedChallenge || !response?.id) return res.status(401).json({ error: "La operación ha caducado. Inténtalo de nuevo." });
        const users = await readUsers();
        const user = users.find(u => (u.passkeys || []).some(p => p.id === response.id));
        const pk = user?.passkeys.find(p => p.id === response.id);
        if (!user || !pk) return res.status(401).json({ error: "Clave de acceso no reconocida" });
        const v = await verifyAuthenticationResponse({
            response, expectedChallenge, expectedOrigin: RP_ORIGIN, expectedRPID: RP_ID, requireUserVerification: true,
            credential: { id: pk.id, publicKey: Buffer.from(pk.publicKey, 'base64url'), counter: pk.counter, transports: pk.transports },
        });
        if (!v.verified) return res.status(401).json({ error: "No se pudo verificar la clave" });
        if (user.isVerified === false) return res.status(403).json({ error: "Cuenta no verificada. Revisa tu email." });
        pk.counter = v.authenticationInfo.newCounter;
        pk.lastUsed = new Date().toISOString();
        await saveUsers(users);
        const token = jwt.sign({ username: user.username }, JWT_SECRET, { expiresIn: '30d' });
        res.json({ token, username: user.username });
    } catch (err) {
        console.error("passkeys/login/verify:", err?.message);
        res.status(401).json({ error: "No se pudo verificar la clave de acceso" });
    }
});

// Nueva ruta para servir el Logo de forma segura (AUTENTICADO)
app.get('/api/book/:bookId/logo', authenticateToken, async (req, res) => {
    const { bookId } = req.params;
    // Sanitización básica del bookId para evitar path traversal
    const safeBookId = bookId.replace(/[^a-zA-Z0-9_-]/g, '');
    const userDir = getUserDir(req.user.username);
    const logoPath = path.join(userDir, safeBookId, 'logo.png');

    try {
        await fs.access(logoPath);
        res.sendFile(logoPath);
    } catch {
        // Podría ser libro compartido
        try {
            const sharedAccess = await readSharedAccess();
            const access = sharedAccess.find(a => a.userId === req.user.username && a.bookId === bookId);
            if (access) {
                const ownerDir = getUserDir(access.ownerUsername);
                const ownerLogoPath = path.join(ownerDir, safeBookId, 'logo.png');
                await fs.access(ownerLogoPath);
                return res.sendFile(ownerLogoPath);
            }
        } catch {}
        res.status(404).send('Not found');
    }
});

// Servir archivos adjuntos / comprobantes / tickets (AUTENTICADO)
app.get('/api/book/:bookId/attachments/:filename', authenticateToken, async (req, res) => {
    const { bookId, filename } = req.params;
    const safeBookId = bookId.replace(/[^a-zA-Z0-9_-]/g, '');
    const safeFilename = path.basename(filename);
    
    // Comprobar si el usuario tiene acceso al libro (propio o compartido)
    let bookDir = path.join(getUserDir(req.user.username), safeBookId);
    let filePath = path.join(bookDir, 'attachments', safeFilename);
    let fileExists = false;

    try {
        await fs.access(filePath);
        fileExists = true;
    } catch {
        // Verificar si es un libro compartido al que tiene acceso
        try {
            const sharedAccess = await readSharedAccess();
            const access = sharedAccess.find(a => a.userId === req.user.username && a.bookId === bookId);
            if (access) {
                bookDir = path.join(getUserDir(access.ownerUsername), safeBookId);
                filePath = path.join(bookDir, 'attachments', safeFilename);
                await fs.access(filePath);
                fileExists = true;
            }
        } catch {}
    }

    if (!fileExists) {
        return res.status(404).send('Comprobante no encontrado');
    }

    res.sendFile(filePath);
});

// RUTA PÚBLICA PARA EL LOGO DEL SISTEMA (LOGIN SCREEN)
app.get('/api/system/logo', async (req, res) => {
    try {
        await fs.access(SYSTEM_LOGO_FILE);
        res.sendFile(SYSTEM_LOGO_FILE);
    } catch {
        // Si no hay logo custom, 404 (el cliente usará default)
        res.status(404).send('No custom system logo');
    }
});

// --- INVITATION ROUTES ---
app.delete('/api/book/:bookId', authenticateToken, async (req, res) => {
    const { username } = req.user;
    const { bookId } = req.params;
    const userDir = getUserDir(username);
    const metadataFile = path.join(userDir, 'metadata.json');

    try {
        const metadata = JSON.parse(await fs.readFile(metadataFile, 'utf-8'));
        const bookIndex = metadata.booksMetadata.findIndex(b => b.id === bookId);

        if (bookIndex === -1) {
            // No es el propietario (o no existe en su metadata.json)
            return res.status(403).json({ error: "No eres el propietario de esta contabilidad o no existe." });
        }

        // 1. Eliminar de los metadatos del usuario
        metadata.booksMetadata.splice(bookIndex, 1);
        if (metadata.currentBookId === bookId) {
            metadata.currentBookId = metadata.booksMetadata.length > 0 ? metadata.booksMetadata[0].id : '';
        }
        await fs.writeFile(metadataFile, JSON.stringify(metadata, null, 2));

        // 2. Eliminar el directorio del libro (y sus backups)
        const bookDir = path.join(userDir, bookId);
        const backupsDir = path.join(userDir, 'backups', bookId);
        
        await fs.rm(bookDir, { recursive: true, force: true }).catch(err => console.warn(`Could not delete book directory ${bookDir}`, err));
        await fs.rm(backupsDir, { recursive: true, force: true }).catch(err => console.warn(`Could not delete backups directory ${backupsDir}`, err));

        // 3. Limpiar accesos compartidos (quitar acceso a todos los que lo tenían)
        const sharedAccess = await readSharedAccess();
        const newSharedAccess = sharedAccess.filter(a => !(a.bookId === bookId && a.ownerUsername === username));
        await saveSharedAccess(newSharedAccess);

        // 4. Limpiar invitaciones pendientes
        const invitations = await readInvitations();
        const newInvitations = invitations.filter(i => !(i.bookId === bookId && i.ownerUsername === username));
        await saveInvitations(newInvitations);

        res.json({ success: true, message: "Contabilidad eliminada correctamente" });
    } catch (err) {
        console.error("Error deleting book:", err);
        res.status(500).json({ error: "Error al eliminar la contabilidad" });
    }
});

// --- INVITATION ROUTES ---

app.post('/api/invite', authenticateToken, async (req, res) => {
    const { email, bookId } = req.body;
    if (!email || !bookId) return res.status(400).json({ error: "Email y Libro requeridos" });

    try {
        const fullState = await readFullUserState(req.user.username);
        const book = fullState.booksMetadata.find(b => b.id === bookId);

        if (!book) return res.status(404).json({ error: "Libro no encontrado" });
        
        // Solo el propietario puede invitar
        // Si es un libro compartido (isShared=true), no se puede invitar
        if (book.isShared) {
            return res.status(403).json({ error: "No puedes invitar usuarios a un libro compartido contigo." });
        }

        const token = crypto.randomBytes(32).toString('hex');
        const invitations = await readInvitations();
        
        // Verificar si ya existe invitación pendiente
        const existing = invitations.find(i => i.toEmail === email && i.bookId === bookId && i.status === 'PENDING');
        if (existing) {
            // Reenviar
            existing.token = token; // Renovar token
            existing.timestamp = Date.now();
        } else {
            invitations.push({
                id: crypto.randomUUID(),
                fromUser: req.user.username,
                toEmail: email,
                bookId: bookId,
                bookName: book.name,
                token: token,
                status: 'PENDING',
                timestamp: Date.now()
            });
        }
        
        await saveInvitations(invitations);

        const link = `${APP_URL}?action=invite&token=${token}`;
        await sendEmail(
            email,
            `Invitación a colaborar en "${book.name}" - ContaMiki`,
            `Has sido invitado por ${req.user.username} a colaborar en la contabilidad "${book.name}". Acepta la invitación aquí: ${link}`,
            `<p>Hola,</p><p><strong>${req.user.username}</strong> te ha invitado a colaborar en el libro de contabilidad <strong>"${book.name}"</strong>.</p><p><a href="${link}" style="background:#4F46E5;color:white;padding:10px 20px;text-decoration:none;border-radius:5px;">Aceptar Invitación</a></p><p>Si no tienes cuenta, podrás crear una al aceptar.</p>`
        );

        res.json({ success: true, message: "Invitación enviada" });

    } catch (err) {
        console.error("Invite Error:", err);
        res.status(500).json({ error: "Error al enviar invitación" });
    }
});

app.post('/api/accept-invite', async (req, res) => {
    const { token, password, username } = req.body; // username/password solo si es registro nuevo
    
    try {
        const invitations = await readInvitations();
        const invite = invitations.find(i => i.token === token && i.status === 'PENDING');
        
        if (!invite) return res.status(404).json({ error: "Invitación no válida o expirada" });

        const users = await readUsers();
        let user = users.find(u => u.username === invite.toEmail);
        let isNewUser = false;

        // Si el usuario no existe, DEBE venir password para crearlo
        if (!user) {
            if (!password) {
                return res.json({ requireRegister: true, email: invite.toEmail });
            }
            
            // Crear usuario
            const hashedPassword = await bcrypt.hash(password, 10);
            user = {
                username: invite.toEmail,
                password: hashedPassword,
                isVerified: true, // Auto-verificado por invitación
                verificationToken: null
            };
            users.push(user);
            await saveUsers(users);
            
            // Inicializar directorio
            const userDir = getUserDir(user.username);
            await fs.mkdir(userDir, { recursive: true });
            
            isNewUser = true;
        }

        // Crear acceso compartido
        const sharedAccess = await readSharedAccess();
        
        // Evitar duplicados
        const accessExists = sharedAccess.find(a => a.userId === user.username && a.bookId === invite.bookId && a.ownerUsername === invite.fromUser);
        
        if (!accessExists) {
            sharedAccess.push({
                id: crypto.randomUUID(),
                userId: user.username,
                ownerUsername: invite.fromUser,
                bookId: invite.bookId,
                role: 'EDITOR', // Por defecto editor completo (menos settings)
                timestamp: Date.now()
            });
            await saveSharedAccess(sharedAccess);
        }

        // Marcar invitación como aceptada
        invite.status = 'ACCEPTED';
        await saveInvitations(invitations);

        // Si es usuario nuevo, devolver token de login directo
        if (isNewUser) {
            const token = jwt.sign({ username: user.username }, JWT_SECRET, { expiresIn: '30d' });
            return res.json({ success: true, token, username: user.username, isNewUser: true });
        }

        res.json({ success: true, message: "Invitación aceptada. Inicia sesión para ver el libro." });

    } catch (err) {
        console.error("Accept Invite Error:", err);
        res.status(500).json({ error: "Error al procesar invitación" });
    }
});

app.get('/api/book/:bookId/collaborators', authenticateToken, async (req, res) => {
    const { bookId } = req.params;
    const username = req.user.username;

    try {
        // Solo el propietario puede ver colaboradores
        const fullState = await readFullUserState(username);
        const book = fullState.booksMetadata.find(b => b.id === bookId && !b.isShared);
        if (!book) return res.status(403).json({ error: "No tienes permiso para ver colaboradores de este libro" });

        const sharedAccess = await readSharedAccess();
        const invitations = await readInvitations();

        const collaborators = sharedAccess
            .filter(a => a.bookId === bookId && a.ownerUsername === username)
            .map(a => ({ userId: a.userId, role: a.role, timestamp: a.timestamp }));

        const pending = invitations
            .filter(i => i.bookId === bookId && i.fromUser === username && i.status === 'PENDING')
            .map(i => ({ email: i.toEmail, timestamp: i.timestamp }));

        res.json({ collaborators, pending });
    } catch (err) {
        res.status(500).json({ error: "Error al obtener colaboradores" });
    }
});

app.delete('/api/book/:bookId/collaborators/:targetUserId', authenticateToken, async (req, res) => {
    const { bookId, targetUserId } = req.params;
    const username = req.user.username;

    try {
        const sharedAccess = await readSharedAccess();
        const index = sharedAccess.findIndex(a => a.bookId === bookId && a.ownerUsername === username && a.userId === targetUserId);
        
        if (index === -1) return res.status(404).json({ error: "Colaborador no encontrado" });

        sharedAccess.splice(index, 1);
        await saveSharedAccess(sharedAccess);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: "Error al revocar acceso" });
    }
});

app.delete('/api/book/:bookId/invitations/:email', authenticateToken, async (req, res) => {
    const { bookId, email } = req.params;
    const username = req.user.username;

    try {
        const invitations = await readInvitations();
        const index = invitations.findIndex(i => i.bookId === bookId && i.fromUser === username && i.toEmail === email && i.status === 'PENDING');
        
        if (index === -1) return res.status(404).json({ error: "Invitación no encontrada" });

        invitations.splice(index, 1);
        await saveInvitations(invitations);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: "Error al cancelar invitación" });
    }
});

app.post('/api/test-email', authenticateToken, async (req, res) => {
    try {
        const success = await sendEmail(
            req.user.username,
            "Prueba de Email - ContaMiki",
            "Este es un correo de prueba para verificar la configuración SMTP.",
            "<h1>Correo de Prueba</h1><p>El sistema de correo funciona correctamente.</p>"
        );
        
        if (success) res.json({ success: true });
        else res.status(500).json({ error: "Fallo al enviar el correo (revisa logs del servidor)" });
    } catch (err) {
        res.status(500).json({ error: "Error interno" });
    }
});

app.get('/api/data', authenticateToken, async (req, res) => {
    try {
        const data = await readFullUserState(req.user.username);
        res.json(data);
    } catch (err) {
        console.error(`ERROR READING DATA for ${req.user.username}:`, err);
        res.status(500).json({ error: "Storage access error." });
    }
});

app.post('/api/data', authenticateToken, async (req, res) => {
    try {
        await saveFullUserState(req.user.username, req.body);
        res.json({ success: true });
    } catch (err) { 
        console.error(`ERROR SAVING DATA for ${req.user.username}:`, err);
        // Devolver detalles del error si es posible
        res.status(500).json({ error: err.message || "Error save" }); 
    }
});

app.get('/api/debug/paths', async (req, res) => {
    try {
        const dataDir = DATA_DIR;
        const usersFile = GLOBAL_USERS_FILE;
        
        let files = [];
        try {
            files = await fs.readdir(dataDir);
        } catch (e) {
            files = [`Error reading dir: ${e.message}`];
        }

        let rootFiles = [];
        try {
            rootFiles = await fs.readdir(__dirname);
        } catch (e) {
            rootFiles = [`Error reading root: ${e.message}`];
        }

        res.json({
            DATA_DIR: dataDir,
            GLOBAL_USERS_FILE: usersFile,
            dataDirContents: files,
            rootDirContents: rootFiles,
            env: process.env.DATA_DIR || 'Not set'
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

// Borrado de apuntes por id para un agente externo (opcional: solo si hay AGENT_DELETE_KEY)
registerAgentDelete(app, { getUserDir, writeIfChanged });
// Alta de un apunte por frase (solo crea, simulación por defecto; misma clave del agente)
registerAgentCreate(app, { readFullUserState, saveFullUserState, syncEngine, getUserDir });
registerApprovals(app, { store: approvalStore, readFullUserState, saveFullUserState, appUrl: APP_URL });

app.get('/api/config', authenticateToken, (req, res) => {
    res.json({ apiKey: process.env.API_KEY || '' });
});

// --- OPEN BANKING & TICKETS INBOX API ---

app.get('/api/bank/status', authenticateToken, async (req, res) => {
    try {
        const status = await bankService.getStatus();
        const connections = bankService.getUserConnections(req.user.username);
        let inboxCount = 0;
        try {
            inboxCount = (await fs.readdir(TICKETS_INBOX_DIR)).length;
        } catch {}
        res.json({ ...status, connections, inboxCount });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/bank/aspsps', authenticateToken, async (req, res) => {
    try {
        const banks = await bankService.getSpanishBanks();
        res.json(banks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/bank/credentials', authenticateToken, async (req, res) => {
    try {
        const { appId, pemContent } = req.body;
        if (!appId && !pemContent) {
            return res.status(400).json({ error: "Application ID o clave PEM requerido" });
        }
        const status = await bankService.saveConfig({ appId, pemContent });
        res.json({ success: true, status });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/bank/auth-url', authenticateToken, async (req, res) => {
    try {
        const { aspspName } = req.body;
        if (!aspspName) return res.status(400).json({ error: "Nombre de entidad bancaria requerido" });
        const b64User = Buffer.from(req.user.username).toString('base64url');
        const state = `usr_${b64User}_${Date.now()}`;
        const auth = await bankService.startAuthorization({
            aspspName,
            state
        });
        res.json(auth);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/bank/callback', async (req, res) => {
    const { code, state } = req.query;
    if (!code) {
        return res.redirect(`${APP_URL}/?bank_error=no_code`);
    }
    try {
        let username = 'mailmafernandez@gmail.com';
        if (state && state.startsWith('usr_')) {
            const parts = state.split('_');
            if (parts.length >= 3) {
                try {
                    username = Buffer.from(parts[1], 'base64url').toString('utf8');
                } catch {
                    username = parts.slice(1, parts.length - 1).join('_');
                }
            }
        }
        const sessionData = await bankService.exchangeCodeForSession(code);
        bankService.saveUserConnection(username, sessionData);
        res.redirect(`${APP_URL}/?bank_auth=success`);
    } catch (err) {
        console.error("[BANK CALLBACK ERROR]", err);
        res.redirect(`${APP_URL}/?bank_error=${encodeURIComponent(err.message)}`);
    }
});

app.post('/api/bank/map-account', authenticateToken, (req, res) => {
    try {
        const { connectionId, accountUid, bookId, accountId, enabled } = req.body;
        const updated = bankService.updateAccountMapping(req.user.username, {
            connectionId, accountUid, bookId, accountId, enabled
        });
        res.json({ success: true, account: updated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/bank/connection/:connectionId', authenticateToken, (req, res) => {
    try {
        bankService.deleteConnection(req.user.username, req.params.connectionId);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/bank/sync', authenticateToken, async (req, res) => {
    try {
        const { accountUids } = req.body || {};
        const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip || '').split(',')[0].trim();
        const userAgent = req.headers['user-agent'] || '';
        const psuContext = { ip: clientIp, userAgent };

        const result = await syncEngine.syncUser(req.user.username, {
            readFullUserState,
            saveFullUserState,
            accountUids: Array.isArray(accountUids) && accountUids.length > 0 ? accountUids : null,
            psuContext
        });
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- NOTIFICATION SETTINGS API (Telegram, Cartero, In-App) ---

app.get('/api/notifications/settings', authenticateToken, (req, res) => {
    const settings = notificationService.getUserSettings(req.user.username);
    res.json(settings);
});

app.post('/api/notifications/settings', authenticateToken, (req, res) => {
    const saved = notificationService.saveUserSettings(req.user.username, req.body);
    res.json({ success: true, settings: saved });
});

app.post('/api/notifications/test-telegram', authenticateToken, async (req, res) => {
    try {
        const { botToken, chatId } = req.body;
        await notificationService.sendTelegram({
            botToken,
            chatId,
            text: '🚀 <b>¡ContaMiki conectado con Telegram con éxito!</b>\n\nRecibirás aquí tus resúmenes de movimientos bancarios y facturas emparejadas.'
        });
        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// --- TICKETS INBOX API ---

app.get('/api/tickets/inbox', authenticateToken, async (req, res) => {
    try {
        const files = await fs.readdir(TICKETS_INBOX_DIR);
        const fileList = [];
        for (const f of files) {
            const stat = await fs.stat(path.join(TICKETS_INBOX_DIR, f));
            fileList.push({ name: f, size: stat.size, date: stat.mtime });
        }
        res.json({ files: fileList });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get(['/api/tickets/inbox/shortcut', '/Subir_a_ContaMiki.shortcut'], (req, res) => {
    let shortcutPath = path.join(__dirname, 'Subir_a_ContaMiki.shortcut');
    if (!fsSync.existsSync(shortcutPath)) {
        shortcutPath = path.join(DATA_DIR, 'Subir_a_ContaMiki.shortcut');
    }
    if (fsSync.existsSync(shortcutPath)) {
        res.setHeader('Content-Type', 'application/x-apple-aspen-config');
        res.setHeader('Content-Disposition', 'attachment; filename="Subir_a_ContaMiki.shortcut"');
        return res.sendFile(shortcutPath);
    }
    res.status(404).send('Shortcut not found');
});

app.post('/api/tickets/inbox/upload', async (req, res) => {
    try {
        let filename = req.query.filename || (req.body && req.body.filename);
        let fileBuffer = null;

        if (req.body && req.body.base64Data) {
            const cleanBase64 = req.body.base64Data.replace(/^data:.*?;base64,/, '');
            fileBuffer = Buffer.from(cleanBase64, 'base64');
        } else if (Buffer.isBuffer(req.body)) {
            fileBuffer = req.body;
        }

        if (!filename) {
            filename = `ticket_${Date.now()}.pdf`;
        }
        if (!fileBuffer || fileBuffer.length === 0) {
            return res.status(400).json({ error: "Datos del archivo no recibidos" });
        }

        // Reemplazar comas decimales por puntos antes de sanitizar caracteres especiales
        let safeName = filename.replace(/,/g, '.').replace(/[^a-zA-Z0-9._ -]/g, '_');
        
        // Si no tiene extensión o termina en punto, detectar el tipo real por cabecera binaria
        // path.extname() daría por buena una «extensión» falsa como «.96 _» en «20261118 Mercadona 74.96 _»: solo cuentan las extensiones de archivo reales
        if (!/\.(pdf|jpe?g|png|heic|heif|webp|gif|tiff?)$/i.test(safeName)) {
            const header = fileBuffer.slice(0, 8).toString('latin1');
            if (header.startsWith('%PDF')) {
                safeName += '.pdf';
            } else if (fileBuffer[0] === 0xFF && fileBuffer[1] === 0xD8 && fileBuffer[2] === 0xFF) {
                safeName += '.jpg';
            } else if (fileBuffer[0] === 0x89 && fileBuffer[1] === 0x50 && fileBuffer[2] === 0x4E && fileBuffer[3] === 0x47) {
                safeName += '.png';
            } else {
                safeName += '.pdf';
            }
        }

        // Subida manual (app, atajo del iPhone, etc.): se renombra al formato estándar «AAAA-MM-DD Comercio 12.34 EUR.pdf», igual que las facturas que propone el bot
        try { safeName = await nombreEstandar(safeName, fileBuffer); } catch (nErr) { console.warn('[TICKETS INBOX] No se pudo normalizar el nombre:', nErr.message); }
        let targetPath = path.join(TICKETS_INBOX_DIR, safeName);
        for (let k = 2; fsSync.existsSync(targetPath); k++) {   // no pisar un fichero con el mismo nombre
            safeName = safeName.replace(/(?: \(\d+\))?(\.[^.]+)$/, ` (${k})$1`);
            targetPath = path.join(TICKETS_INBOX_DIR, safeName);
        }
        await fs.writeFile(targetPath, fileBuffer);
        console.log(`[TICKETS INBOX] Archivo subido: ${safeName} (${fileBuffer.length} bytes)`);
        res.json({ success: true, filename: safeName, size: fileBuffer.length });
    } catch (err) {
        console.error('[TICKETS INBOX ERROR]', err);
        res.status(500).json({ error: err.message });
    }
});

// --- TAREA AUTOMÁTICA DE SINCRONIZACIÓN MATUTINA (Parametrizable, default 06:00 AM) ---
const completedDailySyncs = new Set();
setInterval(async () => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const hour = now.getHours();
    
    // Limpiar claves de días anteriores para evitar crecimiento del Set
    for (const key of completedDailySyncs) {
        if (!key.startsWith(todayStr)) {
            completedDailySyncs.delete(key);
        }
    }

    try {
        const users = await readUsers();
        for (const u of users) {
            const settings = notificationService.getUserSettings(u.username);
            const targetHour = settings.syncHour !== undefined ? settings.syncHour : 6;
            const syncKey = `${todayStr}_${targetHour}_${u.username}`;
            
            if (hour === targetHour && !completedDailySyncs.has(syncKey)) {
                completedDailySyncs.add(syncKey);
                console.log(`[MORNING SYNC] Iniciando barrido automático matutino a las ${hour}:00 para ${u.username}`);
                await syncEngine.syncUser(u.username, { readFullUserState, saveFullUserState, isScheduled: true });
            }
        }
    } catch (syncErr) {
        console.error('[MORNING SYNC ERROR]', syncErr);
    }
}, 60 * 1000);


    let vite;
    // Vite middleware for development
    if (process.env.NODE_ENV !== 'production') {
        vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'custom', // Use custom to handle index.html ourselves
        });
        app.use(vite.middlewares);
    }

    app.get('*', async (req, res) => {
        try {
            if (req.path.includes('.')) {
                return res.status(404).send('Not found');
            }
            
            let html = await fs.readFile(path.join(__dirname, 'index.html'), 'utf-8');
            
            if (process.env.NODE_ENV !== 'production' && vite) {
                // En desarrollo, Vite ya maneja index.tsx
                html = await vite.transformIndexHtml(req.url, html);
            } else {
                // En producción, cambiamos index.tsx por bundle.js con cache-busting
                const v = Date.now();
                html = html.replace('src="index.tsx"', `src="/bundle.js?v=${v}"`);
                html = html.replace('src="/index.tsx"', `src="/bundle.js?v=${v}"`);
            }
            
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
            res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
        } catch (e) {
            console.error(e);
            res.status(500).end(e.message);
        }
    });

    const server = app.listen(PORT, '0.0.0.0', () => {
        console.log(`ContaMiki Server: http://0.0.0.0:${PORT}`);
    });

    server.timeout = 300000;
    server.keepAliveTimeout = 300000;
}

startServer();
