import test from 'node:test';
import assert from 'node:assert/strict';
import { presupuesto, claseDe, yaMovs, esFijo, deBloque, trozos } from '../cuentas.js';
test('panel del cuaderno', () => {
  const T = [['Vivienda', 700], ['Ropa y calzado', 60], ['Otros', 30, 'fijo'], ['Suministros y recibos', 50, 'variable']].map(([categoria, total, bloque]) => ({ producto: 'x', categoria, total, fecha: '2026-12-02', ...(bloque ? { bloque } : {}) }));
  const M = [['ingreso', 1800], ['ahorro', 200], ['inversion', 100], ['ingreso', 999, '2026-11-01']].map(([clase, total, fecha = '2026-12-01']) => ({ clase, total, fecha }));
  const P = presupuesto(T, M, '2026-12', 5000);
  assert.deepEqual(P.total, { ingreso: 1800, fijo: 730, variable: 110, ahorro: 200, inversion: 100 }); assert.equal(P.resta, 660); assert.equal(P.previsto, false);
  const Q = presupuesto(T, [], '2026-12', 1000); assert.equal(Q.previsto, true); assert.equal(Q.resta, 160);
  assert.equal(presupuesto([], [], '2026-12').hay, false); assert.equal(esFijo({ categoria: 'Otros', de: 'a' }), true);
});
test('tipo escrito y repetidos', () => {
  assert.deepEqual(['Nómina', 'Ahorro vacaciones', 'Inversión fondo', 'Mercadona', 'Fondo de armario'].map(claseDe), ['ingreso', 'ahorro', 'inversion', '', '']);
  const g = [{ clase: 'ingreso', total: 10, fecha: '2026-12-01' }], n = { clase: 'ingreso', total: 10, fecha: '2026-12-03' };
  assert.deepEqual(yaMovs([n, n, { ...n, clase: 'ahorro' }, { fecha: '2026-12-01' }], g).map(Boolean), [true, false, false, false]);
});
test('cuadros del cuaderno', () => {
  const f = (...a) => Object.values(deBloque(...a)).join('/');
  assert.deepEqual([f('INGRESOS'), f('ahorro'), f('Inversiones'), f('Gastos fijos', 'Ingreso comunidad'), f('variable'), f(null, 'Nómina'), f(null, 'Pan')], ['ingreso/', 'ahorro/', 'inversion/', '/fijo', '/variable', 'ingreso/', '/']);
});
test('círculo', () => {
  const f = (hay, ingreso, fijo, variable, ahorro = 0) => trozos({ hay, total: { ingreso, fijo, variable, ahorro, inversion: 0 } }).map(t => [t.parte, t.desde]);
  assert.deepEqual(f(true, 1000, 500, 250), [[.5, 0], [.25, .5], [0, .75], [0, .75]]);
  assert.deepEqual(f(true, 100, 150, 50)[0], [.75, 0]); assert.deepEqual(f(false, 0, 0, 2)[1], [1, 0]); assert.deepEqual(f(false, 0, 0, 0, -5)[2], [0, 0]);
});
