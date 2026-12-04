import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App';
import {
  getFirebaseApp,
  isFirebaseConfigured,
} from '../services/firebase/firebaseConfig';

describe('Patagonix Tech base setup', () => {
  it('renders the application shell and initial route', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Patagonix Tech' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Infraestructura base inicializada y lista para el desarrollo modular.',
      ),
    ).toBeInTheDocument();
  });

  it('keeps Firebase uninitialized when environment variables are absent', () => {
    expect(isFirebaseConfigured()).toBe(false);
    expect(getFirebaseApp()).toBeNull();
  });
});
