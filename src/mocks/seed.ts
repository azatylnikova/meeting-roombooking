import { addDays } from '../domain/time';
import type { Booking } from '../domain/types';

/** Demo bookings relative to `today`: past (yesterday), current and future days. */
export function createSeed(today: string): Booking[] {
  const yesterday = addDays(today, -1);
  const tomorrow = addDays(today, 1);

  return [
    { id: 'seed-1', date: yesterday, start: '10:00', end: '11:00', title: 'Планёрка' },
    { id: 'seed-2', date: yesterday, start: '14:00', end: '15:30', title: 'Ретро' },
    { id: 'seed-3', date: today, start: '09:30', end: '10:30', title: 'Стендап команды' },
    { id: 'seed-4', date: today, start: '12:00', end: '13:00', title: 'Обед с клиентом' },
    { id: 'seed-5', date: today, start: '15:00', end: '16:00' },
    { id: 'seed-6', date: today, start: '16:30', end: '18:00', title: 'Демо спринта' },
    { id: 'seed-7', date: tomorrow, start: '10:00', end: '11:00', title: 'Синк по дизайну' },
    { id: 'seed-8', date: tomorrow, start: '11:00', end: '12:00', title: 'Интервью' },
  ];
}
