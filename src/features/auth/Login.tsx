import { Loader2, Lock, LogIn, Mail } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  validateLoginForm,
  type LoginFieldErrors,
  type LoginFormValues,
} from './auth.validation';
import { getSafeRedirectPath } from './authRedirect';
import { AuthCard } from './components/AuthCard';
import { AuthFormField } from './components/AuthFormField';
import { AuthLoadingScreen } from './components/AuthLoadingScreen';
import { useAuth } from './useAuth';

/**
 * Login page supporting email/password credentials and Google OAuth.
 */
export function Login() {
  const {
    isAuthenticated,
    initializing,
    loading,
    error,
    login,
    loginWithGoogle,
    clearError,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = getSafeRedirectPath(location.state);

  const [values, setValues] = useState<LoginFormValues>({
    email: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});

  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  if (initializing) {
    return <AuthLoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleFieldChange =
    (field: keyof LoginFormValues) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      const nextValue = event.target.value;
      setValues((prev) => ({ ...prev, [field]: nextValue }));
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
      if (error) {
        clearError();
      }
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationErrors = validateLoginForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    const authenticatedUser = await login(values);
    if (authenticatedUser) {
      navigate(redirectTo, { replace: true });
    }
  };

  const handleGoogleSignIn = async () => {
    const authenticatedUser = await loginWithGoogle();
    if (authenticatedUser) {
      navigate(redirectTo, { replace: true });
    }
  };

  return (
    <AuthCard
      title="Iniciar sesión"
      subtitle="Accede a tu cuenta de Patagonix Tech"
      error={error}
      loading={loading}
      onGoogleAuth={handleGoogleSignIn}
      footer={
        <>
          ¿Aún no tienes cuenta?{' '}
          <Link
            to="/register"
            className="font-semibold text-indigo-600 transition hover:text-indigo-500"
          >
            Crear cuenta
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthFormField
          id="login-email"
          name="email"
          type="email"
          label="Correo electrónico"
          placeholder="tu@correo.com"
          autoComplete="email"
          value={values.email}
          onChange={handleFieldChange('email')}
          error={fieldErrors.email}
          disabled={loading}
          icon={Mail}
        />

        <AuthFormField
          id="login-password"
          name="password"
          type="password"
          label="Contraseña"
          placeholder="••••••••"
          autoComplete="current-password"
          value={values.password}
          onChange={handleFieldChange('password')}
          error={fieldErrors.password}
          disabled={loading}
          icon={Lock}
          enablePasswordToggle
        />

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 focus:ring-2 focus:ring-indigo-300 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Ingresando...</span>
            </>
          ) : (
            <>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Iniciar sesión</span>
            </>
          )}
        </button>
      </form>
    </AuthCard>
  );
}
