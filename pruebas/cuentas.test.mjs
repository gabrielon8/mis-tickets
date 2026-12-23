import test from 'node:test';
import assert from 'node:assert/strict';
import { leerGasto, leerGastos, esMismo, yaEstan, fijosQueTocan, fijosPendientes, consejos } from '../cuentas.js';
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
  assert.equal(fijosPendientes([t], H), 700);
});
test('consejos', () => {
  const T = []; for (const m of ['10', '11']) for (const d of ['03', '05', '09']) T.push({ producto: 'Bar', categoria: 'Restaurantes', total: 10, fecha: `2026-${m}-${d}` });
  for (let d = 1; d < 9; d++) T.push({ producto: 'Bar', categoria: 'Restaurantes', total: 10, fecha: `2026-12-0${d}` });
  const c = consejos(T, '2026-12', H);
  assert.match(c[0].txt, /50\s€ más de lo habitual/); assert.match(c[1].txt, /8 gastos pequeños suman 80/);
  assert.deepEqual(consejos([], '2026-12', H), []);
  assert.deepEqual(consejos([...T, { producto: 'Alquiler', categoria: 'Vivienda', total: 700, fecha: '2026-12-01' }], '2026-12', H).map(x => x.cat).includes('Vivienda'), false);
});
