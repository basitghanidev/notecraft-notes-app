import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NoteEditorModal from '../components/NoteEditorModal';

describe('NoteEditorModal', () => {
  test('submits new note payload with normalized tags and metadata', async () => {
    const user = userEvent.setup();
    const handleSave = jest.fn().mockResolvedValue();
    const handleCancel = jest.fn();

    render(
      <NoteEditorModal
        isOpen
        initialNote={null}
        onSave={handleSave}
        onCancel={handleCancel}
        saving={false}
      />
    );

    await user.type(screen.getByLabelText(/title/i), 'Architecture Notes');
    await user.selectOptions(screen.getByLabelText(/category/i), 'Work');
    await user.type(screen.getByLabelText(/tags/i), 'react, mysql');
    await user.click(screen.getByRole('button', { name: /pin note/i }));
    await user.click(screen.getByRole('button', { name: /save note/i }));

    await waitFor(() => {
      expect(handleSave).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Architecture Notes',
          category: 'Work',
          tags: ['react', 'mysql'],
          isPinned: true,
        })
      );
    });
  });

  test('populates existing note when editing and calls onCancel', async () => {
    const user = userEvent.setup();
    const handleCancel = jest.fn();

    render(
      <NoteEditorModal
        isOpen
        initialNote={{
          id: 'n1',
          title: 'Existing Note',
          content: '<p>Saved content</p>',
          category: 'Ideas',
          tags: ['ux'],
          color: '#dbeafe',
          status: 'completed',
          isPinned: false,
        }}
        onSave={jest.fn()}
        onCancel={handleCancel}
        saving={false}
      />
    );

    expect(screen.getByDisplayValue('Existing Note')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(handleCancel).toHaveBeenCalledTimes(1);
  });
});
