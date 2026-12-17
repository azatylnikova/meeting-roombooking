import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';

describe('App', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 17, 10, 0));
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the app title as a level 1 heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Переговорная' })).toBeInTheDocument();
  });

  it('renders banner, main and named complementary landmarks', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Новая бронь' })).toBeInTheDocument();
  });

  it("shows the schedule title for today's date", () => {
    render(<App />);
    expect(screen.getByRole('region', { name: 'Расписание на 17 декабря' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Расписание на 17 декабря' }),
    ).toBeInTheDocument();
  });

  it('renders the slot grid inside the schedule section', () => {
    render(<App />);
    const schedule = screen.getByRole('region', { name: 'Расписание на 17 декабря' });
    // now = 10:00: slots 09:00, 09:30, 10:00 are past
    expect(within(schedule).getAllByRole('button', { name: /^Свободно / })).toHaveLength(15);
    expect(within(schedule).getAllByText('Прошло')).toHaveLength(3);
  });

  it('shows the schedule title for the date from the URL', () => {
    window.history.replaceState({}, '', '/?date=2026-12-20');
    render(<App />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Расписание на 20 декабря' }),
    ).toBeInTheDocument();
  });

  it('"Next day" changes the schedule title and the URL', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Следующий день' }));

    expect(
      screen.getByRole('heading', { level: 2, name: 'Расписание на 18 декабря' }),
    ).toBeInTheDocument();
    expect(window.location.search).toBe('?date=2026-12-18');
  });
});
