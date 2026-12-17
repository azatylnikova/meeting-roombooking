import { render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { AppProviders, createQueryClient } from '../../../../app/providers';
import type { Booking } from '../../../../domain/types';
import { BookingPanel, type PanelMode } from './BookingPanel';

const lunch: Booking = {
  id: 'seed-4',
  date: '2026-12-17',
  start: '12:00',
  end: '13:00',
  title: 'Обед с клиентом',
};

function renderPanel(props: Partial<ComponentProps<typeof BookingPanel>> = {}) {
  const onModeChange = vi.fn<(mode: PanelMode) => void>();
  const client = createQueryClient();
  const base = {
    date: '2026-12-17',
    now: new Date(2026, 11, 17, 10, 10),
    bookings: [lunch],
    isSchedulePending: false,
    mode: { mode: 'edit', booking: lunch } as PanelMode,
    onModeChange,
  };
  const ui = (p: Partial<ComponentProps<typeof BookingPanel>>) => (
    <AppProviders client={client}>
      <BookingPanel {...base} {...p} />
    </AppProviders>
  );
  const utils = render(ui(props));
  return { ...utils, onModeChange, rerenderWith: (p: typeof props) => utils.rerender(ui(p)) };
}

describe('BookingPanel', () => {
  it('switches an edited booking to view once it has started', () => {
    const { onModeChange, rerenderWith } = renderPanel();
    expect(onModeChange).not.toHaveBeenCalled();

    rerenderWith({ now: new Date(2026, 11, 17, 12, 0) });

    expect(onModeChange).toHaveBeenCalledWith({ mode: 'view', booking: lunch });
    expect(screen.getByRole('status')).toHaveTextContent('Бронь уже началась — изменить нельзя');
  });
});
