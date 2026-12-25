import test from 'node:test';
import assert from 'node:assert/strict';
import { leerGasto, leerGastos, esMismo, yaEstan, fijosQueTocan, fijosPrevistos, ponerFijos, borrarDe, consejos } from '../cuentas.js';
const H = '2026-12-23'; // miércoles
const g = (s, e, prev) => { const r = leerGasto(s, H, prev); for (const k in e) assert.equal(r?.[k], e[k], `${s} → ${k}`); };

test('gastos escritos', () => {
  g('Mercadona 45,30 ayer', { producto: 'Mercadona', total: 45.3, fecha: '2026-12-22', categoria: 'Alimentación' });
  g('2 cafés 3,60', { producto: '2 cafés', total: 3.6, fecha: H, categoria: 'Restaurantes' });
  g('alquiler 1.200€', { total: 1200, categoria: 'Vivienda' });
  g('12/11 zapatillas 59.95', { producto: 'Zapatillas', total: 59.95, fecha: '2026-11-12', categoria: 'Ropa y calzado' });
  g('cena 45 el lunes', { producto: 'Cena', total: 45, fecha: '2026-12-21' });
  g('30/12 cine 9', { fecha: '2025-12-30', total: 9, producto: 'Cine' });
  g('3 de diciembre dentista 60 euros', { fecha: '2026-12-03', total: 60, producto: 'Dentista', categoria: 'Farmacia y salud' });
  g('iPhone 15 900', { total: 900, producto: 'IPhone 15' });
  g('gasté 20 en gasolina', { total: 20, producto: 'Gasolina', categoria: 'Gasolina' });
  g('cosas de Pepe 5', { categoria: 'Otros' });
  g('cosas de Pepe 5', { categoria: 'Ocio y viajes' }, [{ producto: 'Cosas de Pepe', categoria: 'Ocio y viajes' }]);
  g('15', { producto: 'Gasto', total: 15 });
  assert.equal(leerGasto('comprar pan', H), null);
});
test('varios de una vez', () => {
  assert.equal(leerGastos('café 1,80, pan 2\nbus 1,50', H).gastos.length, 3);
  assert.deepEqual(leerGastos('café 1,80\nhola', H).sin, ['hola']);
  assert.equal(leerGastos('Pan, leche y huevos 12,40', H).gastos.length, 1);
});
test('repetidos: cada uno tapa a uno', () => {
  const a = { producto: 'Mercadona', tienda: '', categoria: 'Alimentación', total: 45.3, fecha: '2026-12-20' };
  assert.ok(esMismo(a, { ...a, producto: 'Compra semanal', tienda: 'Mercadona', fecha: '2026-12-21' }));
  assert.ok(!esMismo(a, { ...a, fecha: '2026-12-15' }));
  assert.ok(!esMismo(a, { ...a, total: 45 }));
  assert.deepEqual(yaEstan([a, a], [a]).map(Boolean), [true, false]);
});
test('gastos fijos: uno al mes, sin repetir los borrados', () => {
  const t = { id: 'a', producto: 'Alquiler', categoria: 'Vivienda', total: 700, fecha: '2026-08-31', fijo: true, fijoDesde: '2026-08', archivos: [{ id: 1 }] };
  assert.deepEqual(fijosQueTocan([t], ['a-2026-10'], H).map(x => x.fecha), ['2026-09-30', '2026-11-30']);
  assert.deepEqual(fijosQueTocan([t], [], H)[0].archivos, []);
  assert.deepEqual(fijosPrevistos([t], [], H).map(x => [x.fecha, x.total]), [['2026-12-31', 700]]);
  assert.deepEqual(fijosPrevistos([t], ['a-2026-12'], H), []);
});
test('consejos', () => {
  const T = []; for (const m of ['10', '11']) for (const d of ['03', '05', '09']) T.push({ producto: 'Bar', categoria: 'Restaurantes', total: 10, fecha: `2026-${m}-${d}` });
  for (let d = 1; d < 9; d++) T.push({ producto: 'Bar', categoria: 'Restaurantes', total: 10, fecha: `2026-12-0${d}` });
  const c = consejos(T, '2026-12', H);
  assert.match(c[0].txt, /50\s€ más de lo habitual/); assert.match(c[1].txt, /8 gastos pequeños suman 80/);
  assert.deepEqual(consejos([], '2026-12', H), []);
  assert.deepEqual(consejos([...T, { producto: 'Alquiler', categoria: 'Vivienda', total: 700, fecha: '2026-12-01' }], '2026-12', H).map(x => x.cat).includes('Vivienda'), false);
});

const G = (id, producto, categoria, total, fecha, o) => ({ id, producto, categoria, total, fecha, moneda: 'EUR', archivos: [], ...o });
const pon = (x, nuevos, hoy = H, k = 'tickets') => { const antes = new Set([...x.tickets, ...x.movs].map(t => t.id)); x[k].push(...nuevos); ponerFijos(x, antes, hoy); x[k].push(...fijosQueTocan(x[k], x.saltados, hoy)); return x; };
const base = () => ({ ajustes: { fijosAuto: 1 }, tickets: [], movs: [], saltados: [] });
const ver = (x, k = 'tickets') => x[k].map(t => `${t.fecha} ${t.total}${t.fijo ? ' F' : ''}`).sort();
test('lo de cada mes se repite solo', () => {
  const x = pon(base(), [G('a', 'Netflix', 'Suscripciones', 13, '2026-12-05'), G('b', 'Mercadona', 'Alimentación', 40, '2026-12-05'), G('c', 'Seguro coche', 'Seguros e impuestos', 300, '2026-12-05')]);
  assert.deepEqual(x.tickets.filter(t => t.fijo).map(t => t.id), ['a']);
  pon(x, [{ id: 'm', clase: 'inversion', concepto: 'Fondo', total: 100, fecha: '2026-12-02' }, { id: 'n', clase: 'ahorro', concepto: 'Hucha', total: 50, fecha: '2026-12-02' }], H, 'movs');
  assert.deepEqual(fijosQueTocan(x.movs, x.saltados, '2027-01-10').map(m => [m.concepto, m.fecha]), [['Fondo', '2027-01-02']]);
  assert.deepEqual(fijosQueTocan(x.tickets, x.saltados, '2027-02-10').map(m => m.fecha), ['2027-01-05', '2027-02-05']);
});
test('el recibo real ocupa el sitio del apuntado solo', () => {
  const x = pon(base(), [G('a', 'Luz', 'Suministros y recibos', 45.3, '2026-12-05')]);
  pon(x, [], '2027-01-10'); assert.deepEqual(ver(x), ['2026-12-05 45.3 F', '2027-01-05 45.3']);
  pon(x, [G('r', 'RECIBO IBERDROLA CLIENTES', 'Suministros y recibos', 52.1, '2027-01-09', { origen: 'banco' })], '2027-01-10');
  assert.deepEqual(ver(x), ['2026-12-05 45.3 F', '2027-01-09 52.1']);
  pon(x, [], '2027-02-10'); assert.deepEqual(ver(x).at(-1), '2027-02-05 52.1');
  // Llega antes de que toque: tampoco se duplica.
  pon(x, [G('s', 'Luz', 'Suministros y recibos', 60, '2027-03-02')], '2027-03-03'); pon(x, [], '2027-03-20');
  assert.equal(x.tickets.filter(t => t.fecha.startsWith('2027-03')).length, 1);
});
test('un extracto de varios meses no crea series repetidas, y cada suscripción va aparte', () => {
  const x = pon(base(), ['10', '11', '12'].flatMap(m => [G('n' + m, 'Netflix', 'Suscripciones', 13, `2026-${m}-05`), G('s' + m, 'Spotify', 'Suscripciones', 12, `2026-${m}-07`)]));
  assert.deepEqual(x.tickets.filter(t => t.fijo).map(t => t.id).sort(), ['n12', 's12']); assert.equal(x.tickets.length, 6);
  const viejo = pon(base(), [G('v', 'Netflix', 'Suscripciones', 13, '2026-03-05')]); assert.ok(!viejo.tickets[0].fijo);
});
test('si lo quitas no vuelve, y al borrar el primero la serie sigue', () => {
  const x = pon(base(), [G('a', 'Netflix', 'Suscripciones', 13, '2026-12-05', { fijo: false, noFijo: true })]);
  pon(x, [G('b', 'Netflix', 'Suscripciones', 13, '2027-01-05')], '2027-01-10'); assert.ok(!x.tickets.some(t => t.fijo));
  const y = pon(base(), [G('a', 'Netflix', 'Suscripciones', 13, '2026-12-05')]); pon(y, [], '2027-02-10');
  y.tickets = borrarDe(y.tickets, 'a'); pon(y, [], '2027-03-10'); assert.deepEqual(ver(y), ['2027-01-05 13', '2027-02-05 13 F', '2027-03-05 13']);
});
test('lo que ya tenías se marca una vez', () => {
  const x = { ajustes: { ingreso: 1 }, tickets: [G('a', 'Alquiler', 'Vivienda', 700, '2026-11-03'), G('b', 'Alquiler', 'Vivienda', 700, '2026-12-03'), G('c', 'Gimnasio', 'Deporte', 30, '2026-12-03')], movs: [] };
  ponerFijos(x, new Set(['a', 'b', 'c']), H); assert.deepEqual(x.tickets.filter(t => t.fijo).map(t => t.id), ['b']); assert.equal(x.tickets.length, 3); assert.deepEqual(x.ajustes, { ingreso: 1, fijosAuto: 1 });
});
