import type { BookingTimeState } from '../domain/booking-rules';

const UNTITLED = 'Без названия';

const bookingStateSuffix: Record<BookingTimeState, string> = {
  upcoming: 'Редактировать',
  ongoing: 'Идёт, только просмотр',
  past: 'Прошедшая, только просмотр',
};

export const ru = {
  common: {
    appTitle: 'Переговорная',
  },
  dateNav: {
    label: 'Выбор даты',
    date: 'Дата',
    prev: 'Предыдущий день',
    next: 'Следующий день',
    today: 'Сегодня',
    prevIcon: '←',
    nextIcon: '→',
  },
  grid: {
    scheduleTitle: (day: string) => `Расписание на ${day}`,
    free: 'Свободно',
    past: 'Прошло',
    ongoing: 'Идёт',
    untitled: UNTITLED,
    timeRange: (start: string, end: string) => `${start}–${end}`,
    freeSlotLabel: (start: string, end: string) => `Свободно ${start}–${end}. Выбрать как начало`,
    bookingLabel: (
      start: string,
      end: string,
      title: string | undefined,
      state: BookingTimeState,
    ) => `Бронь ${start}–${end}, ${title ?? UNTITLED}. ${bookingStateSuffix[state]}`,
  },
  panel: {
    createTitle: 'Новая бронь',
  },
} as const;

export type Messages = typeof ru;
