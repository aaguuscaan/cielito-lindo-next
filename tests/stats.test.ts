// Pruebas de los cálculos del dashboard. Correr con: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  activeGuestStays,
  monthOccupancy,
  monthlySeries,
  phoneToWhatsApp,
  type StayLike,
} from '../src/lib/stats.ts';

const stay = (
  start: string,
  end: string,
  estado: StayLike['estado'],
  precioTotal = 100,
  esBloqueo = false,
): StayLike => ({
  start: new Date(`${start}T12:00:00`),
  end: new Date(`${end}T12:00:00`),
  estado,
  precioTotal,
  esBloqueo,
});

const TODAY = new Date('2026-12-15T12:00:00');

test('deja afuera canceladas y bloqueos', () => {
  const stays = [
    stay('2026-12-01', '2026-12-03', 'confirmada'),
    stay('2026-12-05', '2026-12-06', 'cancelada'),
    stay('2026-12-07', '2026-12-08', 'confirmada', 0, true),
  ];
  assert.equal(activeGuestStays(stays).length, 1);
});

test('agrupa por mes de ingreso alrededor del mes actual', () => {
  const series = monthlySeries(
    [
      stay('2026-12-01', '2026-12-03', 'confirmada', 300),
      stay('2026-11-10', '2026-11-12', 'confirmada', 200),
    ],
    (s) => s.precioTotal,
    TODAY,
  );
  assert.equal(series.length, 8);
  assert.equal(series.find((p) => p.current)?.value, 300);
  assert.equal(series.find((p) => p.key === '2026-11')?.value, 200);
});

test('calcula la ocupación del mes sin contar noches de otros meses ni canceladas', () => {
  const stays = [
    stay('2026-11-29', '2026-12-04', 'confirmada'),
    stay('2026-12-10', '2026-12-20', 'cancelada'),
    stay('2026-12-30', '2027-01-03', 'pendiente', 0, true),
  ];
  // 3 noches en diciembre (1, 2 y 3) + 2 noches bloqueadas (30 y 31) = 5 de 31
  assert.equal(monthOccupancy(stays, TODAY), Math.round((5 / 31) * 100));
});

test('arma el número de WhatsApp a partir del teléfono cargado', () => {
  assert.equal(phoneToWhatsApp('351 555-1234'), '5493515551234');
  assert.equal(phoneToWhatsApp('+54 9 11 6548-3333'), '5491165483333');
  assert.equal(phoneToWhatsApp('0351 5551234'), '5493515551234');
  assert.equal(phoneToWhatsApp('123'), null);
});
