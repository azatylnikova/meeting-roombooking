import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import type { Booking } from '../../../../domain/types';
import { DayGrid } from './DayGrid';

const NOW = new Date(2026, 11, 17, 10, 10);

function renderGrid(props: Partial<ComponentProps<typeof DayGrid>> = {}) {
  const onSlotSelect = vi.fn<(start: string) => void>();
  const onBookingSelect = vi.fn<(id: string) => void>();
  render(
    <DayGrid
      date="2026-12-17"
      now={NOW}
      bookings={[]}
      onSlotSelect={onSlotSelect}
      onBookingSelect={onBookingSelect}
      {...props}
    />,
  );
  return { onSlotSelect, onBookingSelect, user: userEvent.setup() };
}

describe('DayGrid', () => {
  describe('slots', () => {
    it('renders free slots as buttons and past slots as text', () => {
      renderGrid();
      expect(screen.getAllByRole('button', { name: /^Свободно / })).toHaveLength(15);
      expect(screen.getAllByText('Прошло')).toHaveLength(3);
    });

    it('gives free slots a descriptive accessible name', () => {
      renderGrid();
      expect(
        screen.getByRole('button', { name: 'Свободно 10:30–11:00. Выбрать как начало' }),
      ).toHaveTextContent('Свободно');
    });

    it('calls onSlotSelect with the slot start on click', async () => {
      const { onSlotSelect, user } = renderGrid();
      await user.click(
        screen.getByRole('button', { name: 'Свободно 10:30–11:00. Выбрать как начало' }),
      );
      expect(onSlotSelect).toHaveBeenCalledWith('10:30');
    });

    it('renders no buttons for a past date', () => {
      renderGrid({ date: '2026-12-16' });
      expect(screen.queryAllByRole('button')).toHaveLength(0);
      expect(screen.getAllByText('Прошло')).toHaveLength(18);
    });
  });

  describe('bookings', () => {
    const planning: Booking = {
      id: 'b1',
      date: '2026-12-17',
      start: '10:00',
      end: '11:30',
      title: 'Планёрка',
    };
    const upcoming: Booking = {
      id: 'b2',
      date: '2026-12-17',
      start: '12:00',
      end: '13:00',
      title: 'Обед с клиентом',
    };

    it('hides slots covered by a booking', () => {
      renderGrid({ bookings: [planning] });
      for (const start of ['10:00', '10:30', '11:00']) {
        expect(
          screen.queryByRole('button', { name: new RegExp(`^Свободно ${start}–`) }),
        ).not.toBeInTheDocument();
      }
      expect(screen.getByRole('button', { name: /^Свободно 11:30–/ })).toBeInTheDocument();
      // 09:00 and 09:30 stay past; 10:00 is covered by the booking
      expect(screen.getAllByText('Прошло')).toHaveLength(2);
    });

    it('renders an upcoming booking as one positioned button', async () => {
      const { onBookingSelect, user } = renderGrid({ bookings: [upcoming] });
      const button = screen.getByRole('button', {
        name: 'Бронь 12:00–13:00, Обед с клиентом. Редактировать',
      });

      expect(button).toHaveStyle({ gridRow: '7 / span 2' });
      expect(button).toHaveTextContent('12:00–13:00');
      expect(button).toHaveTextContent('Обед с клиентом');
      expect(button).toHaveAttribute('title', 'Обед с клиентом');

      await user.click(button);
      expect(onBookingSelect).toHaveBeenCalledWith('b2');
    });

    it('places a 90-minute booking at 10:00 on rows 3 / span 3', () => {
      renderGrid({ date: '2026-12-18', bookings: [{ ...planning, date: '2026-12-18' }] });
      const button = screen.getByRole('button', {
        name: 'Бронь 10:00–11:30, Планёрка. Редактировать',
      });
      expect(button).toHaveStyle({ gridRow: '3 / span 3' });
    });

    it('marks an ongoing booking as locked with visible text', () => {
      renderGrid({ bookings: [planning] });
      const button = screen.getByRole('button', {
        name: 'Бронь 10:00–11:30, Планёрка. Идёт, только просмотр',
      });
      expect(within(button).getByText('Идёт')).toBeInTheDocument();
    });

    it('marks a past booking as locked with visible text', () => {
      renderGrid({ date: '2026-12-16', bookings: [{ ...planning, date: '2026-12-16' }] });
      const button = screen.getByRole('button', {
        name: 'Бронь 10:00–11:30, Планёрка. Прошедшая, только просмотр',
      });
      expect(within(button).getByText('Прошло')).toBeInTheDocument();
    });

    it('shows a placeholder for an untitled booking', () => {
      renderGrid({ bookings: [{ ...upcoming, title: undefined }] });
      const button = screen.getByRole('button', {
        name: 'Бронь 12:00–13:00, Без названия. Редактировать',
      });
      expect(button).toHaveTextContent('Без названия');
      expect(button).not.toHaveAttribute('title');
    });
  });
});

describe('DayGrid highlight', () => {
  it('marks the highlighted booking', () => {
    const booking: Booking = { id: 'h', date: '2026-12-18', start: '12:00', end: '13:00' };
    render(
      <DayGrid
        date="2026-12-18"
        now={NOW}
        bookings={[booking]}
        highlightedId="h"
        onSlotSelect={vi.fn()}
        onBookingSelect={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: /^Бронь 12:00–13:00/ }).className).toMatch(
      /highlight/,
    );
  });
});
