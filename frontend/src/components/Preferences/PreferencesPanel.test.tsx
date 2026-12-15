import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import PreferencesPanel from './PreferencesPanel';

// Le routeur de Next.js, hors de l'application : l'adresse de la page (« Mes projets », en
// français sauf pour le test en anglais) et celle où le panneau mène.
const page = vi.hoisted(() => ({ pathname: '/fr/projects' }));
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => page.pathname,
  useRouter: () => router,
}));

const MARIE = {
  name: 'Marie Dubois',
  email: 'marie@example.com',
  interfaceLanguage: 'fr',
};

// Doublure de fetch : l'API, un autre service. La lecture du compte répond meStatus, avec
// le compte de Marie pour 200 ; la déconnexion répond logoutStatus.
function apiResponds(
  meStatus: number,
  logoutStatus = 204,
): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn().mockImplementation((path: string) => {
    if (path === '/api/auth/logout') {
      return Promise.resolve(new Response(null, { status: logoutStatus }));
    }
    const body = meStatus === 200 ? JSON.stringify(MARIE) : null;
    return Promise.resolve(
      new Response(body, {
        status: meStatus,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('Le panneau des préférences', () => {
  beforeEach(() => {
    // sans session, sauf pour les tests de la section « Compte »
    apiResponds(401);
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    page.pathname = '/fr/projects';
    router.push.mockClear();
    vi.unstubAllGlobals();
  });

  it('signale la langue en cours et mène à la même page dans l’autre langue', () => {
    // Agir
    renderWithProviders(<PreferencesPanel />);

    // Vérifier
    expect(screen.getByText('Français')).toHaveAttribute(
      'aria-current',
      'true',
    );
    const english = screen.getByRole('link', { name: 'English' });
    expect(english).toHaveAttribute('href', '/en/projects');
    expect(english).toHaveAttribute('hreflang', 'en');
  });

  it('suit le thème du système tant que rien n’est choisi', () => {
    // Agir
    renderWithProviders(<PreferencesPanel />);

    // Vérifier
    expect(screen.getByRole('radio', { name: 'Système' })).toBeChecked();
  });

  it('coche le thème enregistré sur l’appareil', () => {
    // Préparer
    localStorage.setItem('theme', 'dark');

    // Agir
    renderWithProviders(<PreferencesPanel />);

    // Vérifier
    expect(screen.getByRole('radio', { name: 'Sombre' })).toBeChecked();
  });

  it('enregistre le thème choisi et l’applique à la page', async () => {
    // Préparer
    const user = userEvent.setup();
    renderWithProviders(<PreferencesPanel />);

    // Agir
    await user.click(screen.getByRole('radio', { name: 'Sombre' }));

    // Vérifier
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('revient au thème du système', async () => {
    // Préparer
    localStorage.setItem('theme', 'light');
    document.documentElement.setAttribute('data-theme', 'light');
    const user = userEvent.setup();
    renderWithProviders(<PreferencesPanel />);

    // Agir
    await user.click(screen.getByRole('radio', { name: 'Système' }));

    // Vérifier
    expect(localStorage.getItem('theme')).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('existe en anglais', () => {
    // Préparer
    page.pathname = '/en/projects';

    // Agir
    renderWithProviders(<PreferencesPanel />, 'en');

    // Vérifier
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(screen.getByRole('link', { name: 'Français' })).toHaveAttribute(
      'href',
      '/fr/projects',
    );
  });

  it('montre la personne connectée et propose de la déconnecter', async () => {
    // Préparer
    apiResponds(200);

    // Agir
    renderWithProviders(<PreferencesPanel />);

    // Vérifier
    expect(await screen.findByText('Marie Dubois')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Se déconnecter' }),
    ).toBeInTheDocument();
  });

  it('ferme la session et mène à la connexion', async () => {
    // Préparer
    const fetchMock = apiResponds(200);
    const user = userEvent.setup();
    renderWithProviders(<PreferencesPanel />);

    // Agir
    await user.click(
      await screen.findByRole('button', { name: 'Se déconnecter' }),
    );

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(router.push).toHaveBeenCalledWith('/fr/login');
  });

  it('signale une déconnexion qui échoue, sans quitter la page', async () => {
    // Préparer
    apiResponds(200, 500);
    const user = userEvent.setup();
    renderWithProviders(<PreferencesPanel />);

    // Agir
    await user.click(
      await screen.findByRole('button', { name: 'Se déconnecter' }),
    );

    // Vérifier
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La déconnexion n’a pas abouti. Réessaie dans un instant.',
    );
    expect(router.push).not.toHaveBeenCalled();
  });
});
