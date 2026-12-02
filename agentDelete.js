// Borrado de apuntes por id para un agente externo (opcional, desactivado si no hay AGENT_DELETE_KEY).
// Solo borra: nunca modifica ni crea apuntes. Por defecto simula (dryRun); para borrar hay que enviar execute: true.
// Antes de borrar guarda una copia completa del libro en backups/<libro>/borrado_<fecha>.json y anota el borrado en agent_borrados.log.
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

const MAX_IDS = 20;
const ID_RE = /^[A-Za-z0-9_-]{3,64}$/;
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest();
let cola = Promise.resolve(); // un borrado cada vez, para no pisar lecturas y escrituras

export function registerAgentDelete(app, { getUserDir, writeIfChanged, key = process.env.AGENT_DELETE_KEY || '' }) {
    app.post('/api/agent/transactions/delete', async (req, res) => {
        if (key.length < 32) return res.status(404).json({ error: 'No disponible' });
        if (!crypto.timingSafeEqual(sha256(req.headers['x-agent-key'] || ''), sha256(key))) {
            return res.status(401).json({ error: 'No autorizado' });
        }
        const { username, bookId, ids, execute = false, conTicket = false } = req.body || {};
        if (typeof username !== 'string' || !username || typeof bookId !== 'string' || !ID_RE.test(bookId)) {
            return res.status(400).json({ error: 'username y bookId obligatorios' });
        }
        if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_IDS || ids.some(i => typeof i !== 'string' || !ID_RE.test(i)) || new Set(ids).size !== ids.length) {
            return res.status(400).json({ error: `ids: lista de 1 a ${MAX_IDS} identificadores distintos` });
        }
        const trabajo = cola.then(() => borrar({ username, bookId, ids, execute: execute === true, conTicket: conTicket === true }, getUserDir, writeIfChanged));
        cola = trabajo.catch(() => {});
        try {
            const r = await trabajo;
            res.status(r.status || 200).json(r.body);
        } catch (err) {
            console.error('[AGENT DELETE]', err);
            res.status(500).json({ error: 'Error al borrar' });
        }
    });
}

async function borrar({ username, bookId, ids, execute, conTicket }, getUserDir, writeIfChanged) {
    const userDir = getUserDir(username);
    const bookDir = path.join(userDir, bookId);
    let archivos;
    try {
        archivos = (await fs.readdir(bookDir)).filter(f => /^transactions_[0-9a-z]+\.json$/.test(f)).sort();
    } catch {
        return { status: 404, body: { error: 'Libro no encontrado' } };
    }
    const porArchivo = {};
    const encontrados = new Map();
    for (const f of archivos) {
        const contenido = await fs.readFile(path.join(bookDir, f), 'utf8');
        const txs = JSON.parse(contenido);
        porArchivo[f] = { contenido, txs };
        for (const t of txs) if (ids.includes(t.id)) encontrados.set(t.id, { f, t });
    }
    const faltan = ids.filter(i => !encontrados.has(i));
    if (faltan.length) return { status: 404, body: { error: 'Hay ids que no existen: no se borra nada', noEncontrados: faltan } };

    const resumen = ids.map(i => {
        const { t } = encontrados.get(i);
        return { id: t.id, fecha: t.date, importe: t.amount, tipo: t.type, descripcion: t.description, cuentaId: t.accountId, categoriaId: t.categoryId || '', conTicket: Boolean(t.attachment) };
    });
    const conAdjunto = resumen.filter(r => r.conTicket);
    if (conAdjunto.length && !conTicket) {
        return { status: 409, body: { error: 'Hay apuntes con ticket adjunto: no se borra nada (envíe conTicket: true para confirmarlo)', apuntes: conAdjunto } };
    }
    if (!execute) return { status: 200, body: { dryRun: true, aBorrar: resumen, total: Math.round(resumen.reduce((s, r) => s + Math.abs(Number(r.importe)), 0) * 100) / 100 } };

    // Copia completa del libro antes de tocar nada (misma forma que las copias automáticas)
    let config = {};
    try { config = JSON.parse(await fs.readFile(path.join(bookDir, 'config.json'), 'utf8')); } catch { /* libro sin config */ }
    const backupsDir = path.join(userDir, 'backups', bookId);
    await fs.mkdir(backupsDir, { recursive: true });
    const copia = `borrado_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    await fs.writeFile(path.join(backupsDir, copia), JSON.stringify({ ...config, transactions: Object.values(porArchivo).flatMap(a => a.txs) }, null, 2));

    for (const [f, { contenido, txs }] of Object.entries(porArchivo)) {
        if (!txs.some(t => ids.includes(t.id))) continue;
        await writeIfChanged(path.join(bookDir, f), JSON.stringify(txs.filter(t => !ids.includes(t.id)), null, 2), contenido);
    }
    await fs.appendFile(path.join(userDir, 'agent_borrados.log'), JSON.stringify({ cuando: new Date().toISOString(), bookId, copia, borrados: resumen }) + '\n');
    console.log(`[AGENT DELETE] ${username}/${bookId}: ${ids.length} apunte(s) borrado(s); copia ${copia}`);
    return { status: 200, body: { borrados: resumen, copia } };
}
