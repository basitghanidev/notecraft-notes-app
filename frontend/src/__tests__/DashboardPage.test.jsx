import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DashboardPage from '../pages/DashboardPage';
import { useAuth } from '../context/AuthContext';
import { notesApi, authApi } from '../services/notesApi';

jest.mock('socket.io-client', () => ({
  io: () => ({
    on: jest.fn(),
    disconnect: jest.fn(),
  }),
}));

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../services/notesApi', () => ({
  notesApi: {
    list: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    exportNotes: jest.fn(),
    importNotes: jest.fn(),
  },
  authApi: {
    getMe: jest.fn(),
    updateProfile: jest.fn(),
  },
}));

describe('DashboardPage', () => {
  const mockLogout = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    window.confirm = jest.fn(() => true);
    useAuth.mockReturnValue({
      user: { id: 'u1', name: 'Basit Ghani', email: 'basit@example.com', avatarColor: '#4f46e5' },
      token: 'jwt-token',
      logout: mockLogout,
      refreshUser: jest.fn(),
    });
    notesApi.list.mockResolvedValue([
      {
        id: 'n1',
        title: 'Release Checklist',
        content: '<p>Run Mocha and Jest tests</p>',
        category: 'Work',
        tags: ['qa', 'release'],
        status: 'active',
        isPinned: true,
        color: '#ffffff',
        updatedAt: '2026-12-12T10:00:00Z',
      },
    ]);
    authApi.getMe.mockResolvedValue({
      user: { id: 'u1', name: 'Basit Ghani', email: 'basit@example.com' },
      stats: { totalNotes: 1, pinnedNotes: 1, completedNotes: 0 },
      recentActivity: [],
    });
  });

  test('fetches and displays user notes, creates a note, and deletes a note', async () => {
    const user = userEvent.setup();
    notesApi.create.mockResolvedValue({
      id: 'n2',
      title: 'Second Note',
      content: '<p>Created</p>',
      category: 'General',
      tags: [],
      status: 'active',
      isPinned: false,
      color: '#ffffff',
    });
    notesApi.remove.mockResolvedValue({ success: true });

    render(<DashboardPage />);

    expect(await screen.findByText('Release Checklist')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /new note/i }));
    await user.type(screen.getByLabelText(/title/i), 'Second Note');
    await user.click(screen.getByRole('button', { name: /save note/i }));

    expect(await screen.findByText('Second Note')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /delete release checklist/i }));
    await waitFor(() => {
      expect(notesApi.remove).toHaveBeenCalledWith('n1');
      expect(screen.queryByText('Release Checklist')).not.toBeInTheDocument();
    });
  });

  test('opens user profile modal and triggers logout', async () => {
    const user = userEvent.setup();
    render(<DashboardPage />);

    await screen.findByText('Release Checklist');
    await user.click(screen.getByRole('button', { name: /open user profile/i }));

    expect(await screen.findByRole('dialog', { name: /user profile/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /log out/i }));
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
