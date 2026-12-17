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
  },
  panel: {
    createTitle: 'Новая бронь',
  },
} as const;

export type Messages = typeof ru;
