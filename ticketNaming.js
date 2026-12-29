// Nombre estándar de los tickets y facturas que se suben a mano a la bandeja: «AAAA-MM-DD Comercio 12.34 EUR.pdf»
// (el mismo formato que propone el bot al subir facturas del Gmail). Lo que el usuario ya haya puesto en el nombre (fecha, importe) se respeta;
// lo que falta se lee del PDF (fecha de la factura, total y razón social del emisor) y, si no hay forma, se deja «Factura» / la fecha de hoy.

const ESTANDAR = /^\d{4}-\d{2}-\d{2} .+ \d+\.\d{2} EUR\.[A-Za-z0-9]+$/;
const GENERICAS = new Set(['portalcliente', 'portal', 'cliente', 'factura', 'facturas', 'fra', 'invoice', 'ticket', 'recibo', 'documento', 'document', 'doc', 'scan', 'escaneado', 'img', 'image', 'imagen', 'file', 'archivo', 'descarga', 'download', 'adjunto', 'pdf', 'copia', 'correo', 'eur', 'noreply', 'no-reply']);
const SUFIJO = /\s*,?\s+(S\.?\s?A\.?\s?U?|S\.?\s?L\.?\s?U?|S\.?\s?C\.?\s?P?|S\.?\s?COOP\.?)\.?(?![A-Za-zÁÉÍÓÚÑáéíóúñ])/;
const IMPORTE = /(?:total|importe|a pagar|amount)[^\d\n]{0,40}(\d{1,3}(?:[.\s]\d{3})*,\d{2}|\d+[.,]\d{2})/gi;

const numero = (s) => {
    s = s.replace(/\s/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    const n = parseFloat(s);
    return Number.isFinite(n) ? n : null;
};

const limpio = (s, n = 40) => (s || '').replace(/[^\w .,()€+&-]/g, '').replace(/\s+/g, ' ').trim().slice(0, n).trim();

const titulo = (s) => s.toLowerCase().replace(/(^|[\s.-])([a-zñáéíóú])/g, (_, a, b) => a + b.toUpperCase());

// Razón social del emisor: primera celda del texto que acabe en S.A., S.L., S.C.… (se saltan las del cliente)
export function comercioDelTexto(texto) {
    for (const linea of (texto || '').split('\n').slice(0, 200)) {
        for (let celda of linea.split(/\s{2,}|\t/)) {
            if (/raz[oó]n social|cliente|datos fiscales|destinatario|nif/i.test(celda)) continue;
            celda = celda.replace(/^(?:fdo\.?|firmado(?: por)?|emisor|vendedor|proveedor)[:\s]+/i, '').trim();
            const m = celda.match(SUFIJO);
            if (!m || m.index < 2) continue;
            const nombre = limpio(celda.slice(0, m.index).replace(/[,.]+$/, ''));
            if (nombre.length >= 2 && !GENERICAS.has(nombre.toLowerCase())) return titulo(nombre);
        }
    }
    return null;
}

function comercioDelNombre(base) {
    const toks = base.replace(/(?:^|[^0-9])20\d{2}[-_]?\d{2}[-_]?\d{2}(?=[^0-9]|$)/, ' ').replace(/\d+[.,_]\d{2}/g, ' ').replace(/[_\-()]+/g, ' ')
        .split(/\s+/).filter(t => t && !/\d/.test(t) && !GENERICAS.has(t.toLowerCase()));
    return toks.length ? limpio(toks.join(' ')) : null;
}

export async function nombreEstandar(nombre, buffer) {
    if (ESTANDAR.test(nombre)) return nombre;
    let texto = '';
    if (/\.pdf$/i.test(nombre) && buffer) {
        try {
            const { PDFParse } = await import('pdf-parse');
            const p = await new PDFParse(new Uint8Array(buffer)).getText();
            texto = (p && p.text) || (typeof p === 'string' ? p : '') || '';
        } catch { texto = ''; }
    }
    return nombreDesdeTexto(nombre, texto);
}

export function nombreDesdeTexto(nombre, texto) {
    if (ESTANDAR.test(nombre)) return nombre;
    const ext = (nombre.match(/\.([A-Za-z0-9]+)$/) || [, 'pdf'])[1].toLowerCase();
    const base = nombre.replace(/\.[A-Za-z0-9]+$/, '');

    let fecha = null, importe = null, comercio = null;
    const df = base.match(/(?:^|[^0-9])(20\d{2})[-_]?(\d{2})[-_]?(\d{2})(?:[^0-9]|$)/);
    if (df) fecha = `${df[1]}-${df[2]}-${df[3]}`;
    const sinFecha = base.replace(/(?:^|[^0-9])(20\d{2})[-_]?(\d{2})[-_]?(\d{2})(?:[^0-9]|$)/, ' ');
    const da = sinFecha.match(/(?:^|[^0-9])(\d{1,5})[.,_](\d{2})(?:[^0-9]|$)/);
    if (da) importe = parseFloat(`${da[1]}.${da[2]}`);

    if (texto) {
        if (!fecha) {
            const m = texto.match(/(?:fecha\s+(?:de\s+)?factura|fecha\s+emisi[oó]n|fecha)[^\d\n]{0,30}(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})/i) || texto.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})\b/);
            if (m) fecha = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
        }
        if (importe === null) {
            const vals = [...texto.matchAll(IMPORTE)].map(x => numero(x[1])).filter(v => v !== null);
            if (vals.length) importe = Math.max(...vals);
        }
    }
    // Si el usuario ya puso un comercio en el nombre, se respeta; si no, el del emisor que dice el PDF
    comercio = comercioDelNombre(base) || (texto ? comercioDelTexto(texto) : null) || 'Factura';
    if (!fecha) fecha = new Date().toISOString().slice(0, 10);
    return `${fecha} ${comercio}${importe !== null ? ` ${importe.toFixed(2)} EUR` : ''}.${ext}`;
}
