// Alta de UN apunte por frase para un agente externo (opcional: desactivado si no hay clave).
// Un ingreso en una categoría de gasto se guarda como reembolso (resta del gasto), igual que a mano.
// Con validado: true (Miki ha confirmado el apunte y tiene categoría) entra ya como repasado; si no, «pendiente de revisar».
// Solo CREA: nunca borra ni modifica apuntes existentes. Por defecto simula (dryRun) y enseña el apunte ya resuelto (cuenta, familia, categoría);
// para guardarlo hay que enviar execute: true. El apunte queda «pendiente de revisar» (isReviewed: false) y marcado isFromAgent, y cada alta se anota en agent_creados.log
// (con el id, por si hay que deshacerla con el borrado por id). Clave: AGENT_CREATE_KEY o, si no existe, la misma del agente (AGENT_DELETE_KEY).
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

const ID_RE = /^[A-Za-z0-9_-]{3,64}$/;
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest();
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const MAX_IMPORTE = 20000;
const DIAS_ATRAS = 400;
let cola = Promise.resolve();   // un alta cada vez

const hoy = () => new Date().toISOString().slice(0, 10);

function buscar(lista, texto, extra = () => true) {
    const t = norm(texto);
    if (!t) return { error: 'vacío' };
    const cand = lista.filter(x => x.active !== false && extra(x));
    const exactos = cand.filter(x => norm(x.name) === t);
    if (exactos.length === 1) return { item: exactos[0] };
    const parecidos = cand.filter(x => norm(x.name).includes(t) || (norm(x.name).length >= 4 && t.includes(norm(x.name))));
    if (parecidos.length === 1) return { item: parecidos[0] };
    // Por palabras (voz: «Santander cuenta común», «efectivo casa»): todas las palabras que importan están en el nombre
    const vacias = new Set(['de', 'del', 'la', 'el', 'en', 'banco', 'cuenta', 'mi', 'con']);
    const pal = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(w => w && !vacias.has(w));
    const q = pal(texto);
    const porPalabras = q.length ? cand.filter(x => { const n = pal(x.name); return q.every(w => n.includes(w)); }) : [];
    if (porPalabras.length === 1) return { item: porPalabras[0] };
    return { error: parecidos.length > 1 || porPalabras.length > 1 ? 'ambiguo' : 'no existe', candidatos: (parecidos.length > 1 ? parecidos : cand).map(x => x.name) };
}

export function registerAgentCreate(app, { readFullUserState, saveFullUserState, syncEngine, getUserDir, key = process.env.AGENT_CREATE_KEY || process.env.AGENT_DELETE_KEY || '' }) {
    app.post('/api/agent/transactions/create', async (req, res) => {
        if (key.length < 32) return res.status(404).json({ error: 'No disponible' });
        if (!crypto.timingSafeEqual(sha256(req.headers['x-agent-key'] || ''), sha256(key))) return res.status(401).json({ error: 'No autorizado' });
        const trabajo = cola.then(() => crear(req.body || {}, { readFullUserState, saveFullUserState, syncEngine, getUserDir }));
        cola = trabajo.catch(() => {});
        try {
            const r = await trabajo;
            res.status(r.status || 200).json(r.body);
        } catch (err) {
            console.error('[AGENT CREATE]', err);
            res.status(500).json({ error: 'Error al crear el apunte' });
        }
    });
}

async function crear(b, { readFullUserState, saveFullUserState, syncEngine, getUserDir }) {
    const { username, bookId, fecha, importe, tipo = 'gasto', descripcion, cuenta, cuentaDestino = '', categoria = '', execute = false, validado = false } = b;
    if (typeof username !== 'string' || !username || typeof bookId !== 'string' || !ID_RE.test(bookId)) return { status: 400, body: { error: 'username y bookId obligatorios' } };
    const type = ({ gasto: 'EXPENSE', ingreso: 'INCOME', traspaso: 'TRANSFER' })[tipo];
    if (!type) return { status: 400, body: { error: 'tipo: gasto, ingreso o traspaso' } };
    const imp = Number(importe);
    if (!Number.isFinite(imp) || imp <= 0 || imp > MAX_IMPORTE) return { status: 400, body: { error: `importe: número positivo hasta ${MAX_IMPORTE} (el signo lo pone el tipo)` } };
    const importeRedondeado = Math.round(imp * 100) / 100;
    if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha))) return { status: 400, body: { error: 'fecha: AAAA-MM-DD' } };
    const limite = new Date(Date.now() - DIAS_ATRAS * 86400000).toISOString().slice(0, 10);
    if (fecha > new Date(Date.now() + 86400000).toISOString().slice(0, 10) || fecha < limite) return { status: 400, body: { error: `fecha fuera de rango (entre ${limite} y mañana)` } };
    let desc = String(descripcion || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (type === 'TRANSFER' && !desc) desc = 'Traspaso entre cuentas';
    if (desc.length < 2) return { status: 400, body: { error: 'descripcion obligatoria' } };

    const state = await readFullUserState(username);
    const libro = state && state.booksData && state.booksData[bookId];
    if (!libro) return { status: 404, body: { error: 'Libro no encontrado' } };
    const cuentas = libro.accounts || [], categorias = libro.categories || [], familias = libro.families || [], txs = libro.transactions || [];

    const c = buscar(cuentas, cuenta);
    if (c.error) return { status: 422, body: { error: `Cuenta «${cuenta}»: ${c.error}`, cuentas: c.candidatos } };
    if (type === 'TRANSFER') {
        // Traspaso entre cuentas propias: mismo formato que los que detecta la sincronización (origen, destino, importe positivo, sin familia)
        const d = buscar(cuentas, cuentaDestino);
        if (d.error) return { status: 422, body: { error: `Cuenta destino «${cuentaDestino}»: ${d.error}`, cuentas: d.candidatos } };
        if (d.item.id === c.item.id) return { status: 422, body: { error: 'El origen y el destino son la misma cuenta' } };
        const catT = categorias.find(x => norm(x.name) === 'traspasoentrecuentas');
        const dup = txs.filter(t => t.type === 'TRANSFER' && t.date === fecha && Math.abs(Number(t.amount) - importeRedondeado) < 0.005 && ((t.accountId === c.item.id && t.transferAccountId === d.item.id) || (t.accountId === d.item.id && t.transferAccountId === c.item.id)))
            .map(t => ({ id: t.id, descripcion: t.description, fecha: t.date, importe: t.amount }));
        const res = { fecha, importe: importeRedondeado, tipo: 'TRANSFER', descripcion: desc, cuenta: c.item.name, cuentaDestino: d.item.name, categoria: catT ? catT.name : '', familia: '', ajuste: '', origenCategoria: 'traspaso entre cuentas' };
        if (!execute) return { status: 200, body: { dryRun: true, apunte: res, posiblesDuplicados: dup } };
        const nuevoT = {
            id: `tx_${crypto.randomBytes(6).toString('hex')}`,
            date: fecha, amount: importeRedondeado, description: desc, accountId: c.item.id, transferAccountId: d.item.id, type: 'TRANSFER',
            categoryId: catT ? catT.id : '', familyId: '', isValidated: true, isPendingCategorization: false, isReviewed: validado === true, isFromAgent: true, createdAt: new Date().toISOString()
        };
        txs.push(nuevoT);
        libro.transactions = txs;
        await saveFullUserState(username, state);
        try { await fs.appendFile(path.join(getUserDir(username), 'agent_creados.log'), JSON.stringify({ cuando: new Date().toISOString(), bookId, id: nuevoT.id, ...res }) + '\n'); } catch { /* el log no debe impedir el alta ya hecha */ }
        console.log(`[AGENT CREATE] ${username}/${bookId}: traspaso ${nuevoT.id} (${importeRedondeado} € ${c.item.name} → ${d.item.name}) creado`);
        return { status: 200, body: { creado: { id: nuevoT.id, ...res, validado: nuevoT.isReviewed } } };
    }
    const famType = (cat) => (familias.find(f => f.id === cat.familyId) || {}).type;
    let cat = null, fam = null, origenCategoria = '';
    if (categoria) {
        const r = buscar(categorias, categoria);   // cualquier categoría: un ingreso en una categoría de gasto es un reembolso (devolución) y un gasto en una de ingresos resta de ese ingreso, como a mano
        if (r.error) return { status: 422, body: { error: `Categoría «${categoria}»: ${r.error}`, categorias: r.candidatos } };
        cat = r.item; origenCategoria = 'indicada';
    } else {
        const s = syncEngine.findCategorySuggestion(desc, type, txs, categorias, familias);
        if (s.categoryId) { cat = categorias.find(x => x.id === s.categoryId); origenCategoria = 'aprendida por el comercio'; }
    }
    if (cat) fam = familias.find(f => f.id === cat.familyId) || null;

    const importeFirmado = type === 'EXPENSE' ? -importeRedondeado : importeRedondeado;
    const parecidos = txs.filter(t => t.accountId === c.item.id && t.date === fecha && Math.abs(Number(t.amount) - importeFirmado) < 0.005)
        .map(t => ({ id: t.id, descripcion: t.description, fecha: t.date, importe: t.amount }));
    const ajuste = fam && type === 'INCOME' && fam.type === 'EXPENSE' ? 'reembolso' : (fam && type === 'EXPENSE' && fam.type === 'INCOME' ? 'cargo' : '');
    const resuelto = {
        fecha, importe: importeFirmado, tipo: type, descripcion: desc,
        cuenta: c.item.name, categoria: cat ? cat.name : '', familia: fam ? fam.name : '', ajuste, origenCategoria: origenCategoria || 'sin categoría (quedará pendiente de categorizar)'
    };
    if (!execute) return { status: 200, body: { dryRun: true, apunte: resuelto, posiblesDuplicados: parecidos } };

    const nuevo = {
        id: `tx_${crypto.randomBytes(6).toString('hex')}`,
        date: fecha, amount: importeFirmado, description: desc, accountId: c.item.id, type,
        categoryId: cat ? cat.id : '', familyId: fam ? fam.id : '',
        isValidated: Boolean(cat), isPendingCategorization: !cat, isReviewed: validado === true && Boolean(cat), isFromAgent: true, createdAt: new Date().toISOString()
    };
    txs.push(nuevo);
    libro.transactions = txs;
    await saveFullUserState(username, state);
    try {
        await fs.appendFile(path.join(getUserDir(username), 'agent_creados.log'), JSON.stringify({ cuando: new Date().toISOString(), bookId, id: nuevo.id, ...resuelto }) + '\n');
    } catch { /* el log no debe impedir el alta ya hecha */ }
    console.log(`[AGENT CREATE] ${username}/${bookId}: apunte ${nuevo.id} (${importeFirmado} € ${cuenta}) creado`);
    return { status: 200, body: { creado: { id: nuevo.id, ...resuelto, validado: nuevo.isReviewed } } };
}
