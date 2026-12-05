# Patagonix Tech

Aplicación SPA de e-commerce desarrollada como proyecto académico con arquitectura modular escalable en React y TypeScript.

> **Estado actual:** Módulo completo de autenticación y autorización implementado (Firebase Auth, perfiles en Firestore, roles `customer` / `admin`, rutas protegidas, `firestore.rules` y suite de pruebas). Las funcionalidades comerciales (catálogo, carrito y checkout) se desarrollarán en etapas posteriores.

## Stack tecnológico

- **UI:** React `18.3.1` y React DOM `18.3.1`
- **Lenguaje:** TypeScript `6.0.3` (`strict: true`)
- **Bundler / Dev Server:** Vite `8.4.1` (`@vitejs/plugin-react@6.3.1`)
- **Estilos:** TailwindCSS `4.3.5` (`@tailwindcss/vite@4.3.5`)
- **Enrutamiento:** React Router DOM `7.18.7`
- **Backend / BaaS SDK:** Firebase SDK `13.4.0` (Authentication y Cloud Firestore)
- **Iconografía:** Lucide React `1.87.0`
- **Testing:** Vitest `5.1.2`, React Testing Library `16.3.3`, `@testing-library/jest-dom@8.0.0`, `jsdom@31.0.1`
- **Calidad de código:** ESLint `10.16.0` (`typescript-eslint@8.74.0`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

## Requisitos previos

- **Node.js:** `>= 24.12.0` (verificado en `v24.19.0`; requerido por la compatibilidad conjunta de `@firebase/firestore@4.20.0`, `jsdom@31.0.1` y `vitest@5.1.2`)
- **npm:** `11.x` (en Windows PowerShell, si la política de ejecución bloquea `npm.ps1`, usar `npm.cmd`)
- **Git:** `2.x`

## Estructura del proyecto

```text
├── firestore.rules                # Reglas de seguridad de Cloud Firestore
├── docs/
│   └── bitacora-ia.md             # Registro de interacciones asistidas por IA
└── src/
    ├── app/
    │   ├── providers/             # Composición de BrowserRouter y AuthProvider
    │   └── routes/                # Rutas públicas, privadas y administrativas
    ├── components/
    │   ├── common/                # Componentes reutilizables compartidos
    │   └── layout/                # Layout principal con navegación según sesión/rol
    ├── features/
    │   ├── auth/                  # Módulo de autenticación y autorización
    │   │   ├── components/        # Componentes UI reutilizables (AuthCard, AuthFormField, AuthLoadingScreen)
    │   │   ├── auth.service.ts    # Integración Firebase Auth + Firestore users/{uid} y mapeo de errores
    │   │   ├── auth.types.ts      # Tipos estrictos (User, UserRole, UserProfile, AuthState)
    │   │   ├── auth.validation.ts # Validación pura de formularios
    │   │   ├── authRedirect.ts    # Validación segura de rutas de redirección
    │   │   ├── AuthContext.ts     # Definición del contexto AuthContext
    │   │   ├── AuthProvider.tsx   # Gestión de sesión, persistencia, loading y errores
    │   │   ├── useAuth.ts         # Hook de acceso seguro al contexto
    │   │   ├── Login.tsx          # Pantalla de inicio de sesión
    │   │   ├── Register.tsx       # Pantalla de registro
    │   │   ├── ProtectedRoute.tsx # Guard para usuarios autenticados
    │   │   └── AdminRoute.tsx     # Guard exclusivo para rol 'admin'
    │   └── ...                    # Módulos futuros (products, cart, checkout, orders, admin)
    ├── services/
    │   ├── firebase/              # Inicialización perezosa de App, Auth y Firestore
    │   └── storage/               # Adaptadores de almacenamiento futuros
    └── test/                      # Setup de Vitest/RTL y pruebas unitarias/integración
```

## Arquitectura del módulo de autenticación

El módulo separa estrictamente **servicios**, **estado/lógica** y **presentación**:

1. **Servicios (`auth.service.ts` y `firebaseConfig.ts`):**
   - Configura persistencia de sesión explícita con `browserLocalPersistence`.
   - Implementa registro con email/contraseña (`createUserWithEmailAndPassword` + `updateProfile`), login tradicional (`signInWithEmailAndPassword`), login con Google (`GoogleAuthProvider` + `signInWithPopup`) y cierre de sesión (`signOut`).
   - Sincroniza perfiles en `users/{uid}` dentro de Cloud Firestore. Todo usuario nuevo (registro tradicional o primer acceso con Google) recibe automáticamente `role: 'customer'`.
   - Traduce códigos de error de Firebase (`auth/*`) a mensajes comprensibles en español mediante `mapAuthError`.
2. **Estado global (`AuthContext.ts`, `AuthProvider.tsx`, `useAuth.ts`):**
   - Escucha `onAuthStateChanged` para restaurar la sesión persistida al recargar la aplicación (`initializing`).
   - Expone `user`, `profile`, `role`, `isAuthenticated`, `isAdmin`, `loading`, `initializing`, `error` y acciones (`login`, `register`, `loginWithGoogle`, `logout`, `clearError`).
   - No expone ninguna operación para modificar roles desde el frontend.
3. **Presentación y protección de rutas (`Login.tsx`, `Register.tsx`, `ProtectedRoute.tsx`, `AdminRoute.tsx`):**
   - Formularios responsive *mobile-first* con TailwindCSS, iconografía Lucide React, validación previa al envío, indicador de carga y alerta de errores.
   - `ProtectedRoute` protege `/profile` redirigiendo usuarios no autenticados a `/login`.
   - `AdminRoute` protege `/admin` permitiendo acceso únicamente cuando `user.role === 'admin'` (usuarios `customer` son redirigidos a `/unauthorized`).

## Configuración de Firebase y seguridad

1. En **Firebase Console**, crea o selecciona un proyecto y registra una aplicación Web.
2. En **Authentication → Sign-in method**, habilita:
   - **Correo electrónico/contraseña** (*Email/Password*)
   - **Google** (configurando correo de soporte del proyecto)
3. En **Firestore Database**, crea la base de datos y aplica las reglas definidas en [`firestore.rules`](./firestore.rules) (desde Firebase Console → Firestore → Reglas o mediante `firebase deploy --only firestore:rules`).
4. Copia `.env.example` a `.env` en la raíz del proyecto y completa únicamente las claves públicas del Web SDK:
   ```bash
   cp .env.example .env
   ```
   > **Importante:** Nunca agregues credenciales administrativas (como *Service Account keys* o tokens privados) en variables `VITE_*` ni en el código del navegador. La seguridad real recae en [`firestore.rules`](./firestore.rules), no únicamente en los guards del frontend.

### Reglas de `firestore.rules`

- Cada usuario autenticado puede leer únicamente su propio documento `users/{uid}`.
- Un usuario puede crear `users/{uid}` únicamente si `request.auth.uid == userId` y `role == 'customer'`.
- Ningún cliente no administrador puede modificar el campo `role` ni listar la colección `users`.
- La ruta `admin/{document=**}` y las operaciones administrativas requieren validación en servidor de `role == 'admin'` sobre `users/{request.auth.uid}`.

## Asignación del primer administrador

Por diseño de seguridad, ningún usuario puede registrarse o autoasignarse como `admin` desde la aplicación. Para habilitar el primer administrador:

1. Inicia la aplicación y registra una cuenta normal desde `/register` o inicia sesión por primera vez con Google desde `/login`. Esto creará automáticamente el documento `users/{uid}` con `role: "customer"`.
2. Ingresa a **Firebase Console → Authentication → Users**, localiza el correo del usuario autorizado y copia su **UID**.
3. Ve a **Firebase Console → Firestore Database → Datos**, abre la colección `users` y selecciona el documento cuyo ID coincide con ese **UID**.
4. Edita manualmente el campo `role` cambiando su valor de `"customer"` a `"admin"` y guarda los cambios.
5. Cierra sesión o recarga la aplicación con ese usuario: `AuthProvider` leerá el perfil actualizado desde Firestore y habilitará el acceso a `/admin`.

## Instalación y ejecución

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Verificar tipos (tsc -b) y generar build de producción
npm run build

# Previsualizar el build de producción
npm run preview

# Ejecutar análisis estático con ESLint
npm run lint

# Ejecutar suite completa de pruebas
npm test

# Ejecutar pruebas en modo watch
npm run test:watch
```

> **Nota en Windows PowerShell:** Si `npm` falla con `PSSecurityException` por la política de ejecución de scripts, utiliza `npm.cmd` (por ejemplo, `npm.cmd run build`, `npm.cmd run lint`, `npm.cmd test`).

## Bitácora de IA

El registro cronológico de prompts, decisiones arquitectónicas y validaciones asistidas por IA se mantiene en [`docs/bitacora-ia.md`](./docs/bitacora-ia.md).
