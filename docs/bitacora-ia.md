# Bitácora de IA — Patagonix Tech

Registro cronológico de las sesiones de desarrollo asistidas por IA para trazabilidad técnica del proyecto académico **Patagonix Tech**.

---

## Sesión 1 — 2026-12-04 — Inicialización de infraestructura base

- **Objetivo:** Configurar la base SPA con React 18, TypeScript strict, Vite, TailwindCSS v4, React Router DOM 7, Firebase SDK 13, Lucide React, Vitest y React Testing Library.
- **Decisiones clave:**
  - Se fijaron `react@18.3.1` y `react-dom@18.3.1` (y sus `@types/*@18.3.1`) reemplazando React 19 del template inicial de `create-vite`.
  - Se configuró TailwindCSS v4 mediante `@tailwindcss/vite` y `@import "tailwindcss";` en `src/index.css`.
  - Se activó `strict: true` en `tsconfig.app.json` y `tsconfig.node.json`, junto con `strictImportMetaEnv` en `src/vite-env.d.ts` y regla `@typescript-eslint/no-explicit-any: 'error'` en `eslint.config.js`.
  - Se creó `.env.example` sin valores reales y se aseguró la exclusión de `.env` en `.gitignore`.
  - Se implementó inicialización perezosa y segura de Firebase en `src/services/firebase/firebaseConfig.ts` sin credenciales ficticias.
- **Validaciones:** `npm.cmd install`, `npm.cmd run build`, `npm.cmd run lint` y `npm.cmd test` (2/2 tests iniciales aprobados).

---

## Sesión 2 — 2026-12-04 — Cierre de inicialización, auditoría y Git

- **Objetivo:** Auditar vulnerabilidades, verificar compatibilidad de versiones/Node.js, documentar el arranque en `README.md` y realizar el commit inicial en Git.
- **Hallazgos y decisiones:**
  - `npm.cmd audit` reportó 4 vulnerabilidades `high` originadas en `@grpc/grpc-js@1.9.16` (dependencia transitiva de `@firebase/firestore@4.20.0`). Se comprobó que `@firebase/firestore` utiliza `@grpc/grpc-js` únicamente en su entrada Node.js y no forma parte del bundle cliente generado por Vite (`dist/assets/*.js`). Se descartó `npm audit fix --force` porque degradaría `firebase` a `9.14.0`.
  - Se verificó compatibilidad de Node.js `v24.19.0` frente al requisito más estricto del árbol (`>=24.12.0` en `@firebase/firestore`).
  - Se inicializó Git en rama `main` con el commit `ace6313` (`chore: initialize ecommerce project`).

---

## Sesión 3 — 2026-12-04 — Módulo completo de autenticación y autorización

- **Objetivo:** Implementar Firebase Authentication (email/password y Google), gestión de perfiles/roles en Firestore (`users/{uid}`), contexto y hook de autenticación, pantallas responsive de `Login` y `Register`, protección de rutas (`ProtectedRoute`, `AdminRoute`), reglas `firestore.rules` y suite de pruebas con mocks.
- **Archivos implementados/actualizados:**
  - `src/services/firebase/firebaseConfig.ts`, `src/features/auth/*`, `src/app/providers/AppProviders.tsx`, `src/app/routes/AppRoutes.tsx`, `src/components/layout/MainLayout.tsx`, `firestore.rules`, `src/test/*`, `README.md` y `docs/bitacora-ia.md`.
- **Validaciones ejecutadas:** `npm.cmd run build`, `npm.cmd run lint` y `npm.cmd test` (23/23 tests aprobados).

---

## Sesión 4 — 2026-12-07 — Historial y detalle de pedidos

- **Objetivo:** Implementar lectura segura de pedidos del cliente autenticado en `/orders` y `/orders/:orderId` sin modificar checkout, carrito, catálogo, autenticación ni `firestore.rules`.
- **Archivos implementados/actualizados:**
  - `src/features/orders/order.types.ts`, `order.service.ts`, `orderFormatters.ts`, `OrderHistoryPage.tsx`, `OrderDetailPage.tsx`.
  - `src/app/routes/AppRoutes.tsx` y `src/components/layout/MainLayout.tsx` (enlace `"Mis pedidos"` solo autenticado).
  - `src/test/order.service.test.ts`, `OrderHistoryPage.test.tsx`, `OrderDetailPage.test.tsx`, `OrderRoutes.test.tsx`.
- **Validaciones ejecutadas:** `npm.cmd run build`, `npm.cmd run lint` y `npm.cmd test` (9 archivos, 45/45 tests aprobados).

---

## Sesión 5 — 2026-12-07 — Módulo administrativo, custom claims y backend protegido

- **Objetivo:** Corregir autorización administrativa para usar el custom claim `admin === true` de Firebase Auth (`getIdTokenResult`), crear script controlado de asignación de claim para `jmgc.9601@gmail.com`, implementar endpoints protegidos en Vercel para productos y pedidos, y construir el dashboard administrativo `/admin`.
- **Decisiones y archivos implementados/actualizados:**
  - **Autorización por custom claim:** `auth.types.ts` (`isAdmin: boolean`, `refreshSession`), `auth.service.ts` (`getIdTokenResult`, `onIdTokenChanged`, `refreshAuthSession`, ignorando `users/{uid}.role` como autoridad), `AuthProvider.tsx` y `AdminRoute.tsx`.
  - **Script controlado:** `scripts/setAdminClaim.mjs` (+ `scripts/setAdminClaim.d.mts` y script `admin:set-claim` en `package.json`) restringido a `jmgc.9601@gmail.com`, verificando existencia en Firebase Auth, preservando otros custom claims y sin imprimir credenciales.
  - **Backend administrativo (`api/`):** `api/lib/adminAuth.ts`, `api/lib/adminValidators.ts`, `api/admin/products.ts` (`GET`, `POST`), `api/admin/products/[productId].ts` (`PATCH`, `DELETE` desactivación lógica), `api/admin/orders.ts` (`GET`) y `api/admin/orders/[orderId].ts` (`GET`, `PATCH`).
  - **Frontend administrativo (`src/features/admin/`):** `admin.types.ts`, `admin.service.ts`, `admin.validation.ts`, `AdminDashboardPage.tsx` y componentes reutilizables (`AdminFeedbackBanner`, `AdminProductForm`, `AdminProductsSection`, `AdminOrdersSection`, `AdminOrderDetailPanel`), conectado en `AppRoutes.tsx`.
  - **Seguridad y compatibilidad:** Se revisó `firestore.rules` y se mantuvo sin modificaciones porque ya exige `request.auth.token.admin == true` y bloquea mutaciones de clientes sobre `orders` y `role`.
  - **Testing:** Tests actualizados y nuevos en `src/test/admin.api.test.ts`, `AdminDashboardPage.test.tsx`, `setAdminClaim.test.ts`, `auth.service.test.ts`, `AuthContext.test.tsx` y `RouteGuards.test.tsx`.
- **Validaciones ejecutadas:** `npm.cmd run build`, `npm.cmd run lint`, `npm.cmd test` y verificación del script `scripts/setAdminClaim.mjs`.
