import { act, render, screen, waitFor } from '@testing-library/react';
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
});

describe('BookingForm validation', () => {
  it('disables submit until a valid interval is chosen', async () => {
    const { startSelect, user } = renderForm();
    const submit = screen.getByRole('button', { name: 'Забронировать' });
    expect(submit).toBeDisabled();

    await user.selectOptions(startSelect(), '13:00');

    await waitFor(() => expect(submit).toBeEnabled());
  });

  it('caps the title at 100 characters', async () => {
    const { user } = renderForm();
    await user.type(screen.getByLabelText('Название'), 'a'.repeat(101));
    expect(screen.getByText('100/100')).toBeInTheDocument();
  });

  it('shows a field error linked via aria-describedby after interaction', async () => {
    const { startSelect, endSelect, user } = renderForm();
    await user.selectOptions(startSelect(), '13:00');
    await user.selectOptions(endSelect(), '');

    const end = endSelect();
    await waitFor(() => expect(end).toHaveAttribute('aria-invalid', 'true'));
    const errorId = end.getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(errorId)).toHaveTextContent('Выберите время');
  });

  it('does not show errors before interaction', () => {
    const { startSelect } = renderForm();
    expect(startSelect()).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('Выберите время')).not.toBeInTheDocument();
  });

  it('disables everything on a past date', () => {
    renderForm({ date: '2026-12-16', bookings: [] });
    expect(screen.getByText('Нельзя бронировать на прошедшую дату')).toBeInTheDocument();
    expect(screen.getByLabelText('Начало')).toBeDisabled();
    expect(screen.getByLabelText('Окончание')).toBeDisabled();
    expect(screen.getByLabelText('Название')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Забронировать' })).toBeDisabled();
  });

  it('submits once on a double click, before the parent reports isSubmitting', async () => {
    let finish: (saved: boolean) => void = () => undefined;
    const onSubmit = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve;
        }),
    );
    const { user, startSelect } = renderForm({ onSubmit });
    await user.selectOptions(startSelect(), '13:00');
    const submit = screen.getByRole('button', { name: 'Забронировать' });

    await user.dblClick(submit);
    await user.keyboard('{Enter}');

    expect(onSubmit).toHaveBeenCalledTimes(1);
    await act(async () => {
      finish(false);
      await Promise.resolve();
    });

    // Once the first save settles, the form can be submitted again.
    await user.click(submit);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
  });

  it('disables submit while the schedule is loading', () => {
    renderForm({ bookings: undefined, isSchedulePending: true });
    expect(screen.getByText('Дождитесь загрузки расписания')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Забронировать' })).toBeDisabled();
  });
});
