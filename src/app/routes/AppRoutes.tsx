import { Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from '../../components/layout/MainLayout';

function StartupHome() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Patagonix Tech
      </h1>
      <p className="mt-2 text-slate-600">
        Infraestructura base inicializada y lista para el desarrollo modular.
      </p>
    </section>
  );
}

/**
 * Declarative SPA route table for Patagonix Tech.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<StartupHome />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
