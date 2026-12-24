// Entiende el extracto de un banco (tabla de Excel o CSV, o líneas de un PDF). Todo ocurre en el dispositivo. Sin dependencias.
import { norm } from './leer.js';
import { categoria } from './cuentas.js';

const p2 = n => String(n).padStart(2, '0'), MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const pon = (y, m, d) => { y = +y < 100 ? 2000 + +y : +y; const f = new Date(y, m - 1, +d); return y > 1999 && y < 2100 && f.getMonth() === m - 1 && f.getDate() === +d ? `${y}-${p2(m)}-${p2(d)}` : ''; };
/** Fecha de una celda: texto español, ISO o número de serie de Excel. */
export function fechaCelda(v) {
  if (typeof v === 'number') { if (v < 36526 || v > 73050) return ''; const d = new Date(Math.round((Math.floor(v) - 25569) * 864e5)); return pon(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
  const s = norm(v); let m;
  if ((m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/.exec(s))) return pon(m[1], +m[2], m[3]);
  if ((m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})(?!\d)/.exec(s))) return pon(m[3], +m[2], m[1]);
  if ((m = /^(\d{1,2})[ \-\/](?:de )?(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z]*\.?[ \-\/](?:de )?(\d{4}|\d{2})(?!\d)/.exec(s))) return pon(m[3], MES.indexOf(m[2]) + 1, m[1]);
  return '';
}
/** Importe de una celda, con coma o punto decimal y el signo delante o detrás. */
export function importeCelda(v) {
  if (typeof v === 'number') return Math.round(v * 100) / 100;
  let s = String(v ?? '').replace(/[−–]/g, '-').replace(/€|eur(os)?|\s|'/gi, '');
  if (!/^[+-]?\d[\d.,]*-?$|^[+-]?[.,]\d+$|^\(\d[\d.,]*\)$/.test(s)) return null;
  const neg = /^-|-$|^\(/.test(s); s = s.replace(/[-+()]/g, '');
  const c = s.lastIndexOf(','), p = s.lastIndexOf('.'), i = Math.max(c, p);
  // El último separador es el decimal, salvo que deje justo tres cifras detrás («1.234»).
  if (i >= 0) { const dec = s.slice(i + 1), solo = c < 0 || p < 0; s = solo && dec.length === 3 ? s.replace(/[.,]/g, '') : s.slice(0, i).replace(/[.,]/g, '') + '.' + dec; }
  const n = parseFloat(s); return isFinite(n) ? Math.round((neg ? -n : n) * 100) / 100 : null;
}
/** «COMPRA TARJ. 5402XXXXXXXX1234 MERCADONA» → «Mercadona». */
export function limpiaConcepto(s) {
  let t = ' ' + String(s ?? '').replace(/\s+/g, ' ') + ' ';
  t = t.replace(/[\dx*]*[x*]{3,}[\dx*]*/gi, ' ').replace(/\b\d{1,2}[\/.\-]\d{1,2}([\/.\-]\d{2,4})?\b/g, ' ').replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ' ').replace(/\b[A-Z]{2}\d{2}[ \dA-Z]{12,}\b/g, ' ').replace(/\b\d{6,}\b/g, ' ');
  for (let a; a !== t;) { a = t; t = t.replace(/^[\s,.:;\-\/|*]*(compra(s)?|pago(s)?|operaci[oó]n|cargo|adeudo|(con |en )?tarj(eta)?\b\.?|contactless|m[oó]vil|apple pay|google pay|internet|online|comercio|tpv|recibo|sepa|domiciliaci[oó]n|de|del|en|con|a favor de|n[ºo°]\.?|num\.?)(?=[\s,.:;\-\/|*])/i, ' '); }
  t = t.replace(/[\s,.:;\-\/|*]+$/, '').replace(/^[\s,.:;\-\/|*]+/, '').replace(/\s+/g, ' ');
  if (!t) return norm(s).includes('recibo') ? 'Recibo' : 'Pago con tarjeta';
  if (t === t.toUpperCase()) t = t.toLowerCase();
  return (t[0].toUpperCase() + t.slice(1)).slice(0, 80);
}
/** Movimientos que no son un gasto nuevo: se enseñan sin marcar y con el motivo. */
function motivo(c) {
  if (/cajero|reintegro|disposicion|retirada (de )?efectivo|sacar dinero/.test(c)) return 'Sacaste efectivo. Apunta en qué lo gastas, no esto.';
  if (/traspaso|entre (mis|tus) cuentas/.test(c)) return 'Es dinero que mueves entre tus cuentas.';
  if (/liquidacion.{0,15}tarj|(pago|cargo|recibo|adeudo) (mensual )?(de )?(la |su )?tarjeta (de )?credito|extracto tarjeta/.test(c)) return 'Es el recibo de la tarjeta: cuenta otra vez lo ya comprado.';
  return '';
}
const mov = (fecha, concepto, imp, hoy, previos) => {
  const producto = limpiaConcepto(concepto), c = categoria(producto, previos), n = norm(concepto);
  const clase = imp > 0 ? 'ingreso' : /hucha|cuenta (de )?ahorro/.test(n) ? 'ahorro' : /plan(es)? de pensiones|fondos? (de inversion|indexado)|broker|trade republic|myinvestor|indexa capital|degiro/.test(n) ? 'inversion' : '';
  const m = imp > 0 ? (/traspaso|entre (mis|tus) cuentas|hucha|cuenta (de )?ahorro/.test(n) ? 'Es dinero que mueves entre tus cuentas.' : '') : clase ? '' : motivo(n);
  // Si se reconoce la tienda, basta su nombre: «Mercadona alcala henares» es «Mercadona».
  return { producto: c.tienda || producto, tienda: c.tienda || '', categoria: c.cat, fecha, total: Math.abs(imp), ingreso: imp > 0, clase, motivo: m };
};

/** filas: lista de listas de celdas. Devuelve los movimientos, o [] si no encuentra las columnas. */
export function leerExtracto(filas, hoy, previos = []) {
  const N = filas.map(f => f.map(c => typeof c === 'string' ? norm(c) : c)), es = (c, re) => typeof c === 'string' && c.length < 45 && re.test(c);
  const FE = /fecha|^f\. ?(oper|valor)|^date|completed|started/, IM = /^importe|^cantidad|^monto|^amount|importe (eur|\(|de la op|mov)/, CA = /^cargos?\b|^debe\b|^gastos?\b|^adeudos?\b|^salidas?\b/, AB = /^abonos?\b|^haber\b|^ingresos?\b|^entradas?\b/;
  const h = N.findIndex(f => f.some(c => es(c, FE)) && f.some(c => es(c, IM) || es(c, CA)));
  let cf = -1, ci = -1, cc = -1, ca = -1, ct = [], desde = 0;
  if (h >= 0) {
    const f = N[h]; desde = h + 1;
    cf = f.findIndex(c => es(c, FE) && !/valor/.test(c)); if (cf < 0) cf = f.findIndex(c => es(c, FE));
    ci = f.findIndex(c => es(c, IM)); cc = f.findIndex(c => es(c, CA)); ca = f.findIndex(c => es(c, AB));
    ct = f.map((c, i) => [c, i]).filter(([c]) => es(c, /concepto|descripcion|description|detalle|comercio|establecimiento|beneficiario|payee|^movimiento|partner name|observaciones/)).map(x => x[1]);
  } else {
    // Sin cabecera: la primera columna de fechas, la primera de importes y la de textos más largos.
    const m = N.filter(f => f.some(c => fechaCelda(c))), nc = Math.max(0, ...m.map(f => f.length)), cuenta = fn => Array.from({ length: nc }, (_, i) => m.filter(f => fn(f[i])).length);
    if (m.length < 2) return [];
    cf = cuenta(c => fechaCelda(c)).findIndex(n => n > m.length * .7);
    ci = cuenta(c => c !== '' && c != null && importeCelda(c) != null && !fechaCelda(c)).findIndex((n, i) => i !== cf && n > m.length * .7);
    const lar = Array.from({ length: nc }, (_, i) => i === cf || i === ci ? 0 : m.reduce((s, f) => s + (typeof f[i] === 'string' && !fechaCelda(f[i]) && importeCelda(f[i]) == null ? f[i].length : 0), 0));
    ct = [lar.indexOf(Math.max(...lar))];
  }
  if (cf < 0 || ci < 0 && cc < 0) return [];
  const out = [];
  for (const f of filas.slice(desde)) {
    const fecha = fechaCelda(f[cf]); if (!fecha || fecha > hoy) continue;
    let imp = ci >= 0 ? importeCelda(f[ci]) : null;
    if (!imp && cc >= 0) { const g = importeCelda(f[cc]), a = ca >= 0 ? importeCelda(f[ca]) : null; imp = g ? -Math.abs(g) : a ? Math.abs(a) : null; }
    if (!imp) continue;
    const t = [...new Set(ct.map(i => String(f[i] ?? '').trim()).filter(Boolean))];
    out.push({ fecha, imp, t: t.sort((a, b) => (categoria(limpiaConcepto(b)).seguro - categoria(limpiaConcepto(a)).seguro))[0] || '', todo: t.join(' ') });
  }
  // Los extractos de tarjeta ponen las compras en positivo.
  const sinSigno = ci >= 0 && out.length && out.every(x => x.imp > 0) && !out.some(x => /nomina|transferencia recibida|abono/.test(norm(x.todo)));
  return out.map(x => { const r = mov(x.fecha, x.t, sinSigno ? -x.imp : x.imp, hoy, previos); if (!r.clase) r.motivo ||= motivo(norm(x.todo)); return r; });
}

/** Líneas de texto de un PDF: fecha al principio, concepto, importe y a veces saldo. */
export function leerLineas(lineas, hoy, previos = []) {
  const out = [], IMP = /(?<![\d.,])[+\-−]?\s?\d{1,3}(?:\.\d{3})*,\d{2}(?:\s?-)?(?![\d,])/g, FE = /^\s*(\d{1,2}[\/.\-]\d{1,2}[\/.\-](?:\d{4}|\d{2})|\d{1,2} (?:de )?(?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z]*\.? (?:de )?\d{4})(?=\s)/i;
  for (const l of lineas) {
    const m = FE.exec(l), v = [...l.matchAll(IMP)]; if (!m || !v.length) continue;
    const fecha = fechaCelda(m[1]), imp = importeCelda(v[0][0]); if (!fecha || fecha > hoy || !imp) continue;
    let t = l.slice(m[0].length, v[0].index).trim(); while (FE.test(t + ' ')) t = (t + ' ').replace(FE, '').trim();
    out.push({ fecha, imp, t, saldo: v[1] ? importeCelda(v[1][0]) : null });
  }
  // Sin signos, el saldo dice si entró o salió dinero (en orden de fechas normal o al revés).
  const signo = out.some(x => x.imp < 0);
  if (!signo) for (let i = 0; i < out.length; i++) {
    const x = out[i], a = out[i - 1], d = out[i + 1], ig = (p, q) => p != null && q != null && Math.abs(p - q) < .006;
    const sube = a && ig(a.saldo + x.imp, x.saldo) || d && ig(d.saldo + x.imp, x.saldo);
    x.s = sube ? x.imp : -x.imp;
  }
  return out.map(x => mov(x.fecha, x.t, signo ? x.imp : x.s, hoy, previos));
}

export function leerCsv(texto) {
  const t = texto.replace(/^\ufeff/, ''), lin = t.split(/\r?\n/).slice(0, 40), n = c => Math.max(0, ...lin.map(l => l.replace(/"[^"]*"/g, '').split(c).length));
  const sep = [';', '\t', ',', '|'].map(c => [c, n(c)]).sort((a, b) => b[1] - a[1]); const s = n(';') >= 3 ? ';' : sep[0][0];
  const out = [[]]; let c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const k = t[i];
    if (q) { if (k === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += k; }
    else if (k === '"' && !c.trim()) { q = true; c = ''; } else if (k === s) { out.at(-1).push(c.trim()); c = ''; }
    else if (k === '\n') { out.at(-1).push(c.trim()); c = ''; out.push([]); } else if (k !== '\r') c += k;
  }
  out.at(-1).push(c.trim()); return out;
}
