import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import LoginForm from './LoginForm';

// Le routeur de Next.js, hors de l'application : le test lit l'adresse où l'écran mène.
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => router,
}));

// Doublure de fetch : l'API, un autre service, répond par ce code HTTP.
function apiRespondsWith(status: number): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function signIn(
  user: UserEvent,
  values: { email: string; password: string },
): Promise<void> {
  if (values.email)
    await user.type(screen.getByLabelText('Adresse e-mail'), values.email);
  if (values.password)
    await user.type(screen.getByLabelText('Mot de passe'), values.password);
  await user.click(screen.getByRole('button', { name: 'Se connecter' }));
}

const CREDENTIALS = {
  email: 'marie@example.com',
  password: 'douze-signes',
};

describe("L'écran de connexion", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    router.push.mockClear();
  });

  it('ouvre la session puis mène à mes projets', async () => {
    // Préparer
    const fetchMock = apiRespondsWith(204);
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    // Agir
    await signIn(user, CREDENTIALS);

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(CREDENTIALS),
      }),
    );
    expect(router.push).toHaveBeenCalledWith('/fr/projects');
  });

  it("signale une adresse invalide et un mot de passe vide, sans appeler l'API", async () => {
    // Préparer
    const fetchMock = apiRespondsWith(204);
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    // Agir
    await signIn(user, { email: 'marie', password: '' });

    // Vérifier
    expect(screen.getByLabelText('Adresse e-mail')).toHaveAccessibleDescription(
      'Cette adresse e-mail n’est pas valide',
    );
    expect(screen.getByLabelText('Mot de passe')).toHaveAccessibleDescription(
      'Le mot de passe est obligatoire',
    );
    expect(screen.getByLabelText('Adresse e-mail')).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('dit la même chose pour une adresse inconnue et pour un mot de passe faux', async () => {
    // Préparer : l'API répond 401 dans les deux cas
    apiRespondsWith(401);
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    // Agir
    await signIn(user, CREDENTIALS);

    // Vérifier
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Adresse ou mot de passe incorrect.',
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it("demande de confirmer d'abord l'adresse", async () => {
    // Préparer : le compte attend sa confirmation (403)
    apiRespondsWith(403);
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    // Agir
    await signIn(user, CREDENTIALS);

    // Vérifier
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Confirme d’abord ton adresse : ouvre le lien de l’e-mail que tu as reçu.',
    );
  });

  it('annonce la limite des essais', async () => {
    // Préparer
    apiRespondsWith(429);
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    // Agir
    await signIn(user, CREDENTIALS);

    // Vérifier
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Trop d’essais en peu de temps. Réessaie dans une minute.',
    );
  });

  it('propose de créer un compte', () => {
    // Agir
    renderWithProviders(<LoginForm />);

    // Vérifier : le texte porte une espace fine insécable avant « ? » (typographie française)
    expect(
      screen.getByRole('link', {
        name: 'Pas encore de compte\u202f? Créer un compte',
      }),
    ).toHaveAttribute('href', '/fr/signup');
  });
});
