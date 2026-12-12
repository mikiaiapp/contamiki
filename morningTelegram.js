// Aviso matutino de Telegram en formato breve: cabecera, tabla de ancho fijo (<pre>), una línea de resumen y una leyenda al pie.
// Función pura (sin dependencias) para poder probarla con datos de prueba. El correo conserva su formato.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const dm = (iso) => { const m = String(iso || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}` : String(iso || '').slice(0, 5); };
const num = (v, signo) => { const n = Math.abs(Number(v) || 0).toFixed(2).replace('.', ','); return (Number(v) < 0 ? '-' : (signo && Number(v) > 0 ? '+' : '')) + n; };
const corta = (s, n) => { s = String(s ?? '').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
// Quita los prefijos genéricos del concepto bancario («PAGO MOVIL EN VIVARI…» → «VIVARI…»)
const limpia = (d) => String(d ?? '').replace(/^\s*(pago m[oó]vil en|pago con tarjeta en|compra con tarjeta en|compra en|recibo|transferencia (?:de|a)|adeudo|bizum (?:de|a))\s+/i, '').replace(/[,:;]?\s*(barcelona|es|tarj\.?).*$/i, (x) => x.length > 12 ? '' : x).trim();

// Nombre corto del comercio: la primera palabra del concepto limpio (o las dos primeras si la primera es muy corta), hasta 9 caracteres
const comercio = (d) => { const w = limpia(d).split(/\s+/).filter(Boolean); let x = w[0] || ''; if (x.length < 4 && w[1]) x += ' ' + w[1]; return corta(x, 9); };

export function buildMorningTelegram({ fecha, categorizados = [], pendientes = [], traspasos = [], fechasCambiadas = [], signos = [], saldos = [], facturasEmparejadas = 0, ticketsBuzon = 0, cuentas = 0, maxFilas = 10 }) {
    const L = [`📊 <b>ContaMiki · ${esc(fecha)}</b>`, ''];
    const filas = [
        ...categorizados.map(m => ({ ...m, cat: m.catName || '' })),
        ...pendientes.map(m => ({ ...m, cat: null }))
    ].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (filas.length) {
        const t = [`${'Fecha'.padEnd(5)} ${'Concepto'.padEnd(9)} ${'€'.padStart(8)} Categoría`];
        for (const m of filas.slice(0, maxFilas)) t.push(`${dm(m.date)} ${esc(comercio(m.desc).padEnd(9))} ${num(m.amount, true).padStart(8)} ${m.cat === null ? '⚠ ¿?' : esc(corta(m.cat, 11))}`);
        L.push('<pre>' + t.join('\n') + '</pre>');
        if (filas.length > maxFilas) L.push(`… y ${filas.length - maxFilas} más en la app.`);
        L.push('');
    }
    const partes = [];
    if (categorizados.length) partes.push(`✅ ${categorizados.length} categorizado${categorizados.length > 1 ? 's' : ''} solos`);
    if (pendientes.length) partes.push(`⚠️ <b>${pendientes.length} por categorizar</b>`);
    if (traspasos.length) partes.push(`🔀 ${traspasos.length} traspaso${traspasos.length > 1 ? 's' : ''}`);
    if (facturasEmparejadas) partes.push(`📎 ${facturasEmparejadas} factura${facturasEmparejadas > 1 ? 's' : ''} emparejada${facturasEmparejadas > 1 ? 's' : ''}`);
    if (ticketsBuzon) partes.push(`⏳ ${ticketsBuzon} ticket${ticketsBuzon > 1 ? 's' : ''} esperando cargo`);
    if (!filas.length && !partes.length) partes.push('Sin movimientos nuevos');
    L.push(partes.join(' · '));
    // Saldos: una sola frase si todo cuadra; si no, una tabla con las cuentas que no cuadran
    const conSaldo = saldos.filter(s => s.bankBalance !== null && s.bankBalance !== undefined);
    const mal = conSaldo.filter(s => !s.isCuadrado);
    if (mal.length) {
        const t = [`${'Cuenta'.padEnd(10)} ${'Banco'.padStart(9)} ${'Conta'.padStart(9)} ${'Dif.'.padStart(7)}`];
        for (const s of mal) t.push(`${esc(corta(s.accountName, 10).padEnd(10))} ${num(s.bankBalance).padStart(9)} ${num(s.contaBalance).padStart(9)} ${num(s.diff, true).padStart(7)}`);
        L.push('', `⚖️ <b>${mal.length} saldo${mal.length > 1 ? 's' : ''} no cuadra${mal.length > 1 ? 'n' : ''}</b> (${conSaldo.length - mal.length}/${conSaldo.length} cuadrados):`, '<pre>' + t.join('\n') + '</pre>');
    } else if (conSaldo.length) L.push(`⚖️ Saldos cuadrados (${conSaldo.length}/${conSaldo.length}) ✅`);
    const avisos = [];
    if (fechasCambiadas.length) avisos.push(`📅 ${fechasCambiadas.length} movimiento${fechasCambiadas.length > 1 ? 's' : ''} con la fecha cambiada por el banco (sin duplicar)`);
    if (signos.length) avisos.push(`🔁 <b>${signos.length} con el signo contrario: revisar</b>`);
    if (avisos.length) L.push(...avisos);
    L.push('', `<i>${cuentas} cuenta${cuentas === 1 ? '' : 's'} sincronizada${cuentas === 1 ? '' : 's'} · detalle en la app</i>`);
    return L.join('\n');
}
