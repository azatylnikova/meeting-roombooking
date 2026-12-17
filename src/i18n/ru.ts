export const ru = {
  common: {
    appTitle: 'Переговорная',
  },
  grid: {
    scheduleTitle: (day: string) => `Расписание на ${day}`,
  },
  panel: {
    createTitle: 'Новая бронь',
  },
} as const;

export type Messages = typeof ru;
