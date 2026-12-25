// Cuentas de casa: entender gastos escritos, detectar repetidos, gastos fijos y consejos de ahorro. Sin dependencias.
import { CATS, norm, PROD, TIENDAS, hay } from './leer.js';

/** Palabras del día a día → categoría (posición en CATS). */
const DIARIO = [
  ['alquiler|hipoteca|comunidad|ibi', 19], ['netflix|spotify|hbo|disney|prime|icloud|youtube|dazn|movistar plus|suscripcion|google one|chatgpt|filmin', 20],
  ['peluqueria|peluquero|barberia|barbero|champu|colonia|perfume|crema|perfumeria|druni|primor|unas', 21],
  ['cafe|cafes|cafeteria|desayuno|merienda|cana|canas|cerveza|cervezas|bar|copas|tapas|cena|comida fuera|menu|restaurante|pizza|hamburguesa|kebab|sushi|glovo|just eat|uber eats|helado|vermut', 9],
  ['compra|supermercado|super|pan|panaderia|fruta|fruteria|carne|carniceria|pescado|pescaderia|leche|huevos|agua|mercado|verdura', 2],
  ['metro|bus|autobus|abono|taxi|uber|cabify|tren|parking|aparcamiento|peaje|multa|itv|taller|coche|bici|billete', 7], ['gasoil|repostar|gasofa', 8],
  ['luz|gas|internet|movil|telefono|wifi|electricidad|recibo', 15], ['seguro|impuesto|impuestos|gestoria|renta|tasas', 16],
  ['medico|dentista|medicinas|medicamentos|ibuprofeno|fisio|psicologo|optica|paracetamol', 6], ['ropa|calcetines|zapatos|falda|pijama|calzoncillos|bragas', 3],
  ['cine|teatro|concierto|entradas|museo|hotel|viaje|vuelo|avion|airbnb|booking|loteria|videojuego|juego|excursion', 12], ['regalo|regalos|juguete|juguetes|cumple|cumpleanos|flores', 13],
  ['gimnasio|gym|padel|futbol|piscina|carrera|dorsal', 10], ['libro|libros|cuadernos?|boligrafos|fotocopias|curso|academia|clases', 11], ['veterinario|perro|gato', 14],
  ['mueble|muebles|sabanas|toallas|decoracion|limpieza|detergente|bombillas?', 4], ['fontanero|electricista|cerrajero|reparacion|arreglo|tintoreria', 17], ['ferreteria|tornillos|plantas', 5],
];
const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const de = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const mas = (s, n) => { const d = de(s); d.setDate(d.getDate() + n); return iso(d); };
export const separa = (a, b) => Math.round(Math.abs(de(a) - de(b)) / 864e5);
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], SEM = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const r2 = n => Math.round(n * 100) / 100;

/** Categoría de un concepto: primero como lo guardaste otras veces; después, por palabras. */
export function categoria(texto, previos = []) {
  const t = norm(texto), ya = previos.find(p => p.categoria !== 'Otros' && norm(p.producto) === t);
  if (ya) return { cat: ya.categoria, seguro: true };
  const pr = PROD.find(p => hay(t, p[0]));
  if (pr) return { cat: CATS[pr[2]], garantia: pr[3], seguro: true };
  const di = DIARIO.find(d => hay(t, d[0])), ti = TIENDAS.find(x => hay(t, x[0]));
  if (ti && ti[2] !== 18) return { cat: CATS[ti[2]], tienda: ti[1], seguro: true };
  if (di) return { cat: CATS[di[1]], tienda: ti?.[1], seguro: true };
  return { cat: 'Otros', tienda: ti?.[1], seguro: false };
}

/** «Mercadona 45,30 ayer» → gasto. Devuelve null si no hay importe. */
export function leerGasto(linea, hoy, previos = []) {
  let s = ' ' + String(linea).replace(/\s+/g, ' ').trim() + ' ', fecha = hoy;
  const sin = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase();
  const quita = (re, fn) => { const m = re.exec(sin(s)); if (!m) return false; const f = fn(m); if (!f) return false; fecha = f; s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); return true; };
  const dia = (d, m, y) => { const a = y ? (+y < 100 ? 2000 + +y : +y) : +hoy.slice(0, 4), f = new Date(a, m - 1, +d); if (f.getMonth() !== m - 1 || f.getDate() !== +d) return ''; if (iso(f) > hoy) { if (y) return ''; f.setFullYear(a - 1); } return iso(f); };
  quita(/(?<![\d,.])(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{4}|\d{2}))?(?![\d,.]*\d)/, m => dia(m[1], +m[2], m[3]))
    || quita(/ (?:el )?(\d{1,2}) (?:de )?(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)(?:ero|rero|zo|il|o|io|osto|tiembre|ubre|iembre)?(?: (?:de |del )?(20\d\d))?(?= )/, m => dia(m[1], MES.indexOf(m[2]) + 1, m[3]))
    || quita(/ (anteayer|antes de ayer|ayer|hoy)(?= )/, m => mas(hoy, m[1] === 'hoy' ? 0 : m[1] === 'ayer' ? -1 : -2))
    || quita(/ (?:el )?(domingo|lunes|martes|miercoles|jueves|viernes|sabado)(?: pasado)?(?= )/, m => mas(hoy, -(((de(hoy).getDay() - SEM.indexOf(m[1]) + 7) % 7) || 7)));
  const N = [...s.matchAll(/(?<![\d.,\p{L}])(\d{1,3}(?:\.\d{3})+|\d+)(?:[.,'](\d{1,2}))?(?![\d.,']*\d|\p{L})\s*(€|euros?(?!\p{L})|eur(?!\p{L}))?/giu)];
  const n = N.findLast(m => m[3]) || N.findLast(m => m[2]) || N.at(-1);
  if (!n) return null;
  const total = +(n[1].replace(/\./g, '') + '.' + (n[2] || 0));
  if (!(total > 0)) return null;
  s = (s.slice(0, n.index) + ' ' + s.slice(n.index + n[0].length)).replace(/[€:;=]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s,.\-]+|[\s,.\-]+$/g, '');
  for (let a; a !== s;) { a = s; s = s.replace(/^(en|de|del|el|la|por|he gastado|gasté|gaste|pagué|pague)\s+/i, '').replace(/\s+(en|de|por|a|el)$/i, ''); }
  const producto = s ? s[0].toUpperCase() + s.slice(1, 80) : 'Gasto', c = categoria(producto, previos);
  return { producto, fecha, total, categoria: c.cat, tienda: c.tienda || '', garantia: c.garantia || 0, claro: c.seguro };
}
/** Varias líneas, «;» o comas con espacio («café 1,80, pan 2»). Devuelve también lo que no tiene importe. */
export function leerGastos(texto, hoy, previos) {
  const partes = String(texto).split(/\n|;/).flatMap(l => { const p = l.split(/,\s+/); return p.length > 1 && p.every(x => leerGasto(x, hoy)) ? p : [l]; }).map(l => l.trim()).filter(Boolean);
  const gastos = [], sin = [];
  for (const l of partes) { const g = leerGasto(l, hoy, previos); g ? gastos.push(g) : sin.push(l); }
  return { gastos, sin };
}

/**
 * ¿Es el mismo gasto? Mismo importe, como mucho 2 días de diferencia y algo en común.
 * El banco apunta con retraso y con otros nombres: hasta 5 días, y basta un importe con céntimos o que sea un gasto fijo.
 */
export function esMismo(a, b) {
  const banco = a.origen === 'banco' || b.origen === 'banco', d = separa(a.fecha, b.fecha);
  if (a.total == null || a.total !== b.total || (a.moneda || 'EUR') !== (b.moneda || 'EUR') || d > (banco ? 5 : 2)) return false;
  // Dos líneas de dos extractos: solo es la misma si coinciden el día y el nombre.
  if (a.origen === 'banco' && b.origen === 'banco') return !d && (norm(a.producto) === norm(b.producto) || a.categoria === b.categoria);
  if (banco && (a.fijo || a.de || b.fijo || b.de || d <= 3 && !Number.isInteger(a.total))) return true;
  if (a.categoria === b.categoria && a.categoria !== 'Otros') return true;
  const pal = x => norm([x.producto, x.tienda].join(' ')).split(/[^a-z0-9]+/).filter(w => w.length > 3), B = pal(b);
  return pal(a).some(w => B.includes(w));
}
/** Marca en una lista nueva los que ya existen; cada gasto guardado tapa como mucho a uno. */
export function yaEstan(nuevos, guardados) {
  const libres = [...guardados];
  return nuevos.map(n => { const c = libres.filter(g => esMismo(n, g)).sort((a, b) => separa(a.fecha, n.fecha) - separa(b.fecha, n.fecha))[0]; if (c) libres.splice(libres.indexOf(c), 1); return c || null; });
}

const enMes = (ym, dia) => { const [y, m] = ym.split('-').map(Number); return `${ym}-${p2(Math.min(dia, new Date(y, m, 0).getDate()))}`; };
const sigue = ym => { const [y, m] = ym.split('-').map(Number); return iso(new Date(y, m, 1)).slice(0, 7); };
const nombre = x => norm(x.producto || x.concepto || ''), NADA = new Set(['gasto', 'compra', 'recibo', 'vivienda', 'suscripcion', 'inversion', 'ahorro', 'ingreso']);
const HUECAS = new Set(['recibo', 'recibos', 'pago', 'compra', 'cuota', 'mensual', 'mensualidad', 'factura', 'transferencia', 'adeudo', 'domiciliacion', 'tarjeta', 'plan', 'para', 'casa', 'periodica', 'aportacion', 'inversion', 'clientes', 'espana', 'diciembre', 'noviembre', 'octubre', 'septiembre', 'agosto', 'julio', 'junio', 'mayo', 'abril', 'marzo', 'febrero', 'enero']);
/** El banco pone el nombre de la compañía donde tú pones «luz». */
const RECIBOS = [/\bluz\b|electric|iberdrola|endesa|holaluz/, /\bagua\b|canal de isabel|aqualia|aguas de/, /\bgas\b|nedgia/, /internet|wifi|\bfibra\b|\bmovil\b|telefono|vodafone|movistar|orange|digi\b|masmovil|yoigo|pepephone|lowi/, /alquiler/, /hipoteca/, /comunidad/];
/** ¿Es el recibo de otro mes de lo mismo? */
export function mismaSerie(a, b) {
  if ((a.clase || '') !== (b.clase || '')) return false;
  const na = nombre(a), nb = nombre(b), igual = na === nb && !NADA.has(na);
  if (igual || !a.clase && a.categoria !== b.categoria) return igual;
  if (!(a.total > 0 && b.total > 0) || Math.max(a.total, b.total) > 2 * Math.min(a.total, b.total)) return false;
  if (a.clase && a.total === b.total) return true;
  const A = norm([na, a.tienda].join(' ')), B = norm([nb, b.tienda].join(' ')), pal = B.split(/[^a-z0-9]+/);
  return A.split(/[^a-z0-9]+/).some(w => w.length > 3 && !/^\d+$/.test(w) && !HUECAS.has(w) && pal.includes(w)) || !a.clase && RECIBOS.some(r => r.test(A) && r.test(B));
}
const FIJAS_MES = new Set(['Vivienda', 'Suministros y recibos', 'Suscripciones']);
/** Lo que se repite cada mes sin que lo pidas. Los seguros e impuestos no: suelen ser anuales y tienen su apartado. */
export const seRepite = t => t.clase ? t.clase === 'inversion' && t.total > 0 : t.total > 0 && !t.anual && t.bloque !== 'variable' && t.categoria !== 'Seguros e impuestos' && !/\bibi\b/.test(nombre(t)) && (t.bloque === 'fijo' || FIJAS_MES.has(t.categoria));
/** Dijiste que este no se repite. */
const parado = t => !t.de && !t.fijo && (t.noFijo || t.fijo === false);

/** Uno por mes desde que se marcó. Si cambias el importe de un mes, los siguientes salen con el nuevo. El identificador sale del mes: dos móviles no lo apuntan dos veces. */
function delMesFijo(lista, saltados, hasta) {
  const ids = new Set([...lista.map(t => t.id), ...(saltados || [])]), out = [];
  for (const t of lista) {
    if (!t.fijo || !t.fijoDesde) continue;
    const serie = lista.filter(x => (x.id === t.id || x.de === t.id) && x.total > 0).sort((a, b) => a.fecha.localeCompare(b.fecha));
    for (let ym = sigue(t.fijoDesde), i = 0; i < 60; ym = sigue(ym), i++) {
      const fecha = enMes(ym, +t.fecha.slice(8)), id = `${t.id}-${ym}`;
      if (fecha > hasta) break;
      if (ids.has(id)) continue;
      const total = serie.findLast(x => x.fecha.slice(0, 7) < ym)?.total ?? t.total, n = { ...t, id, de: t.id, fecha, total, fijo: false, fijoDesde: '', origen: 'fijo', creado: fecha + 'T12:00:00.000Z' };
      out.push(t.clase ? n : { ...n, archivos: [], carpeta: '', articulos: [], numero: '', garantia: 0, devolucion: '' });
    }
  }
  return out;
}
/** Los que ya toca apuntar (gastos o movimientos). */
export const fijosQueTocan = (lista, saltados, hoy) => delMesFijo(lista, saltados, hoy);
/** Los que faltan por llegar este mes: se enseñan, pero aún no se guardan. */
export const fijosPrevistos = (lista, saltados, hoy) => delMesFijo(lista, saltados, enMes(hoy.slice(0, 7), 31)).filter(t => t.fecha > hoy).map(t => ({ ...t, previsto: true }));

/**
 * Tras guardar algo: lo nuevo que es de cada mes se marca para que se repita, y si es el recibo real
 * de un fijo que ya estaba apuntado solo, ocupa su sitio (aunque cambie el importe). Cambia x.
 */
export function ponerFijos(x, antes, hoy) {
  const mes = hoy.slice(0, 7), previo = iso(new Date(+mes.slice(0, 4), +mes.slice(5) - 2, 1)).slice(0, 7), primera = !x.ajustes?.fijosAuto;
  x.saltados = x.saltados || [];
  for (const k of ['tickets', 'movs']) {
    const nuevos = (Array.isArray(x[k]) ? x[k] : []).filter(t => t?.fecha && !t.de && !t.anual && t.origen !== 'fijo' && (primera || !antes.has(t.id))).sort((a, b) => b.fecha.localeCompare(a.fecha));
    for (const t of nuevos) {
      const ym = t.fecha.slice(0, 7), L = x[k].filter(y => y !== t && y?.fecha);
      if (t.fijo || parado(t)) continue;
      if (!(t.total > 0)) continue;
      let visto = false;
      for (const s of L.filter(y => y.fijo && mismaSerie(t, y)).sort((a, b) => Math.abs(a.total - t.total) - Math.abs(b.total - t.total))) {
        const sm = s.fecha.slice(0, 7), igual = nombre(s) === nombre(t);
        if (ym < sm) { visto = true; break; }
        if (ym === sm || L.some(y => y.de === s.id && y.origen !== 'fijo' && y.fecha.startsWith(ym))) { if (igual) { visto = true; break; } continue; }
        visto = true;
        if (antes.has(t.id)) break;
        const id = `${s.id}-${ym}`, g = L.find(y => y.id === id);
        // Con el mismo importe y fecha ya se te ha preguntado si era el mismo: si está aquí, es que no.
        if (g && (g.archivos?.length || g.notas || !t.clase && esMismo(t, g))) break;
        t.de = s.id; x.saltados.push(id); if (g) x[k] = x[k].filter(y => y !== g);
        break;
      }
      if (visto || !seRepite(t) || ym < previo || L.some(y => parado(y) && mismaSerie(t, y))) continue;
      t.fijo = true; t.fijoDesde = ym;
    }
  }
  if (primera) x.ajustes = { ...x.ajustes, fijosAuto: 1 };
}
/** Al borrar el primero de una serie, los siguientes meses siguen: hereda el último. */
export function borrarDe(lista, id) {
  const t = lista.find(y => y.id === id), l = lista.filter(y => y.id !== id), h = t?.fijo && l.filter(y => y.de === id).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  if (h) { delete h.de; h.fijo = true; h.fijoDesde = h.fecha.slice(0, 7); for (const y of l) if (y.de === id) y.de = h.id; }
  return l;
}

/** Lo que no es un gasto, si la frase lo deja claro: «nómina 1800», «ahorro 100», «inversión 50». */
export function claseDe(texto) {
  const s = norm(texto);
  return /^(nomina|sueldo|ingresos?|cobro|cobrado|paga extra|me han (pagado|dado))\b/.test(s) ? 'ingreso' : /^(ahorros?|ahorrado|hucha)\b/.test(s) ? 'ahorro' : /^(inversion(es)?|invertido|plan de pensiones|fondo (indexado|de inversion))\b/.test(s) ? 'inversion' : '';
}
/** El cuadro del cuaderno del que sale un apunte, lo diga como lo diga la IA («INGRESOS», «Gastos fijos»…). */
export function deBloque(bloque, concepto) {
  const b = norm(bloque || ''), clase = /ingreso/.test(b) ? 'ingreso' : /ahorro/.test(b) ? 'ahorro' : /inversion/.test(b) ? 'inversion' : '';
  const g = /fijo/.test(b) ? 'fijo' : /variable/.test(b) ? 'variable' : '';
  return { clase: clase || (g ? '' : claseDe(concepto || '')), bloque: g };
}
const FIJAS = new Set(['Vivienda', 'Suministros y recibos', 'Suscripciones', 'Seguros e impuestos']);
/** Fijo o variable: manda dónde lo apuntó en el cuaderno; si no, que se repita; si no, la categoría. */
export const esFijo = t => t.bloque ? t.bloque === 'fijo' : !!(t.fijo || t.de || FIJAS.has(t.categoria));
/** El panel del cuaderno: ingresos, fijos, variables, ahorros, inversiones y lo que resta. */
export function presupuesto(T, movs, ym, plan = 0, anuales = []) {
  // Un recibo anual ya pagado no cuenta aquí: sale de lo que se ha ido apartando cada mes.
  const g = delMes(T, ym).filter(t => !t.anual), de = c => movs.filter(m => m.clase === c && m.fecha.startsWith(ym)), sum = l => r2(l.reduce((s, x) => s + (x.total || 0), 0));
  const b = { ingreso: de('ingreso'), fijo: g.filter(esFijo), variable: g.filter(t => !esFijo(t)), ahorro: de('ahorro'), inversion: de('inversion'), anual: anuales.filter(a => !(a.desde > ym)).map(a => ({ ...a, total: a.importe / a.cada })) };
  const total = Object.fromEntries(Object.entries(b).map(([k, l]) => [k, sum(l)])), previsto = !b.ingreso.length && plan > 0;
  if (previsto) total.ingreso = plan;
  return { listas: b, total, previsto, hay: total.ingreso > 0, resta: r2(total.ingreso - total.fijo - total.variable - total.ahorro - total.inversion - total.anual) };
}
const meses = (a, b) => { const [y, m] = a.split('-').map(Number), [z, n] = b.split('-').map(Number); return (z - y) * 12 + n - m; };
/** Lo que ya debería estar guardado para un gasto anual: todo el mes en que se paga, y menos cuanto más falta. */
export const guardado = (a, hoy) => r2(a.importe * Math.min(1, Math.max(0, 1 - meses(hoy, a.proximo) / a.cada)));
/** El gasto que parece ser el pago de un recibo anual: mismo importe y a 40 días como mucho. */
export const pagoDe = (a, T) => T.filter(t => !t.anual && t.total === a.importe && separa(t.fecha, a.proximo) <= 40).sort((x, y) => separa(x.fecha, a.proximo) - separa(y.fecha, a.proximo))[0] || null;
/** Categoría de un gasto anual: el seguro del coche es un seguro, no «coche». */
export const catAnual = nombre => /seguro|impuesto|ibi\b|numerito/.test(norm(nombre)) ? 'Seguros e impuestos' : categoria(nombre, []).cat;

/**
 * Trozos del círculo, de 0 a 1. La vuelta entera es lo que se gana; si se gasta más, o no hay ingreso, es la suma de todo.
 * Lo que se ha sacado de ahorros (negativo) no ocupa sitio.
 */
export function trozos(P) {
  const k = ['fijo', 'variable', 'ahorro', 'inversion', 'anual'], v = k.map(c => Math.max(0, P.total[c] || 0)), suma = v.reduce((a, b) => a + b, 0), todo = Math.max(P.hay ? P.total.ingreso : 0, suma);
  let desde = 0; return k.map((clase, i) => { const parte = todo ? v[i] / todo : 0, t = { clase, parte, desde }; desde += parte; return t; });
}
/** Ingresos, ahorros e inversiones que ya están: mismo tipo e importe, a 5 días como mucho. */
export function yaMovs(nuevos, guardados) {
  const libres = [...guardados];
  return nuevos.map(n => { const i = libres.findIndex(g => g.clase === n.clase && g.total === n.total && separa(g.fecha, n.fecha) <= 5); return i < 0 ? null : libres.splice(i, 1)[0]; });
}

/** Cómo van los límites del mes, los más apurados primero. */
export function limites(T, lim, ym) {
  const c = porCategoria(delMes(T, ym));
  return Object.entries(lim || {}).filter(x => x[1] > 0).map(([cat, max]) => ({ cat, max, van: c[cat] || 0, parte: (c[cat] || 0) / max })).sort((a, b) => b.parte - a.parte);
}
/** Lo que hay que apartar cada mes para llegar a una meta a tiempo (null si no tiene fecha o ya está). */
export function alMes(meta, hoy) {
  const falta = meta.objetivo - meta.llevas; if (falta <= 0 || !meta.fecha || meta.fecha <= hoy) return null;
  const [y, m] = hoy.split('-').map(Number), [a, b] = meta.fecha.split('-').map(Number);
  return r2(falta / Math.max(1, (a - y) * 12 + b - m));
}

const eur = n => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const NECESARIO = new Set(['Alimentación', 'Farmacia y salud', 'Vivienda', 'Suministros y recibos', 'Seguros e impuestos', 'Gasolina', 'Coche y transporte', 'Reparaciones y servicios', 'Electrodomésticos', 'Otros']);
export const porCategoria = l => { const o = {}; for (const t of l) o[t.categoria] = r2((o[t.categoria] || 0) + t.total); return o; };
/** Gastos en euros de un mes; con «hasta», solo hasta ese día (para comparar meses a medias). */
export const delMes = (T, ym, hasta = 31) => T.filter(t => t.total != null && (t.moneda || 'EUR') === 'EUR' && t.fecha.startsWith(ym) && +t.fecha.slice(8) <= hasta);
/** Media por categoría de los (hasta 3) meses anteriores con gastos, al mismo día del mes. */
export function habitual(T, ym, hoy) {
  const hasta = hoy.startsWith(ym) ? +hoy.slice(8) : 31, meses = [];
  let [y, m] = ym.split('-').map(Number);
  for (let i = 0; i < 3; i++) { if (!--m) { m = 12; y--; } const k = `${y}-${p2(m)}`; if (delMes(T, k).length >= 3) meses.push(porCategoria(delMes(T, k, hasta))); }
  if (!meses.length) return null;
  const o = {}; for (const x of meses) for (const c in x) o[c] = (o[c] || 0) + x[c] / meses.length;
  return o;
}
/** Consejos sacados solo de los números, del más al menos importante (máximo 4). */
export function consejos(T, ym, hoy) {
  const l = delMes(T, ym), c = porCategoria(l), h = habitual(T, ym, hoy), tot = l.reduce((s, t) => s + t.total, 0), out = [], ahora = hoy.startsWith(ym);
  if (h) for (const k in c) { const d = c[k] - h[k]; if (h[k] && k !== 'Vivienda' && k !== 'Suscripciones' && d >= 15 && c[k] > h[k] * 1.2) out.push({ peso: d, cat: k, txt: `${eur(d)} más de lo habitual${ahora ? ' a estas alturas del mes' : ''}. Lo normal son ${eur(h[k])} y este mes son ${eur(c[k])}.` }); }
  const mini = {}; for (const t of l) if (t.total <= 10 && !NECESARIO.has(t.categoria) && t.categoria !== 'Suscripciones') (mini[t.categoria] ??= []).push(t.total);
  for (const k in mini) if (mini[k].length >= 5) { const s = mini[k].reduce((a, b) => a + b, 0); out.push({ peso: s / 2, cat: k, txt: `${mini[k].length} gastos pequeños suman ${eur(s)}. Con la mitad ahorrarías unos ${eur(s / 2)} al mes.` }); }
  const sus = l.filter(t => t.categoria === 'Suscripciones'), ss = sus.reduce((s, t) => s + t.total, 0);
  if (sus.length) out.push({ peso: ss / 2, cat: 'Suscripciones', txt: `${sus.length === 1 ? 'Una suscripción' : sus.length + ' suscripciones'} por ${eur(ss)}. Si son mensuales, son ${eur(ss * 12)} al año. ¿La${sus.length > 1 ? 's' : ''} usas?` });
  const top = Object.entries(c).filter(x => !NECESARIO.has(x[0]) && x[0] !== 'Suscripciones').sort((a, b) => b[1] - a[1])[0];
  if (top && l.length >= 5 && top[1] >= 30 && top[1] / tot >= .1 && !out.some(o => o.cat === top[0])) out.push({ peso: top[1] * .2, cat: top[0], txt: `Es donde más gastas de lo que no es imprescindible: ${eur(top[1])}. Bajar un 20 % son ${eur(top[1] * .2)}.` });
  return out.sort((a, b) => b.peso - a.peso).slice(0, 4);
}
