import assert from 'node:assert/strict';
import test from 'node:test';
import { bookingDateForOption } from '../src/lib/booking-schedule.ts';
test('booking options produce actual local calendar dates across month and year boundaries', () => {
  const now = new Date(2026,11,31,12);
  assert.equal(bookingDateForOption('Today',now),'2026-12-31');
  assert.equal(bookingDateForOption('Tomorrow',now),'2027-01-01');
  assert.equal(bookingDateForOption('In 2 Days',now),'2027-01-02');
  assert.equal(bookingDateForOption('This Weekend',now),'2027-01-02');
  assert.throws(() => bookingDateForOption('invalid',now),/valid/);
});
