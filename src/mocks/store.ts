import { formatLocalDate } from '../domain/time';
import type { Booking } from '../domain/types';
import { createSeed } from './seed';

export const STORAGE_KEY = 'mrb:bookings:v1';

export type NewBooking = Omit<Booking, 'id'>;
export type BookingPatch = Partial<Omit<Booking, 'id'>>;

export type BookingStore = {
  listByDate(date: string): Booking[];
  getById(id: string): Booking | undefined;
  insert(input: NewBooking): Booking;
  update(id: string, patch: BookingPatch): Booking | undefined;
  remove(id: string): boolean;
  reset(): void;
};

/**
 * Booking CRUD over a Storage. Every call re-reads storage (no in-memory cache),
 * so changes made in another tab are visible immediately.
 */
export function createStore(storage: Storage, getToday: () => string): BookingStore {
  const write = (bookings: Booking[]): void => {
    storage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  };

  const reset = (): void => {
    write(createSeed(getToday()));
  };

  const readAll = (): Booking[] => {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw !== null) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed as Booking[];
        }
      } catch {
        // Corrupted JSON: fall through to reseeding.
      }
    }
    reset();
    return createSeed(getToday());
  };

  return {
    listByDate(date) {
      return readAll()
        .filter((b) => b.date === date)
        .sort((a, b) => a.start.localeCompare(b.start));
    },

    getById(id) {
      return readAll().find((b) => b.id === id);
    },

    insert(input) {
      const booking: Booking = { ...input, id: crypto.randomUUID() };
      write([...readAll(), booking]);
      return booking;
    },

    update(id, patch) {
      const all = readAll();
      const index = all.findIndex((b) => b.id === id);
      const current = all[index];
      if (current === undefined) {
        return undefined;
      }
      const updated: Booking = { ...current, ...patch, id };
      all[index] = updated;
      write(all);
      return updated;
    },

    remove(id) {
      const all = readAll();
      const next = all.filter((b) => b.id !== id);
      if (next.length === all.length) {
        return false;
      }
      write(next);
      return true;
    },

    reset,
  };
}

export const bookingStore = createStore(window.localStorage, () => formatLocalDate(new Date()));
