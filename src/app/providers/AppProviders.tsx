import type { PropsWithChildren } from 'react';
import { BrowserRouter } from 'react-router-dom';

/**
 * Composes application-level context providers and client-side routing.
 */
export function AppProviders({ children }: PropsWithChildren) {
  return <BrowserRouter>{children}</BrowserRouter>;
}
