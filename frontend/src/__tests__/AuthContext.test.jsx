import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { authApi } from '../services/notesApi';

jest.mock('../services/notesApi', () => ({
  authApi: {
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn(),
    getMe: jest.fn(),
  },
}));

function TestConsumer() {
  const { user, isAuthenticated, login, register, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-state">{isAuthenticated ? user.name : 'guest'}</span>
      <button type="button" onClick={() => login({ email: 'a@b.com', password: 'secret' })}>
        do-login
      </button>
      <button type="button" onClick={() => register({ name: 'Reg User', email: 'r@b.com', password: 'secret' })}>
        do-register
      </button>
      <button type="button" onClick={() => logout()}>
        do-logout
      </button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  test('supports login and logout transitions', async () => {
    const user = userEvent.setup();
    authApi.login.mockResolvedValue({
      token: 'tok-1',
      user: { id: 'u1', name: 'Login User', email: 'a@b.com' },
    });
    authApi.getMe.mockResolvedValue({
      user: { id: 'u1', name: 'Login User', email: 'a@b.com' },
    });
    authApi.logout.mockResolvedValue({ success: true });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-state')).toHaveTextContent('guest');

    await user.click(screen.getByRole('button', { name: 'do-login' }));
    await waitFor(() => expect(screen.getByTestId('auth-state')).toHaveTextContent('Login User'));
    expect(localStorage.getItem('notes_auth_token')).toBe('tok-1');

    await user.click(screen.getByRole('button', { name: 'do-logout' }));
    await waitFor(() => expect(screen.getByTestId('auth-state')).toHaveTextContent('guest'));
    expect(localStorage.getItem('notes_auth_token')).toBeNull();
  });

  test('supports user registration', async () => {
    const user = userEvent.setup();
    authApi.register.mockResolvedValue({
      token: 'tok-2',
      user: { id: 'u2', name: 'Reg User', email: 'r@b.com' },
    });
    authApi.getMe.mockResolvedValue({
      user: { id: 'u2', name: 'Reg User', email: 'r@b.com' },
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: 'do-register' }));
    await waitFor(() => expect(screen.getByTestId('auth-state')).toHaveTextContent('Reg User'));
    expect(localStorage.getItem('notes_auth_token')).toBe('tok-2');
  });
});
