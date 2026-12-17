import { screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { server } from '../../mocks/node';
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

describe('schedule states', () => {
  it('shows a busy skeleton while loading', async () => {
    server.use(
      http.get('/api/bookings', async () => {
        await delay(50);
        return HttpResponse.json([]);
      }),
    );
    renderApp({ now: NOW });

    const busy = screen.getByText('Загрузка расписания…').closest('[aria-busy="true"]');
    expect(busy).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Свободно / })).toHaveLength(0);

    expect(await screen.findAllByRole('button', { name: /^Свободно / })).not.toHaveLength(0);
    expect(screen.queryByText('Загрузка расписания…')).not.toBeInTheDocument();
  });

  it('shows a server error and recovers on retry', async () => {
    const user = userEvent.setup();
    server.use(
      http.get('/api/bookings', () =>
        HttpResponse.json({ code: 'INTERNAL', message: 'Boom' }, { status: 500 }),
      ),
    );
    renderApp({ now: NOW });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Сервер временно недоступен. Попробуйте ещё раз.');
    expect(screen.queryAllByRole('button', { name: /^Свободно / })).toHaveLength(0);

    server.resetHandlers();
    await user.click(within(alert).getByRole('button', { name: 'Повторить' }));

    expect(await screen.findByRole('button', { name: /Стендап команды/ })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a network error message', async () => {
    server.use(http.get('/api/bookings', () => HttpResponse.error()));
    renderApp({ now: NOW });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Нет соединения с сервером. Проверьте подключение и попробуйте снова.',
    );
  });

  it('shows an empty note and all free slots for a date without bookings', async () => {
    renderApp({ now: NOW, url: '/?date=2026-12-20' });

    expect(await screen.findByText('На эту дату бронирований нет')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Свободно / })).toHaveLength(18);
  });

  it('uses a past-tense empty note for a past date', async () => {
    renderApp({ now: NOW, url: '/?date=2026-12-10' });
    expect(await screen.findByText('В этот день бронирований не было')).toBeInTheDocument();
  });

  it('shows a refreshing indicator during a background refetch', async () => {
    const { queryClient } = renderApp({ now: NOW });
    await screen.findByRole('button', { name: /Стендап команды/ });

    server.use(
      http.get('/api/bookings', async () => {
        await delay(50);
        return HttpResponse.json([]);
      }),
    );
    void queryClient.invalidateQueries();

    expect(await screen.findByRole('status')).toHaveTextContent('Обновление…');
    // Data stays visible while refreshing.
    expect(screen.getByRole('button', { name: /Стендап команды/ })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(''));
  });
});

describe('booking panel', () => {
  it('clicking a free slot fills start and end and focuses end', async () => {
    const user = userEvent.setup();
    renderApp({ now: NOW });
    const panel = screen.getByRole('complementary', { name: 'Новая бронь' });
    await screen.findByRole('button', { name: /Стендап команды/ });

    await user.click(
      screen.getByRole('button', { name: 'Свободно 13:00–13:30. Выбрать как начало' }),
    );

    expect(within(panel).getByLabelText('Начало')).toHaveValue('13:00');
    const end = within(panel).getByLabelText('Окончание');
    expect(end).toHaveValue('13:30');
    expect(end).toHaveFocus();
  });
});

describe('booking form availability', () => {
  it('disables the form on a past date', async () => {
    renderApp({ now: NOW, url: '/?date=2026-12-16' });
    const panel = screen.getByRole('complementary', { name: 'Новая бронь' });

    expect(within(panel).getByText('Нельзя бронировать на прошедшую дату')).toBeInTheDocument();
    expect(within(panel).getByLabelText('Начало')).toBeDisabled();
    expect(within(panel).getByLabelText('Окончание')).toBeDisabled();
    expect(within(panel).getByLabelText('Название')).toBeDisabled();
    expect(within(panel).getByRole('button', { name: 'Забронировать' })).toBeDisabled();
  });

  it('disables submit with a hint while the schedule is loading', async () => {
    server.use(
      http.get('/api/bookings', async () => {
        await delay(50);
        return HttpResponse.json([]);
      }),
    );
    renderApp({ now: NOW });
    const panel = screen.getByRole('complementary', { name: 'Новая бронь' });

    expect(within(panel).getByText('Дождитесь загрузки расписания')).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Забронировать' })).toBeDisabled();

    await waitFor(() =>
      expect(within(panel).queryByText('Дождитесь загрузки расписания')).not.toBeInTheDocument(),
    );
  });
});
