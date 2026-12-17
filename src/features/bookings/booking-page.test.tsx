import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../test/utils';

const NOW = new Date(2026, 11, 17, 10, 10);

describe('booking page', () => {
  it("shows today's seed bookings after loading", async () => {
    renderApp({ now: NOW });

    const standup = await screen.findByRole('button', {
      name: 'Бронь 09:30–10:30, Стендап команды. Идёт, только просмотр',
    });
    expect(within(standup).getByText('Идёт')).toBeInTheDocument();

    expect(screen.getAllByRole('button', { name: /^Бронь / })).toHaveLength(4);
    expect(
      screen.getByRole('button', { name: 'Бронь 12:00–13:00, Обед с клиентом. Редактировать' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Бронь 15:00–16:00, Без названия. Редактировать' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Бронь 16:30–18:00, Демо спринта. Редактировать' }),
    ).toBeInTheDocument();
  });

  it("shows tomorrow's bookings after 'Next day'", async () => {
    const user = userEvent.setup();
    renderApp({ now: NOW });
    await screen.findByRole('button', { name: /Стендап команды/ });

    await user.click(screen.getByRole('button', { name: 'Следующий день' }));

    expect(
      await screen.findByRole('button', {
        name: 'Бронь 10:00–11:00, Синк по дизайну. Редактировать',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Бронь 11:00–12:00, Интервью. Редактировать' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Бронь / })).toHaveLength(2);
  });
});
