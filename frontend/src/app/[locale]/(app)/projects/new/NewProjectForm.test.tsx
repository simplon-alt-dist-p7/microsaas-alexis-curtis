import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import NewProjectForm from './NewProjectForm';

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

describe("L'écran « Nouveau projet »", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    router.push.mockClear();
  });

  it('crée le projet avec son titre et son format, puis mène à mes projets', async () => {
    // Préparer
    const fetchMock = apiRespondsWith(201);
    const user = userEvent.setup();
    renderWithProviders(<NewProjectForm />);

    // Agir
    await user.type(screen.getByLabelText('Titre du projet'), 'Nuit blanche');
    await user.click(screen.getByRole('radio', { name: /C90/ }));
    await user.click(screen.getByRole('button', { name: 'Commencer' }));

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ title: 'Nuit blanche', formatCode: 'C90' }),
      }),
    );
    expect(router.push).toHaveBeenCalledWith('/fr/projects');
  });

  it('propose le format C60, avec la durée de chaque face', () => {
    // Agir
    renderWithProviders(<NewProjectForm />);

    // Vérifier
    expect(screen.getByRole('radio', { name: /C60/ })).toBeChecked();
    expect(
      screen.getByRole('radio', { name: 'C46 2 × 23 min' }),
    ).not.toBeChecked();
    expect(
      screen.getByRole('radio', { name: 'C90 2 × 45 min' }),
    ).not.toBeChecked();
  });

  it("refuse un titre vide, sans appeler l'API", async () => {
    // Préparer
    const fetchMock = apiRespondsWith(201);
    const user = userEvent.setup();
    renderWithProviders(<NewProjectForm />);

    // Agir
    await user.click(screen.getByRole('button', { name: 'Commencer' }));

    // Vérifier
    expect(
      screen.getByLabelText('Titre du projet'),
    ).toHaveAccessibleDescription('Le titre est obligatoire');
    expect(screen.getByLabelText('Titre du projet')).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuse un titre de 101 caractères', async () => {
    // Préparer
    const fetchMock = apiRespondsWith(201);
    const user = userEvent.setup();
    renderWithProviders(<NewProjectForm />);

    // Agir
    await user.type(screen.getByLabelText('Titre du projet'), 'a'.repeat(101));
    await user.click(screen.getByRole('button', { name: 'Commencer' }));

    // Vérifier
    expect(
      screen.getByLabelText('Titre du projet'),
    ).toHaveAccessibleDescription('100 caractères au plus');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('signale un titre déjà pris par un autre de mes projets', async () => {
    // Préparer : l'API répond 409
    apiRespondsWith(409);
    const user = userEvent.setup();
    renderWithProviders(<NewProjectForm />);

    // Agir
    await user.type(screen.getByLabelText('Titre du projet'), 'Nuit blanche');
    await user.click(screen.getByRole('button', { name: 'Commencer' }));

    // Vérifier : le message est rattaché au champ du titre
    expect(
      await screen.findByText('Tu as déjà un projet de ce titre'),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Titre du projet'),
    ).toHaveAccessibleDescription('Tu as déjà un projet de ce titre');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('invite à se reconnecter quand la session a expiré', async () => {
    // Préparer : l'API répond 401
    apiRespondsWith(401);
    const user = userEvent.setup();
    renderWithProviders(<NewProjectForm />);

    // Agir
    await user.type(screen.getByLabelText('Titre du projet'), 'Nuit blanche');
    await user.click(screen.getByRole('button', { name: 'Commencer' }));

    // Vérifier
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ta session a expiré : connecte-toi de nouveau.',
    );
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/fr/login',
    );
  });

  it("annonce un échec de l'API", async () => {
    // Préparer
    apiRespondsWith(500);
    const user = userEvent.setup();
    renderWithProviders(<NewProjectForm />);

    // Agir
    await user.type(screen.getByLabelText('Titre du projet'), 'Nuit blanche');
    await user.click(screen.getByRole('button', { name: 'Commencer' }));

    // Vérifier
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le projet n’a pas pu être créé. Réessaie dans un instant.',
    );
  });
});
