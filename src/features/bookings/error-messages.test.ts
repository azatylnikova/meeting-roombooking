import { ApiError } from '../../api/api-error';
import { ru } from '../../i18n/ru';
import { getErrorMessage } from './error-messages';

describe('getErrorMessage', () => {
  it.each([
    'VALIDATION_ERROR',
    'CONFLICT',
    'NOT_FOUND',
    'PAST_TIME',
    'INTERNAL',
    'NETWORK_ERROR',
    'UNKNOWN',
  ] as const)('maps ApiError %s to ru.errors', (code) => {
    expect(getErrorMessage(new ApiError(code === 'NETWORK_ERROR' ? 0 : 400, code))).toBe(
      ru.errors[code],
    );
  });

  it('uses the SPEC texts for server and network failures', () => {
    expect(getErrorMessage(new ApiError(500, 'INTERNAL'))).toBe(
      'Сервер временно недоступен. Попробуйте ещё раз.',
    );
    expect(getErrorMessage(new ApiError(500, 'UNKNOWN'))).toBe(
      'Сервер временно недоступен. Попробуйте ещё раз.',
    );
    expect(getErrorMessage(new ApiError(0, 'NETWORK_ERROR'))).toBe(
      'Нет соединения с сервером. Проверьте подключение и попробуйте снова.',
    );
  });

  it.each([new Error('boom'), 'string', null, undefined])('maps %s to UNKNOWN', (error) => {
    expect(getErrorMessage(error)).toBe(ru.errors.UNKNOWN);
  });
});

describe('getErrorMessage for conflicts', () => {
  it('names the clashing booking when the server sends it', () => {
    const error = new ApiError(409, 'CONFLICT', {
      code: 'CONFLICT',
      message: 'Overlap',
      conflictWith: {
        id: 'x',
        date: '2026-12-17',
        start: '10:00',
        end: '10:30',
        title: 'Занято другим пользователем',
      },
    });
    expect(getErrorMessage(error)).toBe(
      'Это время только что заняли: 10:00–10:30 «Занято другим пользователем». Выберите другое время.',
    );
  });

  it('omits the title of an untitled clashing booking', () => {
    const error = new ApiError(409, 'CONFLICT', {
      code: 'CONFLICT',
      message: 'Overlap',
      conflictWith: { id: 'x', date: '2026-12-17', start: '10:00', end: '10:30' },
    });
    expect(getErrorMessage(error)).toBe(
      'Это время только что заняли: 10:00–10:30. Выберите другое время.',
    );
  });

  it('falls back to the generic conflict text without conflictWith', () => {
    expect(getErrorMessage(new ApiError(409, 'CONFLICT'))).toBe(ru.errors.CONFLICT);
  });
});
