import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ComponentProps } from 'react';
import type { Booking } from '../../../../domain/types';
import { BookingForm, type BookingFormHandle } from './BookingForm';

const NOW = new Date(2026, 11, 17, 10, 10);
const TOMORROW = '2026-12-18';
const tomorrowBookings: Booking[] = [
  { id: 'seed-7', date: TOMORROW, start: '10:00', end: '11:00' },
  { id: 'seed-8', date: TOMORROW, start: '11:00', end: '12:00' },
];

function renderForm(props: Partial<ComponentProps<typeof BookingForm>> = {}) {
  const ref = createRef<BookingFormHandle>();
  const utils = render(
    <BookingForm ref={ref} date={TOMORROW} now={NOW} bookings={tomorrowBookings} {...props} />,
  );
  const startSelect = () => screen.getByLabelText<HTMLSelectElement>('Начало');
  const endSelect = () => screen.getByLabelText<HTMLSelectElement>('Окончание');
  const optionTexts = (select: HTMLSelectElement) =>
    Array.from(select.options).map((o) => o.textContent);
  return { ...utils, ref, startSelect, endSelect, optionTexts, user: userEvent.setup() };
}

describe('BookingForm', () => {
  it('offers start options with an empty placeholder and disables end without start', () => {
    const { startSelect, endSelect, optionTexts } = renderForm();
    expect(optionTexts(startSelect())[0]).toBe('— выберите —');
    expect(optionTexts(startSelect())).not.toContain('10:00');
    expect(optionTexts(startSelect())).toContain('09:00');
    expect(startSelect()).toHaveValue('');
    expect(endSelect()).toBeDisabled();
  });

  it('end options depend on start', async () => {
    const { startSelect, endSelect, optionTexts, user } = renderForm();

    await user.selectOptions(startSelect(), '09:00');
    expect(endSelect()).toBeEnabled();
    expect(optionTexts(endSelect())).toEqual(['— выберите —', '09:30', '10:00']);

    await user.selectOptions(startSelect(), '13:00');
    expect(optionTexts(endSelect())).toEqual(['— выберите —', '13:30', '14:00', '14:30', '15:00']);
  });

  it('defaults end to start + 30 when start is chosen', async () => {
    const { startSelect, endSelect, user } = renderForm();
    await user.selectOptions(startSelect(), '13:00');
    expect(endSelect()).toHaveValue('13:30');
  });

  it('keeps end when it is still valid for the new start', async () => {
    const { startSelect, endSelect, user } = renderForm();
    await user.selectOptions(startSelect(), '13:00');
    await user.selectOptions(endSelect(), '14:00');

    await user.selectOptions(startSelect(), '12:30');

    expect(endSelect()).toHaveValue('14:00');
  });

  it('resets end to start + 30 when it is no longer valid', async () => {
    const { startSelect, endSelect, user } = renderForm();
    await user.selectOptions(startSelect(), '13:00');
    await user.selectOptions(endSelect(), '14:00');

    await user.selectOptions(startSelect(), '15:30');

    expect(endSelect()).toHaveValue('16:00');
  });

  it('keeps a value that became unavailable selected and marked', async () => {
    const { startSelect, endSelect, optionTexts, user, rerender, ref } = renderForm();
    await user.selectOptions(startSelect(), '13:00');
    await user.selectOptions(endSelect(), '15:00');

    const taken: Booking = { id: 'x', date: TOMORROW, start: '14:00', end: '15:00' };
    rerender(
      <BookingForm ref={ref} date={TOMORROW} now={NOW} bookings={[...tomorrowBookings, taken]} />,
    );

    expect(endSelect()).toHaveValue('15:00');
    expect(optionTexts(endSelect())).toContain('15:00 (недоступно)');
    expect(optionTexts(endSelect())).toEqual([
      '— выберите —',
      '13:30',
      '14:00',
      '15:00 (недоступно)',
    ]);
  });

  it('counts title characters', async () => {
    const { user } = renderForm();
    expect(screen.getByText('0/100')).toBeInTheDocument();
    const title = screen.getByLabelText('Название');
    expect(title).toHaveAttribute('maxLength', '100');

    await user.type(title, 'Звонок');

    expect(screen.getByText('6/100')).toBeInTheDocument();
  });

  it('selectStart sets start and end and focuses the end select', () => {
    const { ref, startSelect, endSelect } = renderForm();

    act(() => {
      ref.current?.selectStart('13:00');
    });

    expect(startSelect()).toHaveValue('13:00');
    expect(endSelect()).toHaveValue('13:30');
    expect(endSelect()).toHaveFocus();
  });

  it('has a disabled submit button for now', () => {
    renderForm();
    expect(screen.getByRole('button', { name: 'Забронировать' })).toBeDisabled();
  });
});
