import type { ApiErrorKind } from '../api/api-error';
import type { BookingTimeState, ValidationIssueCode } from '../domain/booking-rules';
import type { Booking } from '../domain/types';

const UNTITLED = 'Без названия';
const SERVER_UNAVAILABLE = 'Сервер временно недоступен. Попробуйте ещё раз.';

const bookingStateSuffix: Record<BookingTimeState, string> = {
  upcoming: 'Редактировать',
  ongoing: 'Идёт, только просмотр',
  past: 'Прошедшая, только просмотр',
};

export const ru = {
  common: {
    appTitle: 'Переговорная',
    retry: 'Повторить',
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
    conflict: 'Конфликт',
    loading: 'Загрузка расписания…',
    refreshing: 'Обновление…',
    empty: 'На эту дату бронирований нет',
    emptyPast: 'В этот день бронирований не было',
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
    editTitle: 'Редактирование брони',
    viewTitle: 'Бронь',
    lockedHint: 'Бронь уже прошла или идёт — изменить нельзя',
    becameLocked: 'Бронь уже началась — изменить нельзя',
    cancel: 'Отмена',
    close: 'Закрыть',
  },
  form: {
    start: 'Начало',
    end: 'Окончание',
    title: 'Название',
    choose: '— выберите —',
    unavailable: '(недоступно)',
    counter: (length: number, max: number) => `${length}/${max}`,
    submitCreate: 'Забронировать',
    submitSave: 'Сохранить',
    saving: 'Сохранение…',
    pastDate: 'Нельзя бронировать на прошедшую дату',
    waitForSchedule: 'Дождитесь загрузки расписания',
  },
  status: {
    created: (start: string, end: string) => `Бронь ${start}–${end} создана`,
    saved: 'Бронь сохранена',
    deleted: 'Бронь удалена',
    alreadyDeleted: 'Бронь уже была удалена',
  },
  unsaved: {
    message: 'Есть несохранённые изменения.',
    go: 'Перейти',
    stay: 'Остаться',
  },
  deleteConfirm: {
    delete: 'Удалить',
    question: (start: string, end: string) => `Удалить бронь ${start}–${end}?`,
    confirm: 'Да, удалить',
    cancel: 'Отмена',
    deleting: 'Удаление…',
  },
  validation: {
    INVALID_DATE: 'Некорректная дата',
    INVALID_TIME: 'Выберите время',
    NOT_ALIGNED: 'Время должно быть кратно 30 минутам',
    OUTSIDE_WORKING_HOURS: 'Бронирование возможно с 09:00 до 18:00',
    START_NOT_BEFORE_END: 'Окончание должно быть позже начала',
    TOO_SHORT: 'Минимальная длительность — 30 минут',
    TOO_LONG: 'Максимальная длительность — 2 часа',
    PAST_DATE: 'Нельзя бронировать на прошедшую дату',
    PAST_TIME: 'Это время уже прошло',
    BOOKING_LOCKED: 'Бронь уже началась — изменить нельзя',
    OVERLAP: (conflictWith?: Booking) =>
      conflictWith
        ? `Время занято: ${conflictWith.start}–${conflictWith.end}${conflictWith.title ? ` «${conflictWith.title}»` : ''}`
        : 'Время занято другой бронью',
    TITLE_TOO_LONG: 'Название — не длиннее 100 символов',
  } satisfies Record<ValidationIssueCode, string | ((conflictWith?: Booking) => string)>,
  devPanel: {
    title: 'Demo controls',
    delay: 'Задержка ответа',
    delayOption: (ms: number) => `${ms} мс`,
    fail500: 'Следующий запрос → 500',
    failNetwork: 'Следующий запрос → сетевая ошибка',
    conflictNext: 'Конфликт на следующем сохранении',
    resetData: 'Сбросить данные',
    activeFlags: (count: number) => `Активных флагов: ${count}`,
  },
  errors: {
    VALIDATION_ERROR: 'Проверьте введённые данные.',
    CONFLICT: 'Это время уже занято. Выберите другое время.',
    NOT_FOUND: 'Бронь не найдена.',
    PAST_TIME: 'Это время уже прошло',
    INTERNAL: SERVER_UNAVAILABLE,
    UNKNOWN: SERVER_UNAVAILABLE,
    NETWORK_ERROR: 'Нет соединения с сервером. Проверьте подключение и попробуйте снова.',
    deletedWhileEditing:
      'Эта бронь уже удалена. Данные формы сохранены — можно создать новую бронь.',
    bookingLocked: 'Бронь уже началась — изменить нельзя',
    conflict: (b: Booking) =>
      `Это время только что заняли: ${b.start}–${b.end}${b.title ? ` «${b.title}»` : ''}. Выберите другое время.`,
  } satisfies Record<ApiErrorKind, string> & {
    deletedWhileEditing: string;
    bookingLocked: string;
    conflict: (b: Booking) => string;
  },
} as const;

export type Messages = typeof ru;
