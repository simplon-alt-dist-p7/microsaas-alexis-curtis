import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import ConfirmEmail from './ConfirmEmail';

// L'adresse de la page, lue par useSearchParams : chaque test y met le lien de son e-mail.
const page = vi.hoisted(() => ({ searchParams: new URLSearchParams() }));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => page.searchParams,
}));

// Doublure de fetch : l'API, un autre service, répond par ce code HTTP.
function apiRespondsWith(status: number): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('La page de confirmation de l’adresse', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("confirme l'adresse au clic, et pas à l'ouverture de la page", async () => {
    // Préparer : le lien de l'e-mail porte son jeton
    page.searchParams = new URLSearchParams({ token: 'jeton-du-lien' });
    const fetchMock = apiRespondsWith(204);
    const user = userEvent.setup();
    renderWithProviders(<ConfirmEmail />);

    // Vérifier : une messagerie qui ouvre le lien pour l'analyser ne confirme rien
    expect(fetchMock).not.toHaveBeenCalled();

    // Agir
    await user.click(
      screen.getByRole('button', { name: 'Confirmer mon adresse' }),
    );

    // Vérifier
    expect(
      await screen.findByRole('heading', { name: 'Adresse confirmée' }),
    ).toHaveFocus();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/confirm-email',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ token: 'jeton-du-lien' }),
      }),
    );
  });

  it('explique qu’un lien expiré ou déjà utilisé ne fonctionne plus', async () => {
    // Préparer : l'API refuse le jeton (400)
    page.searchParams = new URLSearchParams({ token: 'jeton-expire' });
    apiRespondsWith(400);
    const user = userEvent.setup();
    renderWithProviders(<ConfirmEmail />);

    // Agir
    await user.click(
      screen.getByRole('button', { name: 'Confirmer mon adresse' }),
    );

    // Vérifier : un lien mène à l'inscription, qui envoie un nouveau lien
    expect(
      await screen.findByRole('heading', {
        name: 'Ce lien ne fonctionne plus',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Créer un compte' }),
    ).toHaveAttribute('href', '/fr/signup');
  });

  it("refuse un lien sans jeton, sans appeler l'API", () => {
    // Préparer : une adresse tronquée
    page.searchParams = new URLSearchParams();
    const fetchMock = apiRespondsWith(204);

    // Agir
    renderWithProviders(<ConfirmEmail />);

    // Vérifier
    expect(
      screen.getByRole('heading', { name: 'Ce lien ne fonctionne plus' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('laisse réessayer quand la confirmation échoue pour une autre raison', async () => {
    // Préparer : l'API est en panne
    page.searchParams = new URLSearchParams({ token: 'jeton-du-lien' });
    apiRespondsWith(500);
    const user = userEvent.setup();
    renderWithProviders(<ConfirmEmail />);

    // Agir
    await user.click(
      screen.getByRole('button', { name: 'Confirmer mon adresse' }),
    );

    // Vérifier
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La confirmation n’a pas abouti. Réessaie dans un instant.',
    );
    expect(
      screen.getByRole('button', { name: 'Confirmer mon adresse' }),
    ).toBeEnabled();
  });

  it("propose de se connecter une fois l'adresse confirmée", async () => {
    // Préparer
    page.searchParams = new URLSearchParams({ token: 'jeton-du-lien' });
    apiRespondsWith(204);
    const user = userEvent.setup();
    renderWithProviders(<ConfirmEmail />);

    // Agir
    await user.click(
      screen.getByRole('button', { name: 'Confirmer mon adresse' }),
    );

    // Vérifier
    expect(
      await screen.findByRole('link', { name: 'Se connecter' }),
    ).toHaveAttribute('href', '/fr/login');
  });
});
