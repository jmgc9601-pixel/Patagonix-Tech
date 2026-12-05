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
  - `src/services/firebase/firebaseConfig.ts`: helpers `getFirebaseAuth()` y `getFirebaseDb()`.
  - `src/features/auth/auth.types.ts`: tipos estrictos `UserRole`, `User`, `UserProfile`, `LoginCredentials`, `RegisterCredentials`, `AuthState`, `AuthContextValue`.
  - `src/features/auth/auth.service.ts`: operaciones con Firebase Auth (`browserLocalPersistence`, registro, login, Google OAuth, logout, `onAuthStateChanged`), sincronización de perfil en `users/{uid}` asignando `role: 'customer'` a usuarios nuevos sin permitir cambios de rol desde el frontend, y `mapAuthError`.
  - `src/features/auth/auth.validation.ts` y `src/features/auth/authRedirect.ts`: validación pura de formularios y redirección segura.
  - `src/features/auth/AuthContext.ts`, `src/features/auth/AuthProvider.tsx`, `src/features/auth/useAuth.ts`: estado global reactivo con control de concurrencia en registro/login, `initializing`, `loading` y `error`.
  - `src/features/auth/components/*`, `Login.tsx`, `Register.tsx`, `ProtectedRoute.tsx`, `AdminRoute.tsx`: interfaz mobile-first accesible con TailwindCSS + Lucide React y protección de rutas autenticadas y administrativas.
  - `src/app/providers/AppProviders.tsx`, `src/app/routes/AppRoutes.tsx`, `src/components/layout/MainLayout.tsx`: integración global de `AuthProvider`, rutas `/`, `/login`, `/register`, `/unauthorized`, `/profile` y `/admin`.
  - `firestore.rules`: reglas restrictivas por UID y rol `admin` verificado en servidor.
  - `src/test/auth.service.test.ts`, `src/test/AuthContext.test.tsx`, `src/test/AuthPages.test.tsx`, `src/test/RouteGuards.test.tsx`: cobertura completa con mocks de Firebase Auth y Firestore.
  - `README.md` y `docs/bitacora-ia.md`: documentación actualizada.
- **Validaciones ejecutadas:** `npm.cmd run build`, `npm.cmd run lint` y `npm.cmd test`.
