import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProfileModal from '../components/ProfileModal';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/notesApi';

jest.mock('../context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../services/notesApi', () => ({
  authApi: {
    getMe: jest.fn(),
    updateProfile: jest.fn(),
  },
}));

describe('ProfileModal', () => {
  test('renders user details, stats, activity, updates name, and logs out', async () => {
    const user = userEvent.setup();
    const mockLogout = jest.fn();
    const mockRefreshUser = jest.fn();

    useAuth.mockReturnValue({
      user: {
        id: 'u1',
        name: 'Basit Ghani',
        email: 'basit@example.com',
        avatarColor: '#4f46e5',
        createdAt: '2026-01-10T00:00:00Z',
      },
      logout: mockLogout,
      refreshUser: mockRefreshUser,
    });

    authApi.getMe.mockResolvedValue({
      stats: { totalNotes: 8, pinnedNotes: 3, completedNotes: 4 },
      recentActivity: [
        { id: 1, action: 'NOTE_CREATED', created_at: '2026-12-12T08:00:00Z' },
      ],
    });
    authApi.updateProfile.mockResolvedValue({
      user: { id: 'u1', name: 'Basit G.', email: 'basit@example.com', avatarColor: '#4f46e5' },
    });

    render(<ProfileModal isOpen onClose={jest.fn()} />);

    expect(await screen.findByText('8')).toBeInTheDocument();
    expect(screen.getByText('NOTE CREATED')).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/display name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Basit G.');
    await user.click(screen.getByRole('button', { name: /update/i }));

    await waitFor(() => {
      expect(authApi.updateProfile).toHaveBeenCalledWith({ name: 'Basit G.' });
      expect(mockRefreshUser).toHaveBeenCalled();
    });

    await user.click(screen.getByRole('button', { name: /log out/i }));
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
