
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';

vi.mock('../services/firebase/firebaseConfig', () => ({
  isFirebaseConfigured: vi.fn(() => false),
  getFirebaseApp: vi.fn(() => null),
  getFirebaseAuth: vi.fn(() => null),
  getFirebaseDb: vi.fn(() => null),
}));

import {
  getFirebaseApp,
  isFirebaseConfigured,
} from '../services/firebase/firebaseConfig';

describe('Patagonix Tech base setup', () => {
  it('renders the application shell and initial route', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Catálogo de productos' }),
    ).toBeInTheDocument();

    expect(
      screen.getByText('Explora nuestro catálogo de tecnología.'),
    ).toBeInTheDocument();
  });

  it('simulates Firebase without environment configuration', () => {
    expect(isFirebaseConfigured()).toBe(false);
    expect(getFirebaseApp()).toBeNull();
  });
});