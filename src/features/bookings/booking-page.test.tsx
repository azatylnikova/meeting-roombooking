import { screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { devControls } from '../../mocks/dev-controls';
import { server } from '../../mocks/node';
import { bookingStore } from '../../mocks/store';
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

    const schedule = screen.getByRole('region', { name: 'Расписание на 17 декабря' });
    // Live regions are always rendered: wait for the text, not for the element.
    await waitFor(() =>
      expect(within(schedule).getByRole('status')).toHaveTextContent('Обновление…'),
    );
    // Data stays visible while refreshing.
    expect(screen.getByRole('button', { name: /Стендап команды/ })).toBeInTheDocument();
    await waitFor(() => expect(within(schedule).getByRole('status')).toBeEmptyDOMElement());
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

describe('creating a booking', () => {
  async function fillForm(user: ReturnType<typeof userEvent.setup>) {
    const panel = screen.getByRole('complementary', { name: 'Новая бронь' });
    await screen.findByRole('button', { name: /Стендап команды/ });
    await user.click(
      screen.getByRole('button', { name: 'Свободно 13:00–13:30. Выбрать как начало' }),
    );
    const end = within(panel).getByLabelText('Окончание');
    expect(end).toHaveFocus();
    await user.selectOptions(end, '14:00');
    await user.type(within(panel).getByLabelText('Название'), 'Ревью');
    return panel;
  }

  it('creates a booking end to end (SPEC §13.2 #2)', async () => {
    const user = userEvent.setup();
    renderApp({ now: NOW });
    const panel = await fillForm(user);

    await user.click(within(panel).getByRole('button', { name: 'Забронировать' }));

    // Live regions are always rendered: wait for the text, not for the element.
    await waitFor(() =>
      expect(within(panel).getByRole('status')).toHaveTextContent('Бронь 13:00–14:00 создана'),
    );
    expect(
      await screen.findByRole('button', { name: 'Бронь 13:00–14:00, Ревью. Редактировать' }),
    ).toBeInTheDocument();
    expect(within(panel).getByLabelText('Начало')).toHaveValue('');
    expect(within(panel).getByLabelText('Окончание')).toHaveValue('');
    expect(within(panel).getByLabelText('Название')).toHaveValue('');
    expect(within(panel).getByRole('heading', { level: 2, name: 'Новая бронь' })).toHaveFocus();
  });

  it('keeps the values and shows an alert on a server error', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('/api/bookings', () =>
        HttpResponse.json({ code: 'INTERNAL', message: 'Boom' }, { status: 500 }),
      ),
    );
    renderApp({ now: NOW });
    const panel = await fillForm(user);

    await user.click(within(panel).getByRole('button', { name: 'Забронировать' }));

    expect(await within(panel).findByRole('alert')).toHaveTextContent(
      'Сервер временно недоступен. Попробуйте ещё раз.',
    );
    expect(within(panel).getByLabelText('Начало')).toHaveValue('13:00');
    expect(within(panel).getByLabelText('Окончание')).toHaveValue('14:00');
    expect(within(panel).getByLabelText('Название')).toHaveValue('Ревью');
  });

  it('hides the alert when a field changes', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('/api/bookings', () =>
        HttpResponse.json({ code: 'INTERNAL', message: 'Boom' }, { status: 500 }),
      ),
    );
    renderApp({ now: NOW });
    const panel = await fillForm(user);
    await user.click(within(panel).getByRole('button', { name: 'Забронировать' }));
    await within(panel).findByRole('alert');

    await user.type(within(panel).getByLabelText('Название'), '!');

    expect(within(panel).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the values and shows an alert on a network error', async () => {
    const user = userEvent.setup();
    server.use(http.post('/api/bookings', () => HttpResponse.error()));
    renderApp({ now: NOW });
    const panel = await fillForm(user);

    await user.click(within(panel).getByRole('button', { name: 'Забронировать' }));

    expect(await within(panel).findByRole('alert')).toHaveTextContent(
      'Нет соединения с сервером. Проверьте подключение и попробуйте снова.',
    );
    expect(within(panel).getByLabelText('Начало')).toHaveValue('13:00');
    expect(within(panel).getByLabelText('Окончание')).toHaveValue('14:00');
    expect(within(panel).getByLabelText('Название')).toHaveValue('Ревью');
  });

  it('shows a busy state while saving', async () => {
    const user = userEvent.setup();
    server.use(
      http.post('/api/bookings', async () => {
        await delay(100);
        return HttpResponse.json({ code: 'INTERNAL', message: 'Boom' }, { status: 500 });
      }),
    );
    renderApp({ now: NOW });
    const panel = await fillForm(user);

    await user.click(within(panel).getByRole('button', { name: 'Забронировать' }));

    const saving = within(panel).getByRole('button', { name: 'Сохранение…' });
    expect(saving).toBeDisabled();
    expect(saving.closest('form')).toHaveAttribute('aria-busy', 'true');
    expect(within(panel).getByLabelText('Начало')).toHaveValue('13:00');
    await within(panel).findByRole('alert');
  });

  it('highlights the created booking in the grid', async () => {
    const user = userEvent.setup();
    renderApp({ now: NOW });
    const panel = await fillForm(user);

    await user.click(within(panel).getByRole('button', { name: 'Забронировать' }));

    const created = await screen.findByRole('button', {
      name: 'Бронь 13:00–14:00, Ревью. Редактировать',
    });
    expect(created.className).toMatch(/highlight/);
  });
});

describe('409 conflict (SPEC §13.2 #3)', () => {
  async function submitBooking(user: ReturnType<typeof userEvent.setup>) {
    const panel = screen.getByRole('complementary', { name: 'Новая бронь' });
    await screen.findByRole('button', { name: /Стендап команды/ });
    await user.click(
      screen.getByRole('button', { name: 'Свободно 13:00–13:30. Выбрать как начало' }),
    );
    await user.selectOptions(within(panel).getByLabelText('Окончание'), '14:00');
    await user.type(within(panel).getByLabelText('Название'), 'Важная встреча');
    await user.click(within(panel).getByRole('button', { name: 'Забронировать' }));
    return panel;
  }

  async function expectConflictState(panel: HTMLElement) {
    const alert = await within(panel).findByRole('alert');
    expect(alert).toHaveTextContent('только что заняли');
    expect(alert).toHaveTextContent('13:00–13:30');

    // The user's input is untouched.
    expect(within(panel).getByLabelText('Начало')).toHaveValue('13:00');
    expect(within(panel).getByLabelText('Окончание')).toHaveValue('14:00');
    expect(within(panel).getByLabelText('Название')).toHaveValue('Важная встреча');

    // The other booking appears in the grid, marked as the conflict.
    const clash = await screen.findByRole('button', { name: /^Бронь 13:00–13:30, / });
    expect(within(clash).getByText('Конфликт')).toBeInTheDocument();
    expect(clash.className).toMatch(/conflict/);

    // Client validation now reports the overlap and blocks submitting.
    await waitFor(() =>
      expect(within(panel).getByRole('button', { name: 'Забронировать' })).toBeDisabled(),
    );
    const start = within(panel).getByLabelText('Начало');
    expect(start).toHaveAttribute('aria-invalid', 'true');
    const errorId = start.getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(errorId)).toHaveTextContent('13:00–13:30');
    return clash;
  }

  it('keeps the input, shows the clash and recovers after changing start', async () => {
    const user = userEvent.setup();
    devControls.setConflictNext(true);
    renderApp({ now: NOW });

    const panel = await submitBooking(user);
    const clash = await expectConflictState(panel);
    expect(clash).toHaveAccessibleName(/Занято другим пользователем/);
    expect(within(panel).getByLabelText('Начало')).toHaveDisplayValue('13:00 (недоступно)');

    await user.selectOptions(within(panel).getByLabelText('Начало'), '14:00');

    expect(within(panel).queryByRole('alert')).not.toBeInTheDocument();
    expect(within(clash).queryByText('Конфликт')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(within(panel).getByRole('button', { name: 'Забронировать' })).toBeEnabled(),
    );
  });

  it('keeps the alert when only the title changes', async () => {
    const user = userEvent.setup();
    devControls.setConflictNext(true);
    renderApp({ now: NOW });
    const panel = await submitBooking(user);
    await within(panel).findByRole('alert');

    await user.type(within(panel).getByLabelText('Название'), '!');

    expect(within(panel).getByRole('alert')).toHaveTextContent('только что заняли');
  });

  it('handles a booking made in another tab the same way', async () => {
    const user = userEvent.setup();
    renderApp({ now: NOW });
    await screen.findByRole('button', { name: /Стендап команды/ });

    // Another tab writes straight into the shared localStorage.
    bookingStore.insert({
      date: '2026-12-17',
      start: '13:00',
      end: '13:30',
      title: 'Из другой вкладки',
    });

    const panel = await submitBooking(user);
    const clash = await expectConflictState(panel);
    expect(clash).toHaveAccessibleName(/Из другой вкладки/);
  });
});
