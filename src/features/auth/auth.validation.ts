const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const MIN_DISPLAY_NAME_LENGTH = 2;

export interface LoginFormValues {
  email: string;
  password: string;
}

export interface RegisterFormValues {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type LoginFieldErrors = Partial<Record<keyof LoginFormValues, string>>;
export type RegisterFieldErrors = Partial<Record<keyof RegisterFormValues, string>>;

export function validateEmail(email: string): string | undefined {
  const normalized = email.trim();
  if (!normalized) {
    return 'El correo electrónico es obligatorio.';
  }
  if (!EMAIL_PATTERN.test(normalized)) {
    return 'Ingresa un correo electrónico válido.';
  }
  return undefined;
}

export function validatePassword(password: string): string | undefined {
  if (!password) {
    return 'La contraseña es obligatoria.';
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  return undefined;
}

export function validateDisplayName(displayName: string): string | undefined {
  const normalized = displayName.trim();
  if (!normalized) {
    return 'El nombre completo es obligatorio.';
  }
  if (normalized.length < MIN_DISPLAY_NAME_LENGTH) {
    return `El nombre debe tener al menos ${MIN_DISPLAY_NAME_LENGTH} caracteres.`;
  }
  return undefined;
}

export function validateLoginForm(values: LoginFormValues): LoginFieldErrors {
  const errors: LoginFieldErrors = {};

  const emailError = validateEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(values.password);
  if (passwordError) {
    errors.password = passwordError;
  }

  return errors;
}

export function validateRegisterForm(values: RegisterFormValues): RegisterFieldErrors {
  const errors: RegisterFieldErrors = {};

  const nameError = validateDisplayName(values.displayName);
  if (nameError) {
    errors.displayName = nameError;
  }

  const emailError = validateEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }

  const passwordError = validatePassword(values.password);
  if (passwordError) {
    errors.password = passwordError;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Confirma tu contraseña.';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Las contraseñas no coinciden.';
  }

  return errors;
}
