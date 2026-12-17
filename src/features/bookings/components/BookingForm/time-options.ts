import { toMinutes } from '../../../../domain/time';
import { ru } from '../../../../i18n/ru';

export type TimeOption = { value: string; label: string };

/**
 * Options for a time <select>. A current value missing from the list (e.g. taken
 * after a 409) is kept and marked, otherwise the browser would silently drop it.
 */
export function withCurrentValue(options: string[], value: string): TimeOption[] {
  const result: TimeOption[] = options.map((option) => ({ value: option, label: option }));
  if (value !== '' && !options.includes(value)) {
    result.push({ value, label: `${value} ${ru.form.unavailable}` });
    result.sort((a, b) => toMinutes(a.value) - toMinutes(b.value));
  }
  return result;
}
