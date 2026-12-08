# Patagonix Tech

Aplicación SPA de e-commerce desarrollada como proyecto académico con arquitectura modular escalable en React, TypeScript, Firebase y Serverless Functions en Vercel.

> **Estado actual:** Catálogo, carrito persistente, checkout transaccional en servidor (`/api/orders/checkout`), historial y detalle de pedidos (`/orders`, `/orders/:orderId`), autenticación por Firebase Auth con autorización administrativa mediante custom claims (`admin === true`) y módulo administrativo completo (`/admin`).

## Stack tecnológico

- **UI:** React `18.3.1` y React DOM `18.3.1`
- **Lenguaje:** TypeScript `6.0.3` (`strict: true`)
- **Bundler / Dev Server:** Vite `8.4.1` (`@vitejs/plugin-react@6.3.1`)
- **Estilos:** TailwindCSS `4.3.5` (`@tailwindcss/vite@4.3.5`)
- **Enrutamiento:** React Router DOM `7.18.7`
- **Backend / BaaS SDK:** Firebase SDK `13.4.0` (Authentication y Cloud Firestore) y Firebase Admin SDK `14.5.1` en endpoints `/api/*`
- **Serverless Runtime:** `@vercel/node`
- **Iconografía:** Lucide React `1.87.0`
- **Testing:** Vitest `5.1.2`, React Testing Library `16.3.3`, `@testing-library/jest-dom@8.0.0`, `jsdom@31.0.1`
- **Calidad de código:** ESLint `10.16.0` (`typescript-eslint@8.74.0`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

## Requisitos previos

- **Node.js:** `>= 24.12.0` (verificado en `v24.19.0`)
- **npm:** `11.x` (en Windows PowerShell, si la política de ejecución bloquea `npm.ps1`, usar `npm.cmd`)
- **Git:** `2.x`

## Estructura del proyecto

```text
├── api/
│   ├── admin/                     # Endpoints protegidos de administración (products, orders)
│   ├── lib/                       # Inicialización Firebase Admin SDK, auth Bearer y validadores
│   └── orders/checkout.ts         # Checkout transaccional con verificación de token y stock
├── docs/
│   └── bitacora-ia.md             # Registro de interacciones asistidas por IA
├── scripts/
│   └── setAdminClaim.mjs          # Script local controlado para asignar custom claim admin: true
├── firestore.rules                # Reglas de seguridad basadas en auth.uid y token.admin == true
└── src/
    ├── app/
    │   ├── providers/             # BrowserRouter, AuthProvider y CartProvider
    │   └── routes/                # Rutas públicas, privadas y administrativas
    ├── components/layout/         # Layout principal responsive según sesión y permisos
    ├── features/
    │   ├── admin/                 # Dashboard administrativo (productos y pedidos)
    │   ├── auth/                  # Autenticación Firebase Auth y autorización por custom claim
    │   ├── cart/                  # Carrito persistente
    │   ├── checkout/              # Cliente hacia /api/orders/checkout
    │   ├── orders/                # Historial (/orders) y detalle (/orders/:orderId)
    │   └── products/              # Catálogo público y detalle de productos
    ├── services/firebase/         # Inicialización perezosa de App, Auth y Firestore
    └── test/                      # Suite de pruebas unitarias y de integración
```

## Autorización administrativa y módulo de autenticación

1. **Fuente de autoridad (`admin === true`):**
   - La autorización administrativa se determina exclusivamente mediante el **custom claim** `admin === true` del ID token de Firebase Authentication, verificado en el cliente con `getIdTokenResult()` (`auth.service.ts`) y en el servidor con `adminAuth.verifyIdToken()` (`api/lib/adminAuth.ts`) y `request.auth.token.admin == true` (`firestore.rules`).
   - El campo `role` almacenado en Firestore `users/{uid}` **no se utiliza** como mecanismo de autorización, evitando escalamiento de privilegios si un documento fuese alterado.
2. **Renovación de sesión y claims:**
   - `subscribeToAuthState` utiliza `onIdTokenChanged` para mantener sincronizado el estado cuando cambia o se renueva el ID token.
   - `AuthProvider` expone `refreshSession()` para forzar la actualización del token (`getIdTokenResult(user, true)`) y reflejar nuevos custom claims inmediatamente en `user.isAdmin`, `isAdmin` y `role`.
3. **Rutas y protección:**
   - `ProtectedRoute` protege `/profile`, `/orders` y `/orders/:orderId`.
   - `AdminRoute` protege `/admin` verificando `isAuthenticated && isAdmin && user?.isAdmin === true`.

## Módulo administrativo (`/admin` y `/api/admin/*`)

- **Backend protegido (`api/admin/*`):**
  - `GET /api/admin/products` y `POST /api/admin/products`: consulta todos los productos (activos e inactivos) y crea productos validados.
  - `PATCH /api/admin/products/[productId]` y `DELETE /api/admin/products/[productId]`: actualiza campos, precio, stock o disponibilidad, y realiza **desactivación lógica** (`active: false`) sin borrar documentos ni historial de pedidos.
  - `GET /api/admin/orders`, `GET /api/admin/orders/[orderId]` y `PATCH /api/admin/orders/[orderId]`: consulta todos los pedidos y su detalle, y actualiza estados válidos (`pending`, `processing`, `completed`, `cancelled`).
  - Todos los endpoints exigen `Authorization: Bearer <token>`, validan firma y expiración mediante Firebase Admin SDK y comprueban `decodedToken.admin === true`.
- **Dashboard administrativo (`AdminDashboardPage`):**
  - Sección **Productos**: listado completo (activos e inactivos), filtros, creación, edición, modificación de precio/stock y activación/desactivación lógica.
  - Sección **Pedidos**: listado global, filtro por estado/búsqueda, vista de detalle y actualización controlada de estado.

## Variables de entorno

Configura `.env` (o variables de entorno en Vercel) tomando como plantilla `.env.example`:

- **Frontend (públicas `VITE_*`):** `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.
- **Backend / Script local (solo servidor, nunca exponer en frontend):** `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.

## Asignación segura del primer administrador

Por seguridad no existe ningún endpoint público para otorgar permisos administrativos ni valores editables desde la UI. El script local [`scripts/setAdminClaim.mjs`](./scripts/setAdminClaim.mjs) autoriza exclusivamente a la cuenta `jmgc.9601@gmail.com`, verifica que exista en Firebase Authentication y conserva sus demás custom claims:

1. Asegúrate de que la cuenta `jmgc.9601@gmail.com` ya se haya registrado o haya iniciado sesión al menos una vez en la aplicación (para existir en Firebase Authentication).
2. Configura localmente las variables de servidor `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` y `FIREBASE_PRIVATE_KEY` en `.env.local` (ignorado por Git).
3. Ejecuta el script controlado:
   ```bash
   npm run admin:set-claim -- jmgc.9601@gmail.com
   ```
4. **Cómo renovar la sesión en el navegador para reconocer el nuevo custom claim:**
   - Cierra sesión (`Salir`) en la aplicación e inicia sesión nuevamente con `jmgc.9601@gmail.com`, o fuerza una renovación del ID token (`refreshSession()` / `currentUser.getIdToken(true)`) antes de acceder a `/admin`.

## Instalación y ejecución

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Verificar tipos (frontend + api) y generar build de producción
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

El registro cronológico de sesiones y decisiones técnicas asistidas por IA se mantiene en [`docs/bitacora-ia.md`](./docs/bitacora-ia.md).
