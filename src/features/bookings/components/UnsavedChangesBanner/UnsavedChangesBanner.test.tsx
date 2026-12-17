import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UnsavedChangesBanner } from './UnsavedChangesBanner';

describe('UnsavedChangesBanner', () => {
  it('is an alert with the message and both actions', async () => {
    const onGo = vi.fn();
    const onStay = vi.fn();
    const user = userEvent.setup();
    render(<UnsavedChangesBanner onGo={onGo} onStay={onStay} />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Есть несохранённые изменения.');

    await user.click(screen.getByRole('button', { name: 'Перейти' }));
    expect(onGo).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Остаться' }));
    expect(onStay).toHaveBeenCalledTimes(1);
  });
});
