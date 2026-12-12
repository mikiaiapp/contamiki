// Aprobación de los movimientos del aviso matutino desde Telegram.
// El aviso lleva un botón «✅ Aprobar N movimientos» con un enlace de un solo uso (/aprobar/<id>, 96 bits aleatorios, caduca a los 7 días). Abre una página que lista los movimientos y,
// al confirmar con otro toque, los marca como repasados (isReviewed = true). No cambia ni categoría ni importe: la app sigue siendo donde se edita cualquier asociación.
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';

const ID_RE = /^[a-f0-9]{24}$/;
const TTL_DIAS = 7;
const MAX_ITEMS = 80;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const eur = (v) => (Number(v) < 0 ? '-' : '+') + Math.abs(Number(v) || 0).toFixed(2).replace('.', ',') + ' €';
const dm = (iso) => { const m = String(iso || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}` : ''; };

export class ApprovalStore {
    constructor(dir) { this.file = path.join(dir, 'approval_batches.json'); this.cola = Promise.resolve(); }
    async _leer() { try { return JSON.parse(await fs.readFile(this.file, 'utf8')); } catch { return {}; } }
    async _escribir(o) { const tmp = this.file + '.tmp'; await fs.writeFile(tmp, JSON.stringify(o)); await fs.rename(tmp, this.file); }
    _serie(fn) { const p = this.cola.then(fn, fn); this.cola = p.catch(() => {}); return p; }   // una operación cada vez
    crear({ username, items }) {
        return this._serie(async () => {
            const todos = await this._leer(); const ahora = Date.now();
            for (const [k, v] of Object.entries(todos)) if (v.expira < ahora - 30 * 86400000) delete todos[k];      // limpia lo caducado hace más de 30 días
            const id = crypto.randomBytes(12).toString('hex');
            todos[id] = { username, creado: ahora, expira: ahora + TTL_DIAS * 86400000, items: (items || []).slice(0, MAX_ITEMS).map(i => ({ id: i.id, date: i.date, amount: i.amount, desc: i.desc, catName: i.catName })), hecho: null };
            await this._escribir(todos); return id;
        });
    }
    async obtener(id) { if (!ID_RE.test(String(id))) return null; const t = await this._leer(); return t[id] || null; }
    completar(id, n) { return this._serie(async () => { const t = await this._leer(); if (t[id]) { t[id].hecho = { cuando: Date.now(), aprobados: n }; await this._escribir(t); } }); }
}

// Marca como repasados los movimientos de la lista que aún no lo estaban; devuelve cuántos.
export function aplicarAprobacion(state, ids) {
    let n = 0;
    for (const b of Object.values((state && state.booksData) || {})) {
        for (const t of (b.transactions || [])) { if (ids.has(t.id) && t.isReviewed === false) { t.isReviewed = true; n++; } }
    }
    return n;
}

const marco = (titulo, cuerpo) => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${esc(titulo)} · ContaMiki</title>
<style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#f1f5f9;color:#0f172a;margin:0;padding:16px}main{max-width:520px;margin:0 auto}.card{background:#fff;border-radius:18px;padding:18px;box-shadow:0 1px 4px rgba(0,0,0,.08);margin-bottom:14px}
h1{font-size:20px;margin:0 0 4px}p{color:#475569;margin:4px 0 12px;font-size:14px}table{width:100%;border-collapse:collapse;font-size:13px}td{padding:7px 4px;border-bottom:1px solid #e2e8f0;vertical-align:top}td.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.cat{color:#4f46e5;font-size:12px}
.btn{display:block;width:100%;box-sizing:border-box;text-align:center;border:0;border-radius:999px;padding:14px;font-size:16px;font-weight:700;text-decoration:none;cursor:pointer;margin-top:10px}.ok{background:#16a34a;color:#fff}.sec{background:#e0e7ff;color:#3730a3}.cer{background:#334155;color:#fff}.nota{display:none;text-align:center;color:#475569;font-size:13px;margin-top:10px}</style></head><body><main>${cuerpo}</main></body></html>`;
// «Cerrar y volver a Telegram»: intenta cerrar la pestaña (solo es posible si la abrió un enlace) y, si no, abre Telegram (tg://); si tampoco pasa nada, avisa de que ya se puede cerrar
const botonCerrar = () => `<button class="btn cer" type="button" onclick="cerrarPagina()">✖ Cerrar y volver a Telegram</button><p class="nota" id="notaCerrar">Ya puedes cerrar esta pestaña.</p>
<script>function cerrarPagina(){try{window.close()}catch(e){}setTimeout(function(){location.href='tg://'},250);setTimeout(function(){var n=document.getElementById('notaCerrar');if(n)n.style.display='block'},1200)}</script>`;
const enlaceApp = (appUrl) => appUrl ? `<a class="btn sec" href="${esc(appUrl)}">✏️ Abrir ContaMiki para editar</a>` : '';
export function paginaLote(id, lote, appUrl) {
    const filas = lote.items.map(i => `<tr><td>${esc(dm(i.date))}</td><td>${esc(String(i.desc || '').slice(0, 60))}<div class="cat">${esc(i.catName || '')}</div></td><td class="n">${esc(eur(i.amount))}</td></tr>`).join('');
    return marco('Aprobar movimientos', `<div class="card"><h1>Aprobar ${lote.items.length} movimiento${lote.items.length === 1 ? '' : 's'}</h1><p>ContaMiki los categorizó solo. Al aprobarlos pasan a «ya repasados». No cambia ninguna categoría: si algo no es correcto, edítalo en la app.</p><table>${filas}</table>
<form method="post" action="/aprobar/${esc(id)}"><button class="btn ok" type="submit">✅ Aprobar ${lote.items.length} movimiento${lote.items.length === 1 ? '' : 's'}</button></form>${botonCerrar()}${enlaceApp(appUrl)}</div>`);
}
export function paginaHecho(n, appUrl) { return marco('Aprobados', `<div class="card"><h1>✅ ${n === 0 ? 'Ya estaban aprobados' : `${n} movimiento${n === 1 ? '' : 's'} aprobado${n === 1 ? '' : 's'}`}</h1><p>Quedan como «ya repasados» en ContaMiki.</p>${botonCerrar()}${enlaceApp(appUrl)}</div>`); }
export function paginaError(msg, appUrl) { return marco('Enlace no válido', `<div class="card"><h1>${esc(msg)}</h1><p>Abre ContaMiki para revisar los movimientos a mano.</p>${botonCerrar()}${enlaceApp(appUrl)}</div>`); }

export function registerApprovals(app, { store, readFullUserState, saveFullUserState, appUrl = '' }) {
    const base = appUrl && !/^https?:\/\/localhost\b/i.test(appUrl) ? appUrl.replace(/\/$/, '') : '';
    const enviar = (res, code, html) => { res.status(code).set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }).send(html); };
    app.get('/aprobar/:id', async (req, res) => {
        const lote = await store.obtener(req.params.id);
        if (!lote || lote.expira < Date.now()) return enviar(res, 404, paginaError('Este enlace ha caducado o no existe', base));
        if (lote.hecho) return enviar(res, 200, paginaHecho(lote.hecho.aprobados, base));
        enviar(res, 200, paginaLote(req.params.id, lote, base));
    });
    app.post('/aprobar/:id', async (req, res) => {
        try {
            const lote = await store.obtener(req.params.id);
            if (!lote || lote.expira < Date.now()) return enviar(res, 404, paginaError('Este enlace ha caducado o no existe', base));
            if (lote.hecho) return enviar(res, 200, paginaHecho(lote.hecho.aprobados, base));
            const state = await readFullUserState(lote.username);
            const n = aplicarAprobacion(state, new Set(lote.items.map(i => i.id)));
            if (n > 0) await saveFullUserState(lote.username, state);
            await store.completar(req.params.id, n);
            console.log(`[APROBAR] ${lote.username}: ${n} movimiento(s) aprobados desde Telegram`);
            enviar(res, 200, paginaHecho(n, base));
        } catch (err) {
            console.error('[APROBAR ERROR]', err.message);
            enviar(res, 500, paginaError('No se han podido aprobar; inténtalo desde la app', base));
        }
    });
}
