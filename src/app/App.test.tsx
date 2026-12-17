import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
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
});
