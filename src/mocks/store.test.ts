import { createSeed } from './seed';
import { createStore, STORAGE_KEY } from './store';

const TODAY = '2026-12-17';

function makeStore() {
  return createStore(window.localStorage, () => TODAY);
}

describe('createStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('seeds on first read and lists bookings of the date sorted by start', () => {
    const store = makeStore();
    const list = store.listByDate(TODAY);
    expect(list).toHaveLength(4);
    expect(list.map((b) => b.start)).toEqual(['09:30', '12:00', '15:00', '16:30']);
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it('getById returns the booking or undefined', () => {
    const store = makeStore();
    expect(store.getById('seed-1')).toMatchObject({ id: 'seed-1', title: 'Планёрка' });
    expect(store.getById('nope')).toBeUndefined();
  });

  it('insert adds a booking with a generated string id', () => {
    const store = makeStore();
    const created = store.insert({ date: TODAY, start: '11:00', end: '11:30', title: 'Звонок' });

    expect(typeof created.id).toBe('string');
    expect(created.id.length).toBeGreaterThan(0);
    const list = store.listByDate(TODAY);
    expect(list).toContainEqual(created);
    expect(list.map((b) => b.start)).toEqual(['09:30', '11:00', '12:00', '15:00', '16:30']);
  });

  it('update changes fields and returns the updated booking', () => {
    const store = makeStore();
    const updated = store.update('seed-3', { start: '10:30', end: '11:00', title: 'Стендап' });

    expect(updated).toEqual({
      id: 'seed-3',
      date: TODAY,
      start: '10:30',
      end: '11:00',
      title: 'Стендап',
    });
    expect(store.getById('seed-3')).toEqual(updated);
  });

  it('update returns undefined for an unknown id', () => {
    expect(makeStore().update('nope', { title: 'x' })).toBeUndefined();
  });

  it('remove deletes the booking once', () => {
    const store = makeStore();
    expect(store.remove('seed-3')).toBe(true);
    expect(store.getById('seed-3')).toBeUndefined();
    expect(store.remove('seed-3')).toBe(false);
  });

  it('sees data written by another tab directly to storage', () => {
    const store = makeStore();
    store.listByDate(TODAY);

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ id: 'other', date: TODAY, start: '13:00', end: '14:00' }]),
    );

    expect(store.listByDate(TODAY)).toEqual([
      { id: 'other', date: TODAY, start: '13:00', end: '14:00' },
    ]);
  });

  it('falls back to the seed when stored JSON is corrupted', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    const store = makeStore();
    expect(store.listByDate(TODAY)).toHaveLength(4);
  });

  it('falls back to the seed when stored value is not an array', () => {
    window.localStorage.setItem(STORAGE_KEY, '{"a":1}');
    expect(makeStore().listByDate(TODAY)).toHaveLength(4);
  });

  it('reset restores the seed after changes', () => {
    const store = makeStore();
    store.remove('seed-3');
    store.insert({ date: TODAY, start: '11:00', end: '11:30' });

    store.reset();

    expect(store.listByDate(TODAY)).toEqual(createSeed(TODAY).filter((b) => b.date === TODAY));
  });
});
