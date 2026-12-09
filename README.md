# Patagonix Tech

Aplicación SPA de comercio electrónico desarrollada como proyecto académico. Implementa una arquitectura modular con React, TypeScript, Firebase, AWS S3 y funciones serverless desplegadas en Vercel.

**Estado del proyecto:** aplicación desplegada en Vercel con catálogo público, carrito persistente, autenticación, checkout transaccional, historial y detalle de pedidos, panel administrativo y carga de imágenes de productos mediante AWS S3.

## Stack tecnológico

- **UI:** React `18.3.1` y React DOM `18.3.1`.
- **Lenguaje:** TypeScript `6.0.3` (`strict: true`).
- **Bundler / Dev Server:** Vite `8.4.1` (`@vitejs/plugin-react@6.3.1`).
- **Estilos:** TailwindCSS `4.3.5`.
- **Enrutamiento:** React Router DOM `7.18.7`.
- **Backend / BaaS:** Firebase SDK `13.4.0` (Authentication y Cloud Firestore).
- **Backend administrativo:** Firebase Admin SDK `14.5.1`.
- **Almacenamiento:** AWS S3 mediante AWS SDK y URLs prefirmadas.
- **Serverless Runtime:** Vercel Functions (`@vercel/node`).
- **Iconografía:** Lucide React `1.87.0`.
- **Testing:** Vitest `5.1.2`, React Testing Library `16.3.3`, `@testing-library/jest-dom@8.0.0` y jsdom `31.0.1`.
- **Calidad de código:** ESLint `10.16.0` y TypeScript ESLint.

## Funcionalidades principales

### Catálogo y productos
- Catálogo público de productos activos.
- Consulta de productos desde Cloud Firestore.
- Visualización de imágenes alojadas en AWS S3.
- Separación entre las operaciones públicas del catálogo y las operaciones administrativas.

### Carrito y checkout
- Carrito de compras persistente.
- Gestión de productos y cantidades.
- Validación de disponibilidad y stock en el servidor.
- Cálculo de precios utilizando los datos almacenados en Firestore.
- Creación transaccional de pedidos mediante `POST /api/orders/checkout`.
- Asociación de cada pedido con el usuario autenticado.

### Autenticación y autorización
- Autenticación mediante Firebase Authentication.
- Inicio de sesión con correo y contraseña y Google.
- Protección de rutas privadas.
- Autorización administrativa mediante custom claims de Firebase (`admin === true`).
- Verificación de identidad y permisos también en el backend.

### Historial y administración de pedidos
- Historial de pedidos del usuario autenticado.
- Consulta del detalle de cada pedido.
- Panel administrativo con listado global de pedidos.
- Filtros y búsqueda.
- Actualización controlada de estados: `pending`, `processing`, `completed` y `cancelled`.

### Panel administrativo
- Creación de productos.
- Edición de información, precio y stock.
- Activación y desactivación lógica de productos.
- Consulta de productos activos e inactivos.
- Gestión de pedidos.
- Carga de imágenes mediante URLs prefirmadas de AWS S3.

## Estructura del proyecto

```text
├── api/
│   ├── admin/
│   │   ├── orders/                 # Gestión administrativa de pedidos
│   │   └── products/               # Gestión administrativa de productos
│   ├── orders/
│   │   └── checkout.ts             # Checkout transaccional
│   ├── lib/
│   │   ├── adminAuth.ts            # Autorización administrativa
│   │   ├── adminValidators.ts      # Validaciones del backend
│   │   └── firebaseAdmin.ts        # Firebase Admin SDK
│   ├── _lib/
│   │   └── s3.ts                   # Cliente y configuración de AWS S3
│   └── images.ts                   # Acceso a imágenes de productos
├── docs/
│   └── bitacora-ia.md              # Registro de uso de IA
├── scripts/
│   └── setAdminClaim.mjs           # Asignación controlada del custom claim
├── firestore.rules                 # Reglas de seguridad de Firestore
├── src/
│   ├── app/
│   │   ├── providers/              # Proveedores globales
│   │   └── routes/                 # Rutas públicas y protegidas
│   ├── components/
│   │   └── layout/                 # Componentes de estructura y navegación
│   ├── features/
│   │   ├── admin/                  # Panel administrativo
│   │   ├── auth/                   # Autenticación
│   │   ├── cart/                   # Carrito de compras
│   │   ├── checkout/               # Flujo de checkout
│   │   ├── orders/                 # Historial y detalle de pedidos
│   │   └── products/               # Catálogo y productos
│   ├── services/
│   │   ├── firebase/               # Servicios Firebase
│   │   └── storage/                # Servicio de carga de imágenes
│   ├── hooks/                      # Hooks reutilizables
│   ├── types/                      # Tipos TypeScript
│   ├── utils/                      # Funciones auxiliares
│   └── test/                       # Configuración y utilidades de pruebas
└── package.json
```

## Autenticación y autorización administrativa

La autorización administrativa se basa en un **custom claim** de Firebase Authentication:

```typescript
admin === true
```

- El cliente consulta los claims mediante `getIdTokenResult()`.
- El backend verifica los tokens con `adminAuth.verifyIdToken()`.
- Las reglas de Firestore comprueban `request.auth.token.admin == true`.
- El campo `role` del perfil almacenado en Firestore no constituye la fuente de autoridad administrativa.

### Protección de rutas

- `ProtectedRoute`: restringe el acceso a usuarios autenticados.
- `AdminRoute`: exige autenticación y autorización administrativa.
- Las rutas administrativas también están protegidas en el backend, por lo que ocultar una pantalla en el frontend no constituye el único control de seguridad.

### Renovación de sesión

El proveedor de autenticación utiliza `onIdTokenChanged` para mantener sincronizado el estado de autenticación y los permisos. `refreshSession()` permite solicitar la renovación del token cuando se actualizan los custom claims.

## Backend y endpoints

Las funciones serverless de Vercel centralizan las operaciones que requieren validación de permisos o acceso privilegiado.

### Checkout

`POST /api/orders/checkout`

- Verifica el token de Firebase.
- Obtiene la identidad del comprador desde el token.
- Valida los productos y las cantidades.
- Comprueba disponibilidad y stock.
- Calcula el total utilizando precios del servidor.
- Actualiza el inventario y crea el pedido dentro de una transacción de Firestore.

### Administración de productos

| Método | Endpoint | Operación |
|---|---|---|
| GET | `/api/admin/products` | Consultar productos |
| POST | `/api/admin/products` | Crear producto |
| PATCH | `/api/admin/products/[productId]` | Actualizar producto |
| DELETE | `/api/admin/products/[productId]` | Desactivar producto |

### Administración de pedidos

| Método | Endpoint | Operación |
|---|---|---|
| GET | `/api/admin/orders` | Consultar pedidos |
| GET | `/api/admin/orders/[orderId]` | Consultar detalle |
| PATCH | `/api/admin/orders/[orderId]` | Actualizar estado |

Los endpoints administrativos verifican el encabezado `Authorization: Bearer <token>`, validan el token con Firebase Admin SDK y exigen el custom claim `admin === true`.

## Integración con AWS S3

Las imágenes de productos se almacenan en un bucket de AWS S3.

El flujo de carga funciona de la siguiente manera:

1. El administrador solicita una autorización de carga al backend.
2. `POST /api/admin/products/upload-url` verifica el token y los permisos administrativos.
3. El servidor genera una URL prefirmada mediante AWS SDK.
4. El navegador carga el archivo directamente a S3 mediante una petición POST.
5. La aplicación guarda la referencia de la imagen en el producto de Firestore.
6. Las imágenes se muestran en el catálogo mediante `/api/images`.

### Controles de seguridad

- Solo los administradores autenticados pueden solicitar autorizaciones de carga.
- Se permiten imágenes JPEG, PNG y WebP.
- El tamaño máximo de archivo es de 5 MB.
- Las URLs prefirmadas tienen una vigencia limitada.
- Las credenciales de AWS permanecen exclusivamente en el servidor.

## Variables de entorno

Crea un archivo `.env.local` a partir de `.env.example`. No publiques archivos con credenciales ni los subas al repositorio.

### Frontend: variables públicas

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Estas variables son utilizadas por el SDK de Firebase en el navegador. No deben confundirse con credenciales administrativas o claves privadas.

### Backend: variables privadas

```env
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=

AWS_REGION=
AWS_S3_BUCKET_NAME=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
```

Estas variables se utilizan exclusivamente en las funciones serverless y, cuando corresponde, en los scripts locales.

**Importante:** configura las variables privadas también en el entorno de Vercel. Nunca utilices el prefijo `VITE_` para credenciales privadas.

## Asignación del primer administrador

La aplicación utiliza custom claims de Firebase Authentication para gestionar los permisos administrativos. La asignación se realiza mediante un procedimiento local controlado, sin exponer un endpoint público para conceder privilegios.

El módulo de asignación:

- Define una cuenta autorizada mediante `AUTHORIZED_ADMIN_EMAIL`.
- Busca al usuario en Firebase Authentication mediante su correo.
- Conserva los custom claims existentes.
- Incorpora `admin: true` sin eliminar los demás permisos.
- Devuelve información de la asignación realizada.

Para ejecutar el procedimiento:

1. Registra previamente la cuenta autorizada en Firebase Authentication.
2. Configura las credenciales privadas de Firebase Admin en `.env.local`.
3. Ejecuta:

```bash
npm run admin:set-claim -- <CORREO_ADMIN_AUTORIZADO>
```

El correo proporcionado debe coincidir con el definido en `AUTHORIZED_ADMIN_EMAIL`.

Después de asignar el permiso, cierra sesión y vuelve a iniciarla para renovar el ID token y reconocer el nuevo custom claim.

## Instalación y ejecución

### Requisitos previos

- Node.js `>= 24.12.0`.
- npm `11.x`.
- Git `2.x`.

### Instalar dependencias

```bash
npm install
```

### Iniciar entorno de desarrollo

```bash
npm run dev
```

### Verificar el proyecto

```bash
# Compilación y verificación de TypeScript
npm run build

# Análisis estático
npm run lint

# Suite de pruebas
npm test
```

### Ejecutar pruebas en modo interactivo

```bash
npm run test:watch
```

### Previsualizar la compilación

```bash
npm run preview
```

**Windows PowerShell:** si la política de ejecución bloquea `npm.ps1`, utiliza `npm.cmd`, por ejemplo:

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run build
npm.cmd run lint
npm.cmd test
```

## Pruebas y calidad

El proyecto cuenta con pruebas automatizadas para componentes, autenticación, rutas, servicios y endpoints administrativos.

En la última ejecución registrada:

- **58 pruebas** superadas.
- **12 archivos de pruebas** ejecutados.
- ESLint finalizó sin errores.
- La compilación de producción completó correctamente.

Estas pruebas automatizadas complementan, pero no sustituyen, las pruebas manuales de los flujos reales de la aplicación.

## Despliegue

La aplicación está desplegada en Vercel:

**Producción:** https://patagonix-tech.vercel.app

El despliegue utiliza:

- Frontend compilado con Vite.
- Funciones serverless ubicadas en `api/`.
- Variables de entorno configuradas en Vercel.
- Firebase Authentication y Cloud Firestore.
- AWS S3 para el almacenamiento de imágenes.

Para actualizar el despliegue, se deben subir los cambios al repositorio conectado con Vercel y verificar el resultado de la compilación y las funciones serverless.

## Seguridad

Las principales medidas implementadas son:

- Autenticación mediante Firebase Authentication.
- Autorización administrativa mediante custom claims.
- Verificación de tokens en los endpoints protegidos.
- Reglas de seguridad de Firestore.
- Operaciones privilegiadas mediante Firebase Admin SDK.
- Validación de datos en el backend.
- Checkout transaccional con validación de precios y stock.
- Carga de imágenes mediante URLs prefirmadas de AWS S3.
- Credenciales privadas fuera del código del frontend.

## Uso de inteligencia artificial

La IA se utilizó como herramienta de apoyo durante el desarrollo para:

- Analizar y organizar la arquitectura del proyecto.
- Asistir en la implementación de funcionalidades.
- Investigar y corregir errores de integración.
- Revisar aspectos de seguridad.
- Apoyar la creación y depuración de pruebas.
- Evaluar decisiones técnicas y mejorar la documentación.

La bitácora de uso de IA se encuentra en [`docs/bitacora-ia.md`](./docs/bitacora-ia.md).