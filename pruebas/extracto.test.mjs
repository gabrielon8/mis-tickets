import test from 'node:test';
import assert from 'node:assert/strict';
import { leerExtracto, leerLineas, leerCsv, importeCelda, fechaCelda, limpiaConcepto } from '../extracto.js';
import { yaEstan, limites, alMes } from '../cuentas.js';
const H = '2026-12-23', corto = l => l.map(x => [x.fecha, x.producto, x.total, x.categoria, x.ingreso ? 'ingreso' : x.motivo ? 'no' : ''].join('|'));

test('importes y fechas de celda', () => {
  for (const [a, b] of [['-1.234,56', -1234.56], ['-1,234.56', -1234.56], ['45,3', 45.3], ['12.99', 12.99], ['1.234', 1234], ['45,30-', -45.3], ['−3,00 €', -3], ['+10', 10], ['', null], ['hola', null], [-4.5, -4.5], ['12/12/2026', null]]) assert.equal(importeCelda(a), b, String(a));
  for (const [a, b] of [['05/12/2026', '2026-12-05'], ['5-12-26', '2026-12-05'], ['2026-12-05 10:22:01', '2026-12-05'], ['5 dic 2026', '2026-12-05'], [46361, '2026-12-05'], ['31/02/2026', ''], [45.3, '']]) assert.equal(fechaCelda(a), b, String(a));
});
test('conceptos', () => {
  for (const [a, b] of [['COMPRA TARJ. 5402XXXXXXXX1234 BAR PACO', 'Bar paco'], ['Pago móvil en FARMACIA LOPEZ', 'FARMACIA LOPEZ'.toLowerCase().replace('f', 'F')], ['RECIBO IBERDROLA CLIENTES 123456789', 'Iberdrola clientes'], ['COMPRA', 'Pago con tarjeta']]) assert.equal(limpiaConcepto(a), b);
});
test('banco con cabecera, importe con signo y saldo', () => {
  const f = leerCsv('Cuenta;ES12 3456\n\nF. Operación;F. Valor;Concepto;Importe;Saldo\n05/12/2026;06/12/2026;COMPRA TARJ. 5402XXXXXXXX1234 MERCADONA ALCALA;-45,30;1.200,00\n04/12/2026;04/12/2026;NOMINA EMPRESA;1.800,00;1.245,30\n03/12/2026;03/12/2026;REINTEGRO CAJERO 4B;-50,00;-554,70\n02/12/2026;02/12/2026;"TRASPASO A CUENTA AHORRO; JUAN";-200,00;1\n');
  assert.deepEqual(corto(leerExtracto(f, H)), ['2026-12-05|Mercadona|45.3|Alimentación|', '2026-12-04|Nomina empresa|1800|Otros|ingreso', '2026-12-03|Reintegro cajero 4b|50|Otros|no', '2026-12-02|Traspaso a cuenta ahorro; juan|200|Otros|']);
  assert.deepEqual(leerExtracto(f, H).map(x => x.clase), ['', 'ingreso', '', 'ahorro']);
});
test('cargo y abono en columnas, fechas de Excel', () => {
  assert.deepEqual(corto(leerExtracto([['Fecha', 'Descripción', 'Cargo', 'Abono'], [46361, 'NETFLIX.COM', 12.99, ''], [46361, 'BIZUM DE ANA', '', 10]], H)), ['2026-12-05|Netflix.com|12.99|Suscripciones|', '2026-12-05|Bizum de ana|10|Otros|ingreso']);
});
test('CSV en inglés, tarjeta en positivo y sin cabecera', () => {
  assert.equal(corto(leerExtracto(leerCsv('Type,Completed Date,Description,Amount\nCARD_PAYMENT,2026-12-05 10:00:00,"Bar Paco, SL",-3.50'), H))[0], '2026-12-05|Bar Paco, SL|3.5|Restaurantes|');
  assert.ok(leerExtracto([['Fecha', 'Comercio', 'Importe'], ['05/12/2026', 'Zara', '20,00'], ['06/12/2026', 'Repsol', '50,00']], H).every(x => !x.ingreso));
  assert.deepEqual(corto(leerExtracto([['05/12/2026', 'COMPRA ZARA', '-20,00', '100,00'], ['06/12/2026', 'COMPRA REPSOL', '-50,00', '50,00']], H)), ['2026-12-05|Zara|20|Ropa y calzado|', '2026-12-06|Repsol|50|Gasolina|']);
  assert.deepEqual(leerExtracto([['hola'], ['nada', 3]], H), []);
});
test('PDF: con signo, o deducido del saldo', () => {
  assert.deepEqual(corto(leerLineas(['Extracto de cuenta', '05/12/2026 06/12/2026 COMPRA MERCADONA -45,30 1.200,00', '04/12/2026 NOMINA 1.800,00 1.245,30'], H)), ['2026-12-05|Mercadona|45.3|Alimentación|', '2026-12-04|Nomina|1800|Otros|ingreso']);
  assert.deepEqual(leerLineas(['01/12/2026 Zara 20,00 80,00', '02/12/2026 Nomina 100,00 180,00', '03/12/2026 Repsol 50,00 130,00'], H).map(x => x.ingreso), [false, true, false]);
});
test('el banco no repite lo ya apuntado', () => {
  const b = (producto, total, fecha, categoria = 'Otros') => ({ producto, total, fecha, categoria, origen: 'banco' }), m = (producto, total, fecha, x) => ({ producto, total, fecha, categoria: 'Otros', ...x });
  const T = [m('Regalo', 23.45, '2026-12-01'), m('Alquiler', 700, '2026-12-03', { fijo: true }), m('Libro', 20, '2026-12-05')];
  assert.deepEqual(yaEstan([b('Tienda x', 23.45, '2026-12-03'), b('Transferencia juan', 700, '2026-12-01'), b('Otra cosa', 20, '2026-12-05')], T).map(Boolean), [true, true, false]);
  const e = [b('Bar', 1.5, '2026-12-05', 'Restaurantes'), b('Bar', 1.5, '2026-12-05', 'Restaurantes')];
  assert.deepEqual(yaEstan(e, e).map(Boolean), [true, true]); assert.deepEqual(yaEstan([b('Bar', 1.5, '2026-12-06', 'Restaurantes')], e).map(Boolean), [false]);
});
test('límites y metas', () => {
  const l = limites([{ fecha: '2026-12-02', total: 90, categoria: 'Ropa y calzado' }], { 'Restaurantes': 50, 'Ropa y calzado': 100, 'Otros': 0 }, '2026-12');
  assert.deepEqual(l.map(x => [x.cat, x.parte]), [['Ropa y calzado', .9], ['Restaurantes', 0]]);
  assert.equal(alMes({ objetivo: 600, llevas: 0, fecha: '2027-06-30' }, H), 100); assert.equal(alMes({ objetivo: 600, llevas: 600, fecha: '2027-06-30' }, H), null); assert.equal(alMes({ objetivo: 600, llevas: 0, fecha: '' }, H), null);
});
