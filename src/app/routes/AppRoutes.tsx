import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../../components/layout/MainLayout';
import { AdminDashboardPage } from '../../features/admin/AdminDashboardPage';
import { AdminRoute } from '../../features/auth/AdminRoute';
import { Login } from '../../features/auth/Login';
import { ProtectedRoute } from '../../features/auth/ProtectedRoute';
import { Register } from '../../features/auth/Register';
import { useAuth } from '../../features/auth/useAuth';
import { ProductCatalogPage } from '../../features/products/ProductCatalogPage';
import { ProductDetailPage } from '../../features/products/ProductDetailPage';
import { CartPage } from '../../features/cart/CartPage';
import { OrderDetailPage } from '../../features/orders/OrderDetailPage';
import { OrderHistoryPage } from '../../features/orders/OrderHistoryPage';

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
        <Route path="/" element={<ProductCatalogPage />} />
        <Route path="/products/:productId" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        {/* Rutas privadas para usuarios autenticados */}
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/orders" element={<OrderHistoryPage />} />
          <Route path="/orders/:orderId" element={<OrderDetailPage />} />
        </Route>

        {/* Rutas exclusivas de administración */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
