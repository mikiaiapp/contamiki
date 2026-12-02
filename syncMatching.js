// Reglas de emparejamiento de la sincronización bancaria (funciones puras, sin acceso a disco ni al banco).
//
// 1) Un mismo movimiento puede llegar con OTRA fecha: el banco da fecha de operación, fecha valor y fecha de contabilización, y al
//    contabilizar (p. ej. una compra del fin de semana que se contabiliza el lunes) cambia la fecha y la referencia (que suele llevar
//    la fecha: «2026-11-28.1»). Un apunte de banco que el banco ya no devuelve («obsoleto»), con el mismo importe y concepto y una fecha
//    cercana, es el mismo movimiento: no se crea otro. Si el banco sigue devolviendo ambos apuntes, son dos movimientos reales.
// 2) Un movimiento entre dos cuentas propias es un TRASPASO (una sola entrada con origen y destino), no un gasto más un ingreso.

export const cleanText = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const MAX_DIAS = 3;

const dia = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
const dias = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;
const mismoImporte = (t, absAmt) => Math.abs(Math.abs(Number(t.amount)) - absAmt) < 0.005;

// Todas las fechas que da el banco para el movimiento (contabilización, valor y operación), sin repetir
export function bankDatesOf(bTx, porDefecto = null) {
    const fechas = [dia(bTx.booking_date), dia(bTx.value_date), dia(bTx.transaction_date)].filter(Boolean);
    if (!fechas.length && porDefecto) fechas.push(porDefecto);
    return [...new Set(fechas)];
}

// Distancia en días entre un apunte y la fecha más cercana de las que da el banco
const distancia = (fechas, t) => (fechas.length ? Math.min(...fechas.map(f => dias(f, t.date))) : Infinity);

const mejor = (lista, fechas) => lista
    .map(t => ({ t, d: distancia(fechas, t) }))
    .sort((a, b) => a.d - b.d || String(a.t.date).localeCompare(String(b.t.date)))[0]?.t || null;

// 1) Apunte de banco obsoleto que es el mismo movimiento con otra fecha. «candidatos» son solo apuntes de banco de la misma cuenta que
//    el banco ya no devuelve en esta descarga.
export function findMovedExisting({ fechas, absAmt, isDebit, concepto, candidatos, maxDias = MAX_DIAS }) {
    if (!concepto) return null;
    const tipo = isDebit ? 'EXPENSE' : 'INCOME';
    return mejor(candidatos.filter(t => t.type === tipo && mismoImporte(t, absAmt) && cleanText(t.description) === concepto && distancia(fechas, t) <= maxDias), fechas);
}

// 2a) Traspaso ya registrado (a mano o por la sincronización) que representa este lado del movimiento.
export function findExistingTransfer({ fechas, absAmt, isDebit, accountId, candidatos, maxDias = MAX_DIAS }) {
    return mejor(candidatos.filter(t => t.type === 'TRANSFER' && mismoImporte(t, absAmt)
        && (isDebit ? t.accountId === accountId : t.transferAccountId === accountId)
        && distancia(fechas, t) <= maxDias), fechas);
}

// 2b) El otro lado de un traspaso: apunte de banco de signo contrario en otra cuenta sincronizada, mismo importe y fecha cercana.
//     Solo si es único: con dudas no se toca nada.
export function findTransferCounterpart({ fechas, absAmt, isDebit, otrasCuentas, candidatos, maxDias = MAX_DIAS }) {
    const tipo = isDebit ? 'INCOME' : 'EXPENSE';
    const posibles = candidatos.filter(t => t.isFromBankSync && t.type === tipo && otrasCuentas.has(t.accountId) && mismoImporte(t, absAmt) && distancia(fechas, t) <= maxDias);
    return { match: posibles.length === 1 ? posibles[0] : null, ambiguo: posibles.length > 1 };
}

// Convierte un apunte de banco en el traspaso origen → destino (importe en positivo, como los traspasos creados a mano)
export function convertToTransfer(t, origenId, destinoId, categoryId = '') {
    t.type = 'TRANSFER';
    t.accountId = origenId;
    t.transferAccountId = destinoId;
    t.amount = Math.abs(Number(t.amount));
    t.categoryId = categoryId;
    t.familyId = '';
    t.isPendingCategorization = false;
    return t;
}
