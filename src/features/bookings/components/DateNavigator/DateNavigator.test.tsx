import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DateNavigator } from './DateNavigator';

function setup(props: { date: string; today: string }) {
  const onChange = vi.fn<(date: string) => void>();
  const user = userEvent.setup();
  render(<DateNavigator {...props} onChange={onChange} />);
  return { onChange, user };
}

describe('DateNavigator', () => {
  it('is a navigation landmark with an accessible name', () => {
    setup({ date: '2026-12-17', today: '2026-12-17' });
    expect(screen.getByRole('navigation', { name: 'Выбор даты' })).toBeInTheDocument();
  });

  it('prev and next call onChange with adjacent dates', async () => {
    const { onChange, user } = setup({ date: '2026-12-17', today: '2026-12-17' });

    await user.click(screen.getByRole('button', { name: 'Предыдущий день' }));
    expect(onChange).toHaveBeenLastCalledWith('2026-12-16');

    await user.click(screen.getByRole('button', { name: 'Следующий день' }));
    expect(onChange).toHaveBeenLastCalledWith('2026-12-18');
  });

  it('prev and next cross month boundaries', async () => {
    const { onChange, user } = setup({ date: '2026-03-01', today: '2026-12-17' });
    await user.click(screen.getByRole('button', { name: 'Предыдущий день' }));
    expect(onChange).toHaveBeenLastCalledWith('2026-02-28');
  });

  it('next crosses month boundary', async () => {
    const { onChange, user } = setup({ date: '2026-12-31', today: '2026-12-17' });
    await user.click(screen.getByRole('button', { name: 'Следующий день' }));
    expect(onChange).toHaveBeenLastCalledWith('2027-01-01');
  });

  it('"Today" calls onChange with today', async () => {
    const { onChange, user } = setup({ date: '2026-12-20', today: '2026-12-17' });
    const todayButton = screen.getByRole('button', { name: 'Сегодня' });
    expect(todayButton).toBeEnabled();
    await user.click(todayButton);
    expect(onChange).toHaveBeenCalledWith('2026-12-17');
  });

  it('"Today" is disabled when the selected date is today', () => {
    setup({ date: '2026-12-17', today: '2026-12-17' });
    expect(screen.getByRole('button', { name: 'Сегодня' })).toBeDisabled();
  });

  it('date input shows the date, has a label and no min', () => {
    setup({ date: '2026-12-17', today: '2026-12-17' });
    const input = screen.getByLabelText('Дата');
    expect(input).toHaveAttribute('type', 'date');
    expect(input).toHaveValue('2026-12-17');
    expect(input).not.toHaveAttribute('min');
  });

  it('changing the input calls onChange with the new value', () => {
    const { onChange } = setup({ date: '2026-12-17', today: '2026-12-17' });
    fireEvent.change(screen.getByLabelText('Дата'), { target: { value: '2026-12-25' } });
    expect(onChange).toHaveBeenCalledWith('2026-12-25');
  });

  it('clearing the input does not call onChange', async () => {
    const { onChange, user } = setup({ date: '2026-12-17', today: '2026-12-17' });
    await user.clear(screen.getByLabelText('Дата'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('all buttons have accessible names', () => {
    setup({ date: '2026-12-17', today: '2026-12-17' });
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAccessibleName();
    }
  });
});
