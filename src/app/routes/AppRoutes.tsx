import { ShieldAlert, ShieldCheck, UserCheck } from 'lucide-react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../../components/layout/MainLayout';
import { AdminRoute } from '../../features/auth/AdminRoute';
import { Login } from '../../features/auth/Login';
import { ProtectedRoute } from '../../features/auth/ProtectedRoute';
import { Register } from '../../features/auth/Register';
import { useAuth } from '../../features/auth/useAuth';

function StartupHome() {
  const { user, isAuthenticated, isAdmin } = useAuth();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Patagonix Tech
      </h1>
      <p className="mt-2 text-slate-600">
        Infraestructura base inicializada y lista para el desarrollo modular.
      </p>

      {isAuthenticated && user ? (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <UserCheck className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>
            Sesión iniciada como{' '}
            <strong>{user.displayName || user.email}</strong> (rol:{' '}
            <code className="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold">
              {user.role}
            </code>
            ).
          </span>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <Link
              to="/profile"
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-300 transition hover:bg-emerald-100"
            >
              Ver perfil
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                Panel admin
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/login"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Iniciar sesión
          </Link>
          <Link
            to="/register"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Crear cuenta
          </Link>
        </div>
      )}
    </section>
  );
}

function ProfilePage() {
  const { user, profile } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Mi perfil</h1>
          <p className="mt-1 text-sm text-slate-600">
            Información de tu cuenta autenticada en Patagonix Tech.
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
          {user.role}
        </span>
      </div>

      <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-medium text-slate-500">Nombre</dt>
          <dd className="mt-1 font-semibold text-slate-900">
            {user.displayName || 'Sin nombre definido'}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Correo electrónico</dt>
          <dd className="mt-1 font-semibold text-slate-900">{user.email}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">UID</dt>
          <dd className="mt-1 font-mono text-xs text-slate-700">{user.uid}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Registro</dt>
          <dd className="mt-1 text-slate-700">
            {profile?.createdAt ?? 'No disponible'}
          </dd>
        </div>
      </dl>
    </section>
  );
}

function AdminPage() {
  const { user } = useAuth();

  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-3">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Panel de administración
          </h1>
          <p className="text-sm text-slate-600">
            Área protegida exclusivamente para usuarios con rol{' '}
            <code>admin</code>.
          </p>
        </div>
      </div>

      <p className="mt-5 text-sm text-slate-600">
        Sesión administrativa verificada para{' '}
        <strong className="text-slate-900">{user?.email}</strong>.
      </p>
    </section>
  );
}

function UnauthorizedPage() {
  return (
    <section className="mx-auto w-full max-w-lg rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm sm:p-8">
      <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <ShieldAlert className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-slate-900">
        Acceso restringido
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        No cuentas con permisos de administrador para acceder a esta sección.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
      >
        Volver al inicio
      </Link>
    </section>
  );
}

/**
 * Declarative SPA route table with public, protected, and admin-only routes.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        {/* Rutas públicas */}
        <Route path="/" element={<StartupHome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Rutas privadas para usuarios autenticados */}
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* Rutas exclusivas de administración */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
