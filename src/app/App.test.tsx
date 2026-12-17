import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../test/utils';

const NOW = new Date(2026, 11, 17, 10, 0);

describe('App', () => {
  it('renders the app title as a level 1 heading', () => {
    renderApp({ now: NOW });
    expect(screen.getByRole('heading', { level: 1, name: 'Переговорная' })).toBeInTheDocument();
  });

  it('renders banner, main and named complementary landmarks', () => {
    renderApp({ now: NOW });
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Новая бронь' })).toBeInTheDocument();
  });

  it("shows the schedule title for today's date", () => {
    renderApp({ now: NOW });
    expect(screen.getByRole('region', { name: 'Расписание на 17 декабря' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Расписание на 17 декабря' }),
    ).toBeInTheDocument();
  });

  it('renders the slot grid inside the schedule section', async () => {
    // A future date without seed bookings: all 18 slots are free.
    renderApp({ now: NOW, url: '/?date=2026-12-20' });
    const schedule = screen.getByRole('region', { name: 'Расписание на 20 декабря' });
    expect(await within(schedule).findAllByRole('button', { name: /^Свободно / })).toHaveLength(18);
  });

  it('shows the schedule title for the date from the URL', () => {
    renderApp({ now: NOW, url: '/?date=2026-12-20' });
    expect(
      screen.getByRole('heading', { level: 2, name: 'Расписание на 20 декабря' }),
    ).toBeInTheDocument();
  });

  it('"Next day" changes the schedule title and the URL', async () => {
    const user = userEvent.setup();
    renderApp({ now: NOW });

    await user.click(screen.getByRole('button', { name: 'Следующий день' }));

    expect(
      screen.getByRole('heading', { level: 2, name: 'Расписание на 18 декабря' }),
    ).toBeInTheDocument();
    expect(window.location.search).toBe('?date=2026-12-18');
  });
});
