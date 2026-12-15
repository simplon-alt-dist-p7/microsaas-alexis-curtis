import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import Signup from './Signup';

// Doublure de fetch : l'API, un autre service, répond par ce code HTTP.
function apiRespondsWith(status: number): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

// Remplit le formulaire français et l'envoie.
async function submitForm(
  user: UserEvent,
  values: { name: string; email: string; password: string },
): Promise<void> {
  if (values.name) await user.type(screen.getByLabelText('Nom'), values.name);
  if (values.email)
    await user.type(screen.getByLabelText('Adresse e-mail'), values.email);
  if (values.password)
    await user.type(screen.getByLabelText('Mot de passe'), values.password);
  await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
}

const VALID_VALUES = {
  name: 'Marie Dubois',
  email: 'marie@example.com',
  // 12 caractères : le minimum exact
  password: 'douze-signes',
};

describe("L'écran d'inscription", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("crée le compte dans la langue de la page, puis annonce l'e-mail envoyé", async () => {
    // Préparer
    const fetchMock = apiRespondsWith(201);
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    // Agir
    await submitForm(user, VALID_VALUES);

    // Vérifier
    expect(
      await screen.findByRole('heading', { name: 'Vérifie ta boîte' }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ ...VALID_VALUES, interfaceLanguage: 'fr' }),
      }),
    );
  });

  it("signale chaque champ vide, sans appeler l'API", async () => {
    // Préparer
    const fetchMock = apiRespondsWith(201);
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    // Agir
    await submitForm(user, { name: '', email: '', password: '' });

    // Vérifier : chaque message est rattaché à son champ, et le focus va au premier
    expect(screen.getByLabelText('Nom')).toHaveAccessibleDescription(
      'Le nom est obligatoire',
    );
    expect(screen.getByLabelText('Adresse e-mail')).toHaveAccessibleDescription(
      'Cette adresse e-mail n’est pas valide',
    );
    expect(screen.getByLabelText('Mot de passe')).toBeInvalid();
    expect(screen.getByLabelText('Nom')).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuse les valeurs juste au-delà des limites', async () => {
    // Préparer
    const fetchMock = apiRespondsWith(201);
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    // Agir : un nom de 51 caractères et un mot de passe de 11
    await submitForm(user, {
      name: 'a'.repeat(51),
      email: VALID_VALUES.email,
      password: 'onze-signes',
    });

    // Vérifier
    expect(screen.getByLabelText('Nom')).toHaveAccessibleDescription(
      '50 caractères au plus',
    );
    expect(screen.getByLabelText('Adresse e-mail')).toBeValid();
    expect(screen.getByLabelText('Mot de passe')).toBeInvalid();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refuse un nom fait d'espaces", async () => {
    // Préparer
    apiRespondsWith(201);
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    // Agir
    await submitForm(user, { ...VALID_VALUES, name: '   ' });

    // Vérifier
    expect(screen.getByLabelText('Nom')).toHaveAccessibleDescription(
      'Le nom est obligatoire',
    );
  });

  it("renvoie l'e-mail avec la même inscription", async () => {
    // Préparer : un compte inscrit
    const fetchMock = apiRespondsWith(201);
    const user = userEvent.setup();
    renderWithProviders(<Signup />);
    await submitForm(user, VALID_VALUES);

    // Agir
    await user.click(
      await screen.findByRole('button', { name: 'Renvoyer l’e-mail' }),
    );

    // Vérifier
    expect(
      await screen.findByText('Un nouvel e-mail vient de partir.'),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        body: JSON.stringify({ ...VALID_VALUES, interfaceLanguage: 'fr' }),
      }),
    );
  });

  it('annonce la limite des essais, et garde le formulaire', async () => {
    // Préparer
    apiRespondsWith(429);
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    // Agir
    await submitForm(user, VALID_VALUES);

    // Vérifier
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Trop d’essais en peu de temps. Réessaie dans une minute.',
    );
    expect(
      screen.getByRole('heading', { name: 'Créer un compte' }),
    ).toBeInTheDocument();
  });

  it("annonce l'échec de l'inscription quand l'API ne répond pas", async () => {
    // Préparer : le réseau ne répond pas
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    );
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    // Agir
    await submitForm(user, VALID_VALUES);

    // Vérifier
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'L’inscription n’a pas abouti. Réessaie dans un instant.',
    );
  });

  it('inscrit le compte en anglais depuis la page anglaise', async () => {
    // Préparer
    const fetchMock = apiRespondsWith(201);
    const user = userEvent.setup();
    renderWithProviders(<Signup />, 'en');

    // Agir
    await user.type(screen.getByLabelText('Name'), VALID_VALUES.name);
    await user.type(screen.getByLabelText('Email address'), VALID_VALUES.email);
    await user.type(screen.getByLabelText('Password'), VALID_VALUES.password);
    await user.click(screen.getByRole('button', { name: 'Create my account' }));

    // Vérifier
    expect(
      await screen.findByRole('heading', { name: 'Check your inbox' }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        body: JSON.stringify({ ...VALID_VALUES, interfaceLanguage: 'en' }),
      }),
    );
  });

  it('propose la connexion à qui a déjà un compte', () => {
    // Agir
    renderWithProviders(<Signup />);

    // Vérifier
    expect(
      screen.getByRole('link', { name: 'J’ai déjà un compte' }),
    ).toHaveAttribute('href', '/fr/login');
  });

  it("propose de revenir à la connexion une fois l'e-mail envoyé", async () => {
    // Préparer
    apiRespondsWith(201);
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    // Agir
    await submitForm(user, VALID_VALUES);

    // Vérifier
    expect(
      await screen.findByRole('link', { name: 'Retour à la connexion' }),
    ).toHaveAttribute('href', '/fr/login');
  });
});
