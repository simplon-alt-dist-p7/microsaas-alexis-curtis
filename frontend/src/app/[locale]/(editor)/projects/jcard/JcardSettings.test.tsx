import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { stubBrowserText } from '@/test/stubBrowserText';
import { apiReplies, NUIT_BLANCHE } from '../../fixtures';
import Jcard from './Jcard';

// La colonne des réglages vit dans l'étape : elle se teste dans l'écran entier.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// Une modification envoyée à l'API, partie de la version lue (If-Match), avec ce corps.
function patchOf(body: object): unknown {
  return expect.objectContaining({
    method: 'PATCH',
    headers: expect.objectContaining({ 'If-Match': '"1"' }) as unknown,
    body: JSON.stringify(body),
  });
}

// La colonne « Configuration », une fois le projet lu.
function settingsColumn(name = 'Configuration'): Promise<HTMLElement> {
  return screen.findByRole('region', { name });
}

function recto(): HTMLElement {
  return screen.getByRole('img', { name: 'Recto de la J-card' });
}

describe('La configuration de la J-card', () => {
  beforeEach(() => {
    stubBrowserText();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('montre le titre imprimé, les mentions et les options de la liste du projet', async () => {
    // Préparer
    apiReplies([
      {
        status: 200,
        body: {
          ...NUIT_BLANCHE,
          jcardNotes: 'C60 · Type I',
          showDurations: false,
        },
        version: '"1"',
      },
    ]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    const settings = await settingsColumn();
    expect(within(settings).getByLabelText('Titre imprimé')).toHaveValue(
      'Nuit blanche',
    );
    expect(within(settings).getByLabelText('Mentions')).toHaveValue(
      'C60 · Type I',
    );
    expect(
      within(settings).getByRole('checkbox', { name: 'Numéroter les titres' }),
    ).toBeChecked();
    expect(
      within(settings).getByRole('checkbox', { name: 'Afficher les durées' }),
    ).not.toBeChecked();
  });

  it('enregistre le titre imprimé quand on quitte le champ, et la J-card l’imprime sur deux lignes', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: { ...NUIT_BLANCHE, jcardTitle: 'Nuit\nblanche' },
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const settings = await settingsColumn();
    const field = within(settings).getByLabelText('Titre imprimé');

    // Agir
    await user.clear(field);
    await user.type(field, 'Nuit{Enter}blanche');
    await user.tab();

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767',
      patchOf({ jcardTitle: 'Nuit\nblanche' }),
    );
    expect(
      await within(settings).findByText('Enregistré.'),
    ).toBeInTheDocument();
    // le titre est imprimé deux fois, en façade et sur le dos
    expect(within(recto()).getAllByText('NUIT')).toHaveLength(2);
    expect(within(recto()).getAllByText('BLANCHE')).toHaveLength(2);
  });

  it('enregistre des mentions vidées, que la J-card n’imprime plus', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [
        {
          status: 200,
          body: { ...NUIT_BLANCHE, jcardNotes: 'C60 · Type I' },
          version: '"1"',
        },
      ],
      [{ status: 200, body: NUIT_BLANCHE, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const settings = await settingsColumn();

    // Agir
    await user.clear(within(settings).getByLabelText('Mentions'));
    await user.tab();

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767',
      patchOf({ jcardNotes: '' }),
    );
    await waitFor(() =>
      expect(
        within(recto()).queryByText('C60 · TYPE I'),
      ).not.toBeInTheDocument(),
    );
  });

  it('refuse un titre imprimé vidé, sans l’envoyer', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const settings = await settingsColumn();
    const field = within(settings).getByLabelText('Titre imprimé');

    // Agir
    await user.clear(field);
    await user.tab();

    // Vérifier
    expect(field).toHaveAccessibleDescription(
      'Le titre imprimé est obligatoire',
    );
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('refuse des mentions de plus de 500 caractères, sans les envoyer', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const settings = await settingsColumn();
    const field = within(settings).getByLabelText('Mentions');

    // Agir : coller le texte d'un coup, plutôt que le taper lettre à lettre
    await user.click(field);
    await user.paste('M'.repeat(501));
    await user.tab();

    // Vérifier
    expect(field).toHaveAccessibleDescription('500 caractères au plus');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('n’envoie rien quand on quitte un champ sans le changer', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const settings = await settingsColumn();

    // Agir
    await user.click(within(settings).getByLabelText('Titre imprimé'));
    await user.tab();

    // Vérifier
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('décoche la numérotation : la case suit le choix pendant l’enregistrement, puis la J-card l’applique', async () => {
    // Préparer : la réponse attend le signal du test
    let answerWrite = (): void => undefined;
    const writeAnswered = new Promise<void>((resolve) => {
      answerWrite = resolve;
    });
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: { ...NUIT_BLANCHE, numberedTracklist: false },
          version: '"2"',
          until: writeAnswered,
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const settings = await settingsColumn();
    const numbering = within(settings).getByRole('checkbox', {
      name: 'Numéroter les titres',
    });

    // Agir
    await user.click(numbering);

    // Vérifier : la réponse n'est pas encore là
    expect(numbering).not.toBeChecked();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767',
      patchOf({ numberedTracklist: false }),
    );
    answerWrite();
    expect(await within(recto()).findByText('CEREMONY')).toBeInTheDocument();
    expect(numbering).not.toBeChecked();
  });

  it('coche une option au clavier, avec Espace', async () => {
    // Préparer : la réponse attend le signal du test
    let answerWrite = (): void => undefined;
    const writeAnswered = new Promise<void>((resolve) => {
      answerWrite = resolve;
    });
    const fetchMock = apiReplies(
      [
        {
          status: 200,
          body: { ...NUIT_BLANCHE, showDurations: false },
          version: '"1"',
        },
      ],
      [
        {
          status: 200,
          body: NUIT_BLANCHE,
          version: '"2"',
          until: writeAnswered,
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const settings = await settingsColumn();
    const durations = within(settings).getByRole('checkbox', {
      name: 'Afficher les durées',
    });

    // Agir
    durations.focus();
    await user.keyboard(' ');

    // Vérifier : la case est cochée avant même la réponse
    expect(durations).toBeChecked();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767',
      patchOf({ showDurations: true }),
    );
    answerWrite();
    expect(await within(recto()).findByText('4:23')).toBeInTheDocument();
  });

  it('dit qu’une option n’a pas pu être enregistrée, et remet la case comme l’API la garde', async () => {
    // Préparer
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 500 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const settings = await settingsColumn();
    const numbering = within(settings).getByRole('checkbox', {
      name: 'Numéroter les titres',
    });

    // Agir
    await user.click(numbering);

    // Vérifier
    expect(
      await within(settings).findByText(
        'La modification n’a pas pu être enregistrée. Réessaie dans un instant.',
      ),
    ).toBeInTheDocument();
    expect(numbering).toBeChecked();
  });

  it('relit le projet quand un autre appareil l’a changé (412)', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [
        { status: 200, body: NUIT_BLANCHE, version: '"1"' },
        {
          status: 200,
          body: { ...NUIT_BLANCHE, showDurations: false },
          version: '"2"',
        },
      ],
      [{ status: 412 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const settings = await settingsColumn();
    const numbering = within(settings).getByRole('checkbox', {
      name: 'Numéroter les titres',
    });

    // Agir
    await user.click(numbering);

    // Vérifier
    expect(
      await within(settings).findByText(
        'Le projet a changé sur un autre appareil : vérifie la J-card, puis recommence.',
      ),
    ).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    await waitFor(() =>
      expect(
        within(settings).getByRole('checkbox', {
          name: 'Afficher les durées',
        }),
      ).not.toBeChecked(),
    );
  });

  it('invite à se reconnecter quand la session a expiré', async () => {
    // Préparer
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 401 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const settings = await settingsColumn();
    const field = within(settings).getByLabelText('Titre imprimé');

    // Agir
    await user.type(field, ' (face A)');
    await user.tab();

    // Vérifier
    expect(
      await within(settings).findByText(
        'Ta session a expiré : connecte-toi de nouveau.',
      ),
    ).toBeInTheDocument();
    expect(
      within(settings).getByRole('link', { name: 'Se connecter' }),
    ).toHaveAttribute('href', '/fr/login');
  });

  it('existe en anglais', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Jcard />, 'en');

    // Vérifier
    const settings = await settingsColumn('Settings');
    expect(within(settings).getByLabelText('Printed title')).toHaveValue(
      'Nuit blanche',
    );
    expect(within(settings).getByLabelText('Notes')).toHaveValue('');
    expect(
      within(settings).getByRole('checkbox', { name: 'Number the tracks' }),
    ).toBeChecked();
    expect(
      within(settings).getByRole('checkbox', { name: 'Show durations' }),
    ).toBeChecked();
  });
});
