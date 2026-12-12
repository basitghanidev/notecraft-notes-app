import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NoteCard from '../components/NoteCard';

describe('NoteCard', () => {
  const sampleNote = {
    id: 'n1',
    title: 'Design Review',
    content: '<p>Check contrast and typography</p>',
    category: 'Work',
    tags: ['ui', 'review'],
    status: 'active',
    isPinned: false,
    color: '#ffffff',
    updatedAt: '2026-12-10T08:00:00Z',
  };

  test('renders note details and triggers edit, pin, status cycle, and delete callbacks', async () => {
    const user = userEvent.setup();
    const onEdit = jest.fn();
    const onDelete = jest.fn();
    const onTogglePin = jest.fn();
    const onCycleStatus = jest.fn();

    render(
      <NoteCard
        note={sampleNote}
        onEdit={onEdit}
        onDelete={onDelete}
        onTogglePin={onTogglePin}
        onCycleStatus={onCycleStatus}
      />
    );

    expect(screen.getByText('Design Review')).toBeInTheDocument();
    expect(screen.getByText('#ui')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /pin note/i }));
    expect(onTogglePin).toHaveBeenCalledWith(sampleNote);

    await user.click(screen.getByRole('button', { name: /active/i }));
    expect(onCycleStatus).toHaveBeenCalledWith(sampleNote);

    await user.click(screen.getByRole('button', { name: /edit design review/i }));
    expect(onEdit).toHaveBeenCalledWith(sampleNote);

    await user.click(screen.getByRole('button', { name: /delete design review/i }));
    expect(onDelete).toHaveBeenCalledWith(sampleNote);
  });
});
