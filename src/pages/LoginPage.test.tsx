import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LoginPage } from './LoginPage';

const loginMock = vi.fn();

vi.mock('../features/auth/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isLoading: false,
    login: loginMock,
    register: vi.fn(),
    logout: vi.fn(),
  }),
}));

describe('LoginPage', () => {
  it('renders email and password fields', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Електронна пошта')).toBeTruthy();
    expect(screen.getByLabelText('Пароль')).toBeTruthy();
  });

  it('calls login with the entered credentials on submit', async () => {
    loginMock.mockResolvedValueOnce(undefined);
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Електронна пошта'), {
      target: { value: 'test@example.test' },
    });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'Demo12345!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Увійти' }));

    await waitFor(() => expect(loginMock).toHaveBeenCalledWith('test@example.test', 'Demo12345!'));
  });

  it('shows an error message when login fails', async () => {
    loginMock.mockRejectedValueOnce(new Error('fail'));
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Електронна пошта'), {
      target: { value: 'test@example.test' },
    });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Увійти' }));

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
  });
});
