import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeleteConfirm } from './DeleteConfirm';

function setup(isDeleting = false) {
  const onConfirm = vi.fn();
  const utils = render(
    <DeleteConfirm start="10:00" end="11:00" isDeleting={isDeleting} onConfirm={onConfirm} />,
  );
  return { ...utils, onConfirm, user: userEvent.setup() };
}

describe('DeleteConfirm', () => {
  it('opens an inline question and focuses "Отмена"', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Удалить' }));

    expect(screen.getByRole('group', { name: 'Удалить бронь 10:00–11:00?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Отмена' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Удалить' })).not.toBeInTheDocument();
  });

  it('"Отмена" closes and returns focus to "Удалить"', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    await user.click(screen.getByRole('button', { name: 'Отмена' }));

    expect(screen.queryByText('Удалить бронь 10:00–11:00?')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Удалить' })).toHaveFocus();
  });

  it('Escape closes and returns focus to "Удалить"', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByText('Удалить бронь 10:00–11:00?')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Удалить' })).toHaveFocus();
  });

  it('confirming calls onConfirm', async () => {
    const { user, onConfirm } = setup();
    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    await user.click(screen.getByRole('button', { name: 'Да, удалить' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('shows progress and disables both buttons while deleting', async () => {
    const { user, rerender, onConfirm } = setup();
    await user.click(screen.getByRole('button', { name: 'Удалить' }));

    rerender(<DeleteConfirm start="10:00" end="11:00" isDeleting onConfirm={onConfirm} />);

    expect(screen.getByRole('button', { name: 'Удаление…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Отмена' })).toBeDisabled();
  });
});
