import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import Sidebar from './Sidebar';

// L'adresse de la page, lue par le routeur de Next.js : « Mes projets ».
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/fr/projects',
}));

// Doublure de fetch : l'API, un autre service, répond par ce code et ce corps JSON.
function apiRespondsWith(status: number, body?: unknown): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(body === undefined ? null : JSON.stringify(body), {
          status,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    ),
  );
}

describe('La colonne de navigation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('signale l’écran en cours', () => {
    // Préparer
    apiRespondsWith(401);

    // Agir
    renderWithProviders(<Sidebar />);

    // Vérifier
    expect(screen.getByRole('link', { name: 'Mes projets' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      screen.getByRole('link', { name: 'Nouveau projet' }),
    ).not.toHaveAttribute('aria-current');
  });

  it('montre le nom de la personne connectée', async () => {
    // Préparer
    apiRespondsWith(200, {
      name: 'Marie Dubois',
      email: 'marie@example.com',
      interfaceLanguage: 'fr',
    });

    // Agir
    renderWithProviders(<Sidebar />);

    // Vérifier
    expect(await screen.findByText('Marie Dubois')).toBeInTheDocument();
  });
});
