import { render, screen } from '@testing-library/react';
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
