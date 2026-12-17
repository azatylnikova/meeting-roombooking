import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DayGrid } from './DayGrid';

const NOW = new Date(2026, 11, 17, 10, 10);

describe('DayGrid', () => {
  it('renders free slots as buttons and past slots as text', () => {
    render(<DayGrid date="2026-12-17" now={NOW} onSlotSelect={vi.fn()} />);
    expect(screen.getAllByRole('button', { name: /^Свободно / })).toHaveLength(15);
    expect(screen.getAllByText('Прошло')).toHaveLength(3);
  });

  it('gives free slots a descriptive accessible name', () => {
    render(<DayGrid date="2026-12-17" now={NOW} onSlotSelect={vi.fn()} />);
    expect(
      screen.getByRole('button', { name: 'Свободно 10:30–11:00. Выбрать как начало' }),
    ).toHaveTextContent('Свободно');
  });

  it('calls onSlotSelect with the slot start on click', async () => {
    const user = userEvent.setup();
    const onSlotSelect = vi.fn<(start: string) => void>();
    render(<DayGrid date="2026-12-17" now={NOW} onSlotSelect={onSlotSelect} />);

    await user.click(
      screen.getByRole('button', { name: 'Свободно 10:30–11:00. Выбрать как начало' }),
    );

    expect(onSlotSelect).toHaveBeenCalledWith('10:30');
  });

  it('renders no buttons for a past date', () => {
    render(<DayGrid date="2026-12-16" now={NOW} onSlotSelect={vi.fn()} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getAllByText('Прошло')).toHaveLength(18);
  });
});
