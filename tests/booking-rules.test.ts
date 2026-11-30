// Pruebas de las reglas de reserva. Correr con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PRICES,
  calculateTotal,
  countNights,
  isValidDateKey,
  lowestPrice,
  rangesOverlap,
  resolvePrices,
  validateBookingRequest,
} from '../src/lib/booking-rules.ts';

const TODAY = '2026-12-01';
const valid = {
  fechaIngreso: '2026-12-10',
  fechaSalida: '2026-12-13',
  cantidadPersonas: 4,
  telefono: '3515551234',
  notas: '',
};

test('cuenta las noches entre dos fechas', () => {
  assert.equal(countNights('2026-12-10', '2026-12-13'), 3);
  assert.equal(countNights('2026-12-31', '2027-01-02'), 2);
});

test('calcula el total según la cantidad de personas', () => {
  assert.equal(calculateTotal('2026-12-10', '2026-12-13', 4), 3 * DEFAULT_PRICES[4]);
  assert.equal(calculateTotal('2026-12-10', '2026-12-13', 2, { ...DEFAULT_PRICES, 2: 120000 }), 360000);
  assert.equal(calculateTotal('2026-12-13', '2026-12-10', 2), 0);
});

test('la tabla de precios guardada reemplaza a la por defecto y completa lo que falta', () => {
  const prices = resolvePrices({ '1': 90000, '2': 'mal cargado', '6': -5 });
  assert.equal(prices[1], 90000);
  assert.equal(prices[2], DEFAULT_PRICES[2]);
  assert.equal(prices[6], DEFAULT_PRICES[6]);
  assert.deepEqual(resolvePrices(undefined), DEFAULT_PRICES);
  assert.equal(lowestPrice(prices), 90000);
});

test('el día de salida queda libre para el siguiente huésped', () => {
  const a = { start: new Date('2026-12-10'), end: new Date('2026-12-13') };
  assert.equal(rangesOverlap(a, { start: new Date('2026-12-13'), end: new Date('2026-12-15') }), false);
  assert.equal(rangesOverlap(a, { start: new Date('2026-12-12'), end: new Date('2026-12-15') }), true);
  assert.equal(rangesOverlap(a, { start: new Date('2026-12-08'), end: new Date('2026-12-20') }), true);
});

test('valida fechas con formato y existentes', () => {
  assert.equal(isValidDateKey('2026-12-10'), true);
  assert.equal(isValidDateKey('2026-02-30'), false);
  assert.equal(isValidDateKey('10/12/2026'), false);
});

test('acepta una reserva correcta', () => {
  assert.equal(validateBookingRequest(valid, TODAY), null);
});

test('rechaza reservas inválidas', () => {
  assert.match(validateBookingRequest({ ...valid, fechaIngreso: '2026-11-20' }, TODAY)!, /pasada/);
  assert.match(validateBookingRequest({ ...valid, fechaSalida: '2026-12-10' }, TODAY)!, /posterior/);
  assert.match(validateBookingRequest({ ...valid, fechaSalida: '2027-02-01' }, TODAY)!, /máxima/);
  assert.match(validateBookingRequest({ ...valid, cantidadPersonas: 7 }, TODAY)!, /personas/);
  assert.match(validateBookingRequest({ ...valid, telefono: '12' }, TODAY)!, /teléfono/);
  assert.equal(validateBookingRequest(null, TODAY), 'Datos inválidos.');
});

test('el navegador no puede imponer el precio: el campo se ignora', () => {
  assert.equal(validateBookingRequest({ ...valid, precioTotal: 1 }, TODAY), null);
});
