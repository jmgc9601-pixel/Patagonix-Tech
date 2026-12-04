# Patagonix Tech

Aplicación SPA de e-commerce desarrollada como proyecto académico con arquitectura modular escalable en React y TypeScript.

> **Estado actual:** Fase de inicialización completada (infraestructura base, enrutamiento, configuración de Firebase sin credenciales, entorno de pruebas, linting y estilos). Las funcionalidades de negocio del e-commerce se implementarán en fases posteriores.

## Stack tecnológico

- **UI:** React `18.3.1` y React DOM `18.3.1`
- **Lenguaje:** TypeScript `6.0.3` (`strict: true`)
- **Bundler / Dev Server:** Vite `8.4.1` (`@vitejs/plugin-react@6.3.1`)
- **Estilos:** TailwindCSS `4.3.5` (`@tailwindcss/vite@4.3.5`)
- **Enrutamiento:** React Router DOM `7.18.7`
- **Backend / BaaS SDK:** Firebase SDK `13.4.0`
- **Iconografía:** Lucide React `1.87.0`
- **Testing:** Vitest `5.1.2`, React Testing Library `16.3.3`, `@testing-library/jest-dom@8.0.0`, `jsdom@31.0.1`
- **Calidad de código:** ESLint `10.16.0` (`typescript-eslint@8.74.0`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

## Requisitos previos

- **Node.js:** `>= 24.12.0` (verificado en `v24.19.0`; requerido por la compatibilidad conjunta de `@firebase/firestore@4.20.0`, `jsdom@31.0.1` y `vitest@5.1.2`)
- **npm:** `11.x` (en Windows PowerShell, si la política de ejecución bloquea `npm.ps1`, usar `npm.cmd`)
- **Git:** `2.x`

## Estructura del proyecto

```text
src/
├── app/
│   ├── providers/     # Composición de providers globales y BrowserRouter
│   └── routes/        # Definición declarativa de rutas SPA
├── components/
│   ├── common/        # Componentes reutilizables compartidos
│   └── layout/        # Estructuras base de página (MainLayout)
├── features/          # Módulos de dominio (auth, products, cart, checkout, orders, admin)
├── hooks/             # Hooks personalizados compartidos
├── services/
│   ├── firebase/      # Inicialización segura de Firebase Web SDK desde variables VITE_
│   └── storage/       # Adaptadores de almacenamiento
├── test/              # Configuración de Vitest/RTL y pruebas base
├── types/             # Tipos globales compartidos
└── utils/             # Utilidades transversales
```

## Variables de entorno

1. Copia `.env.example` a `.env` en la raíz del proyecto cuando vayas a conectar un proyecto Firebase real:
   ```bash
   cp .env.example .env
   ```
2. Completa únicamente las variables públicas del Web SDK (`VITE_FIREBASE_*`). No incluyas secretos privados ni credenciales de servidor en el frontend.
3. Si `.env` aún no está configurado, la aplicación arranca normalmente manteniendo Firebase sin inicializar (`getFirebaseApp()` devuelve `null`).

## Instalación y ejecución

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev

# Compilar verificación de tipos (tsc -b) y build de producción
npm run build

# Previsualizar el build de producción
npm run preview

# Ejecutar análisis estático con ESLint
npm run lint

# Ejecutar suite de pruebas una vez
npm test

# Ejecutar pruebas en modo watch
npm run test:watch
```

> **Nota en Windows PowerShell:** Si `npm` falla con `PSSecurityException` por la política de ejecución de scripts, utiliza `npm.cmd` (por ejemplo, `npm.cmd run build`, `npm.cmd run lint`, `npm.cmd test`).
