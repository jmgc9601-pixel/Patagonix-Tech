import { Loader2, Lock, Mail, User, UserPlus } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  validateRegisterForm,
  type RegisterFieldErrors,
  type RegisterFormValues,
} from './auth.validation';
import { getSafeRedirectPath } from './authRedirect';
import { AuthCard } from './components/AuthCard';
import { AuthFormField } from './components/AuthFormField';
import { AuthLoadingScreen } from './components/AuthLoadingScreen';
import { useAuth } from './useAuth';

/**
 * Registration page creating new customer accounts in Firebase Auth and Firestore.
 */
export function Register() {
  const {
    isAuthenticated,
    initializing,
    loading,
    error,
    register,
    loginWithGoogle,
    clearError,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = getSafeRedirectPath(location.state);

  const [values, setValues] = useState<RegisterFormValues>({
    displayName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});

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
    (field: keyof RegisterFormValues) =>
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

    const validationErrors = validateRegisterForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    const registeredUser = await register({
      displayName: values.displayName,
      email: values.email,
      password: values.password,
    });

    if (registeredUser) {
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
      title="Crear cuenta"
      subtitle="Regístrate en Patagonix Tech para gestionar tu cuenta"
      error={error}
      loading={loading}
      onGoogleAuth={handleGoogleSignIn}
      googleButtonLabel="Registrarse con Google"
      footer={
        <>
          ¿Ya tienes una cuenta?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-600 transition hover:text-indigo-500"
          >
            Iniciar sesión
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <AuthFormField
          id="register-name"
          name="displayName"
          type="text"
          label="Nombre completo"
          placeholder="Ana Pérez"
          autoComplete="name"
          value={values.displayName}
          onChange={handleFieldChange('displayName')}
          error={fieldErrors.displayName}
          disabled={loading}
          icon={User}
        />

        <AuthFormField
          id="register-email"
          name="email"
          type="email"
          label="Correo electrónico"
          placeholder="ana@correo.com"
          autoComplete="email"
          value={values.email}
          onChange={handleFieldChange('email')}
          error={fieldErrors.email}
          disabled={loading}
          icon={Mail}
        />

        <AuthFormField
          id="register-password"
          name="password"
          type="password"
          label="Contraseña"
          placeholder="Mínimo 6 caracteres"
          autoComplete="new-password"
          value={values.password}
          onChange={handleFieldChange('password')}
          error={fieldErrors.password}
          disabled={loading}
          icon={Lock}
          enablePasswordToggle
        />

        <AuthFormField
          id="register-confirm-password"
          name="confirmPassword"
          type="password"
          label="Confirmar contraseña"
          placeholder="Repite tu contraseña"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={handleFieldChange('confirmPassword')}
          error={fieldErrors.confirmPassword}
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
              <span>Creando cuenta...</span>
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Crear cuenta</span>
            </>
          )}
        </button>
      </form>
    </AuthCard>
  );
}
