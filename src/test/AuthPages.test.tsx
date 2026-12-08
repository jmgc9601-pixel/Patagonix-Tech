import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../features/auth/AuthContext';
import type { AuthContextValue, User } from '../features/auth/auth.types';
import { Login } from '../features/auth/Login';
import { Register } from '../features/auth/Register';

function createAuthValue(
  overrides?: Partial<AuthContextValue>,
): AuthContextValue {
  return {
    user: null,
    profile: null,
    role: null,
    isAuthenticated: false,
    isAdmin: false,
    initializing: false,
    loading: false,
    error: null,
    login: vi.fn().mockResolvedValue(null),
    register: vi.fn().mockResolvedValue(null),
    loginWithGoogle: vi.fn().mockResolvedValue(null),
    logout: vi.fn().mockResolvedValue(undefined),
    refreshSession: vi.fn().mockResolvedValue(null),
    clearError: vi.fn(),
    ...overrides,
  };
}

const sampleCustomer: User = {
  uid: 'cust-1',
  email: 'cliente@patagonix.tech',
  displayName: 'Cliente Demo',
  photoURL: null,
  role: 'customer',
  isAdmin: false,
};

describe('Login & Register pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates login fields before calling login and navigates on success', async () => {
    const loginMock = vi.fn().mockResolvedValue(sampleCustomer);
    const value = createAuthValue({ login: loginMock });

    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter
          initialEntries={[
            { pathname: '/login', state: { from: { pathname: '/profile' } } },
          ]}
        >
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/profile" element={<p>Perfil privado</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    const submitBtn = screen.getByRole('button', { name: 'Iniciar sesión' });
    fireEvent.submit(submitBtn.closest('form')!);

    expect(
      screen.getByText('El correo electrónico es obligatorio.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('La contraseña es obligatoria.'),
    ).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'cliente@patagonix.tech' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: '123456' },
    });

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: 'cliente@patagonix.tech',
        password: '123456',
      });
    });

    expect(await screen.findByText('Perfil privado')).toBeInTheDocument();
  });

  it('triggers Google sign-in from Login and navigates on success', async () => {
    const loginWithGoogleMock = vi.fn().mockResolvedValue(sampleCustomer);
    const value = createAuthValue({ loginWithGoogle: loginWithGoogleMock });

    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<p>Inicio autenticado</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Continuar con Google' }),
    );

    await waitFor(() => {
      expect(loginWithGoogleMock).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText('Inicio autenticado')).toBeInTheDocument();
  });

  it('displays auth error banner and loading state on Login', () => {
    const value = createAuthValue({
      loading: true,
      error: 'Correo electrónico o contraseña incorrectos.',
    });

    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<Login />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Correo electrónico o contraseña incorrectos.',
    );
    expect(screen.getByRole('button', { name: 'Ingresando...' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Continuar con Google' }),
    ).toBeDisabled();
  });

  it('validates registration form including password confirmation and submits cleanly', async () => {
    const registerMock = vi.fn().mockResolvedValue(sampleCustomer);
    const value = createAuthValue({ register: registerMock });

    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={['/register']}>
          <Routes>
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<p>Inicio Patagonix</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    fireEvent.change(screen.getByLabelText('Nombre completo'), {
      target: { value: 'Ana Pérez' },
    });
    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'ana@patagonix.tech' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'Password123' },
    });
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: 'Different123' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      screen.getByText('Las contraseñas no coinciden.'),
    ).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: 'Password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        displayName: 'Ana Pérez',
        email: 'ana@patagonix.tech',
        password: 'Password123',
      });
    });

    expect(await screen.findByText('Inicio Patagonix')).toBeInTheDocument();
  });
});
