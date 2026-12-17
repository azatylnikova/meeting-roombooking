import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from '../app/providers';
import { formatLocalDate } from '../domain/time';
import { devControls } from '../mocks/dev-controls';
import { bookingStore } from '../mocks/store';
import { DevPanel } from './DevPanel';

function renderPanel() {
  const client = createQueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <QueryClientProvider client={client}>
      <DevPanel />
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), invalidate };
}

describe('DevPanel', () => {
  it('is a collapsed details element labelled "Demo controls"', () => {
    renderPanel();
    const summary = screen.getByText('Demo controls');
    expect(summary.closest('details')).not.toHaveAttribute('open');
  });

  it('checkboxes toggle the dev controls', async () => {
    const { user } = renderPanel();

    await user.click(screen.getByLabelText('Следующий запрос → 500'));
    expect(devControls.getSnapshot().failNext500).toBe(true);

    await user.click(screen.getByLabelText('Следующий запрос → сетевая ошибка'));
    expect(devControls.getSnapshot().failNextNetwork).toBe(true);

    await user.click(screen.getByLabelText('Конфликт на следующем сохранении'));
    expect(devControls.getSnapshot().conflictNext).toBe(true);

    await user.click(screen.getByLabelText('Конфликт на следующем сохранении'));
    expect(devControls.getSnapshot().conflictNext).toBe(false);
  });

  it('reflects flags consumed elsewhere', async () => {
    const { user } = renderPanel();
    await user.click(screen.getByLabelText('Следующий запрос → 500'));

    devControls.consumeFail500();

    await waitFor(() => expect(screen.getByLabelText('Следующий запрос → 500')).not.toBeChecked());
  });

  it('shows the number of active flags in a badge', async () => {
    const { user } = renderPanel();
    expect(screen.queryByText('Активных флагов: 0')).not.toBeInTheDocument();

    await user.click(screen.getByLabelText('Следующий запрос → 500'));
    await user.click(screen.getByLabelText('Конфликт на следующем сохранении'));

    expect(screen.getByLabelText('Активных флагов: 2')).toHaveTextContent('2');
  });

  it('changes the delay', async () => {
    const { user } = renderPanel();
    await user.selectOptions(screen.getByLabelText('Задержка ответа'), '2000');
    expect(devControls.getSnapshot().delayMs).toBe(2000);
  });

  it('"Сбросить данные" restores the seed and invalidates bookings', async () => {
    const { user, invalidate } = renderPanel();
    const today = formatLocalDate(new Date());
    bookingStore.remove('seed-3');
    expect(bookingStore.listByDate(today)).toHaveLength(3);

    await user.click(screen.getByRole('button', { name: 'Сбросить данные' }));

    expect(bookingStore.listByDate(today)).toHaveLength(4);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['bookings'] });
  });
});
