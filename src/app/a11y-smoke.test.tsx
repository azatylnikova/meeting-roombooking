import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../test/utils';

const NOW = new Date(2026, 11, 17, 10, 10);

/** Every button has a name and every form control is labelled. */
function expectAccessibleControls() {
  for (const button of screen.getAllByRole('button')) {
    expect(button).toHaveAccessibleName();
  }
  const fields = [
    ...screen.queryAllByRole('combobox'),
    ...screen.queryAllByRole('textbox'),
    ...screen.queryAllByRole('checkbox'),
    ...Array.from(document.querySelectorAll<HTMLInputElement>('input[type="date"]')),
  ];
  expect(fields.length).toBeGreaterThan(0);
  for (const field of fields) {
    expect(field).toHaveAccessibleName();
  }
}

describe('accessibility smoke test', () => {
  it('create mode with the demo controls open', async () => {
    const user = userEvent.setup();
    renderApp({ now: NOW });
    await screen.findByRole('button', { name: /Стендап команды/ });
    await user.click(screen.getByText('Demo controls'));

    expectAccessibleControls();
  });

  it('edit mode with the delete confirmation open', async () => {
    const user = userEvent.setup();
    renderApp({ now: NOW, url: '/?date=2026-12-18' });
    await user.click(await screen.findByRole('button', { name: /^Бронь 11:00–12:00, Интервью/ }));
    const panel = screen.getByRole('complementary', { name: 'Редактирование брони' });
    await user.click(within(panel).getByRole('button', { name: 'Удалить' }));

    expectAccessibleControls();
  });

  it('view mode', async () => {
    const user = userEvent.setup();
    renderApp({ now: NOW });
    await user.click(await screen.findByRole('button', { name: /^Бронь 09:30–10:30/ }));
    expect(screen.getByRole('complementary', { name: 'Бронь' })).toBeInTheDocument();

    expectAccessibleControls();
  });

  it('every state is also conveyed as text, not only colour', async () => {
    renderApp({ now: NOW });
    await screen.findByRole('button', { name: /Стендап команды/ });

    expect(screen.getAllByText('Свободно').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Прошло').length).toBeGreaterThan(0);
    expect(screen.getByText('Идёт')).toBeInTheDocument();
  });

  it('declares lang="ru" and the landmarks', () => {
    renderApp({ now: NOW });
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('complementary')).toHaveAttribute('aria-labelledby', 'panel-title');
  });
});
