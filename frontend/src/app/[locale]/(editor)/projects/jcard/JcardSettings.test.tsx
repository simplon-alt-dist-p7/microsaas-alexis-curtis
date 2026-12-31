import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { stubBrowserText } from '@/test/stubBrowserText';
import { stubDialog } from '@/test/stubDialog';
import { stubScreen } from '@/test/stubScreen';
import { apiReplies, NUIT_BLANCHE } from '../../fixtures';
import Jcard from './Jcard';

// La colonne des réglages vit dans l'étape : elle se teste dans l'écran entier.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// jsdom ne sait pas ouvrir une fenêtre modale : une doublure fait comme le navigateur.
stubDialog();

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
    stubScreen(false);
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

  describe('La forme de la J-card', () => {
    it('montre la forme du projet, et la longueur dépliée de chaque nombre de volets', async () => {
      // Préparer
      apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

      // Agir
      renderWithProviders(<Jcard />);

      // Vérifier
      const settings = await settingsColumn();
      expect(
        within(settings).getByRole('radio', { name: 'J-card Rabat replié' }),
      ).toBeChecked();
      expect(
        within(settings).getByRole('radio', { name: 'Standard 26,5 mm' }),
      ).toBeChecked();
      expect(
        within(settings).getByRole('radio', { name: '3 volets 104 mm' }),
      ).toBeChecked();
      expect(
        within(settings).getByRole('radio', { name: '4 volets 167,4 mm' }),
      ).not.toBeChecked();
      expect(
        within(settings).getByRole('radio', { name: '5 volets 229,2 mm' }),
      ).not.toBeChecked();
      expect(
        screen.getByText('J-card dépliée · 101,5 × 104 mm · 3 volets'),
      ).toBeInTheDocument();
    });

    it('passe à 4 volets : la J-card s’allonge, et sa légende le dit', async () => {
      // Préparer
      const fetchMock = apiReplies(
        [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
        [
          {
            status: 200,
            body: { ...NUIT_BLANCHE, panelCount: 4 },
            version: '"2"',
          },
        ],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();

      // Agir
      await user.click(
        within(settings).getByRole('radio', { name: '4 volets 167,4 mm' }),
      );

      // Vérifier
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767',
        patchOf({ panelCount: 4 }),
      );
      expect(
        await screen.findByText('J-card dépliée · 101,5 × 167,4 mm · 4 volets'),
      ).toBeInTheDocument();
      expect(recto()).toHaveAttribute(
        'viewBox',
        expect.stringMatching(/^0 0 101\.5 167\.41/),
      );
    });

    it('passe en U-card : le dos plein et ses trous, le rabat désactivé et l’avertissement des ergots', async () => {
      // Préparer
      const fetchMock = apiReplies(
        [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
        [
          {
            status: 200,
            body: { ...NUIT_BLANCHE, insertType: 'ucard' },
            version: '"2"',
          },
        ],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();

      // Agir
      await user.click(
        within(settings).getByRole('radio', {
          name: 'U-card Dos plein, percé',
        }),
      );

      // Vérifier
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767',
        patchOf({ insertType: 'ucard' }),
      );
      expect(
        await screen.findByText('U-card dépliée · 101,5 × 142,5 mm · 3 volets'),
      ).toBeInTheDocument();
      expect(
        within(settings).getByText(
          'Réservée aux boîtiers sans ergots : vérifie le tien avant d’imprimer.',
        ),
      ).toBeInTheDocument();
      expect(
        within(settings).getByRole('radio', { name: 'Court 12,7 mm' }),
      ).toBeDisabled();
      expect(
        within(settings).getByRole('group', { name: 'Rabat arrière' }),
      ).toHaveAccessibleDescription(
        'Une U-card n’a pas de rabat : son dos est plein.',
      );
      expect(
        within(settings).getByRole('radio', { name: '3 volets 142,5 mm' }),
      ).toBeChecked();
      // les deux trous des axes du boîtier, dessinés dans le dos plein
      expect(recto().querySelectorAll('circle')).toHaveLength(2);
    });

    it('invite à vérifier le boîtier quand le rabat est court, et raccourcit la J-card', async () => {
      // Préparer
      const fetchMock = apiReplies(
        [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
        [
          {
            status: 200,
            body: { ...NUIT_BLANCHE, flapType: 'short' },
            version: '"2"',
          },
        ],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();

      // Agir
      await user.click(
        within(settings).getByRole('radio', { name: 'Court 12,7 mm' }),
      );

      // Vérifier
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767',
        patchOf({ flapType: 'short' }),
      );
      expect(
        await screen.findByText('J-card dépliée · 101,5 × 90,2 mm · 3 volets'),
      ).toBeInTheDocument();
      expect(
        within(settings).getByRole('group', { name: 'Rabat arrière' }),
      ).toHaveAccessibleDescription(
        'Vérifie le creux de rabat de ton boîtier avant d’imprimer.',
      );
      expect(
        within(settings).getByRole('radio', { name: '3 volets 90,2 mm' }),
      ).toBeChecked();
      expect(recto().querySelectorAll('circle')).toHaveLength(0);
    });

    it('dit pourquoi un volet ne peut pas être retiré (409), et garde le nombre de volets', async () => {
      // Préparer
      apiReplies(
        [
          {
            status: 200,
            body: { ...NUIT_BLANCHE, panelCount: 4 },
            version: '"1"',
          },
        ],
        [{ status: 409 }],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();

      // Agir
      await user.click(
        within(settings).getByRole('radio', { name: '3 volets 104 mm' }),
      );

      // Vérifier
      expect(
        await within(settings).findByText(
          'Des éléments sont posés sur les volets à retirer : déplace-les ou supprime-les d’abord.',
        ),
      ).toBeInTheDocument();
      expect(
        within(settings).getByRole('radio', { name: '4 volets 167,4 mm' }),
      ).toBeChecked();
    });

    it('change le nombre de volets au clavier, avec les flèches', async () => {
      // Préparer
      const fetchMock = apiReplies(
        [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
        [
          {
            status: 200,
            body: { ...NUIT_BLANCHE, panelCount: 4 },
            version: '"2"',
          },
        ],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();

      // Agir
      within(settings).getByRole('radio', { name: '3 volets 104 mm' }).focus();
      await user.keyboard('{ArrowRight}');

      // Vérifier
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767',
        patchOf({ panelCount: 4 }),
      );
    });
  });

  describe('Le jeu typographique', () => {
    it('montre le jeu typographique du projet parmi les trois', async () => {
      // Préparer
      apiReplies([
        {
          status: 200,
          body: { ...NUIT_BLANCHE, typeSet: 'vermilion' },
          version: '"1"',
        },
      ]);

      // Agir
      renderWithProviders(<Jcard />);

      // Vérifier
      const settings = await settingsColumn();
      const typeSets = within(settings).getByRole('group', {
        name: 'Jeu typographique',
      });
      expect(
        within(typeSets)
          .getAllByRole('radio')
          .map((radio) => radio.getAttribute('value')),
      ).toEqual(['dark', 'white', 'vermilion']);
      expect(
        within(typeSets).getByRole('radio', { name: 'Vermillon' }),
      ).toBeChecked();
    });

    it('passe au jeu Blanc : le choix se montre pendant l’enregistrement, puis la J-card s’écrit en casse normale', async () => {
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
            body: { ...NUIT_BLANCHE, typeSet: 'white' },
            version: '"2"',
            until: writeAnswered,
          },
        ],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();
      expect(
        await within(recto()).findAllByText('NUIT BLANCHE'),
      ).not.toHaveLength(0);

      // Agir
      await user.click(within(settings).getByRole('radio', { name: 'Blanc' }));

      // Vérifier : la réponse n'est pas encore là
      expect(
        within(settings).getByRole('radio', { name: 'Blanc' }),
      ).toBeChecked();
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767',
        patchOf({ typeSet: 'white' }),
      );
      answerWrite();
      expect(
        await within(recto()).findAllByText('Nuit blanche'),
      ).not.toHaveLength(0);
      expect(
        within(recto()).queryByText('NUIT BLANCHE'),
      ).not.toBeInTheDocument();
    });

    it('dit qu’un jeu n’a pas pu être enregistré, et garde celui que l’API garde', async () => {
      // Préparer
      apiReplies(
        [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
        [{ status: 500 }],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();

      // Agir
      await user.click(
        within(settings).getByRole('radio', { name: 'Vermillon' }),
      );

      // Vérifier
      const typeSets = within(settings).getByRole('group', {
        name: 'Jeu typographique',
      });
      expect(
        await within(typeSets).findByText(
          'La modification n’a pas pu être enregistrée. Réessaie dans un instant.',
        ),
      ).toBeInTheDocument();
      expect(
        within(typeSets).getByRole('radio', { name: 'Sombre' }),
      ).toBeChecked();
    });
  });

  describe('Les onglets Modèle et Fond', () => {
    it('ouvre l’onglet Modèle, puis l’onglet Fond au clic', async () => {
      // Préparer
      apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();
      const templateTab = within(settings).getByRole('tab', { name: 'Modèle' });
      expect(templateTab).toHaveAttribute('aria-selected', 'true');
      expect(
        within(settings).getByRole('group', { name: 'Jeu typographique' }),
      ).toBeInTheDocument();

      // Agir
      await user.click(within(settings).getByRole('tab', { name: 'Fond' }));

      // Vérifier
      expect(
        within(settings).getByRole('tab', { name: 'Fond' }),
      ).toHaveAttribute('aria-selected', 'true');
      expect(templateTab).toHaveAttribute('aria-selected', 'false');
      expect(
        within(settings).getByRole('tabpanel', { name: 'Fond' }),
      ).toBeInTheDocument();
      expect(
        within(settings).getByRole('group', { name: 'Couleur de fond' }),
      ).toBeInTheDocument();
      expect(
        within(settings).queryByRole('group', { name: 'Jeu typographique' }),
      ).not.toBeInTheDocument();
    });

    it('passe d’un onglet à l’autre au clavier, avec les flèches, Début et Fin', async () => {
      // Préparer
      apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();
      const templateTab = within(settings).getByRole('tab', { name: 'Modèle' });
      const backgroundTab = within(settings).getByRole('tab', { name: 'Fond' });
      templateTab.focus();

      // Agir et vérifier : l'onglet atteint s'ouvre et prend le focus
      await user.keyboard('{ArrowRight}');
      expect(backgroundTab).toHaveFocus();
      expect(backgroundTab).toHaveAttribute('aria-selected', 'true');
      await user.keyboard('{ArrowRight}');
      expect(templateTab).toHaveFocus();
      await user.keyboard('{End}');
      expect(backgroundTab).toHaveFocus();
      await user.keyboard('{Home}');
      expect(templateTab).toHaveFocus();
      await user.keyboard('{ArrowLeft}');
      expect(backgroundTab).toHaveFocus();
      expect(backgroundTab).toHaveAttribute('aria-selected', 'true');
      // un seul onglet dans l'ordre de tabulation : celui qui est ouvert
      expect(templateTab).toHaveAttribute('tabindex', '-1');
      expect(backgroundTab).toHaveAttribute('tabindex', '0');
    });
  });

  describe('Repartir d’un modèle', () => {
    // Le projet tel que l'API le rend reparti du modèle Blanc : sa palette, son jeu et ses blocs.
    const FROM_WHITE = {
      ...NUIT_BLANCHE,
      typeSet: 'white',
      colors: { primary: '#F9F9F6', secondary: '#1A1C1B', accent: '#B81211' },
    };

    it('propose les trois modèles en vignettes', async () => {
      // Préparer
      apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

      // Agir
      renderWithProviders(<Jcard />);

      // Vérifier
      const settings = await settingsColumn();
      const templates = within(settings).getByRole('group', {
        name: 'Repartir d’un modèle',
      });
      expect(
        within(templates)
          .getAllByRole('button')
          .map((button) => button.textContent),
      ).toEqual(['Sombre', 'Blanc', 'Vermillon']);
    });

    it('demande confirmation, puis repart du modèle Blanc : la J-card en prend les couleurs et le jeu', async () => {
      // Préparer
      const fetchMock = apiReplies(
        [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
        [{ status: 200, body: FROM_WHITE, version: '"2"' }],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();

      // Agir
      await user.click(within(settings).getByRole('button', { name: 'Blanc' }));
      const dialog = screen.getByRole('alertdialog', {
        name: 'Repartir du modèle Blanc ?',
      });
      // la fenêtre dit ce qui sera remplacé, et un lecteur d'écran le lit dès l'ouverture
      expect(dialog).toHaveAccessibleDescription(
        /tes éléments du recto et du verso sont remplacés/,
      );
      await user.click(
        within(dialog).getByRole('button', { name: 'Repartir' }),
      );

      // Vérifier
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767/template',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ 'If-Match': '"1"' }) as unknown,
          body: JSON.stringify({ template: 'white' }),
        }),
      );
      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      });
      expect(recto().querySelector('rect')).toHaveAttribute('fill', '#F9F9F6');
      expect(
        await within(recto()).findAllByText('Nuit blanche'),
      ).not.toHaveLength(0);
    });

    it('n’envoie rien quand on annule', async () => {
      // Préparer
      const fetchMock = apiReplies([
        { status: 200, body: NUIT_BLANCHE, version: '"1"' },
      ]);
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();
      await user.click(
        within(settings).getByRole('button', { name: 'Vermillon' }),
      );

      // Agir
      await user.click(
        within(
          screen.getByRole('alertdialog', {
            name: 'Repartir du modèle Vermillon ?',
          }),
        ).getByRole('button', { name: 'Annuler' }),
      );

      // Vérifier
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(recto().querySelector('rect')).toHaveAttribute('fill', '#1A1C1B');
    });

    it('dit dans la fenêtre que le départ a échoué, et garde la J-card', async () => {
      // Préparer
      apiReplies(
        [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
        [{ status: 500 }],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();
      await user.click(within(settings).getByRole('button', { name: 'Blanc' }));
      const dialog = screen.getByRole('alertdialog', {
        name: 'Repartir du modèle Blanc ?',
      });

      // Agir
      await user.click(
        within(dialog).getByRole('button', { name: 'Repartir' }),
      );

      // Vérifier
      expect(
        await within(dialog).findByText(
          'La modification n’a pas pu être enregistrée. Réessaie dans un instant.',
        ),
      ).toBeInTheDocument();
      expect(dialog).toHaveAttribute('open');
      expect(recto().querySelector('rect')).toHaveAttribute('fill', '#1A1C1B');
    });

    it('oublie l’échec précédent quand on rouvre la fenêtre', async () => {
      // Préparer : un départ a échoué, puis la fenêtre a été fermée
      apiReplies(
        [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
        [{ status: 500 }],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const settings = await settingsColumn();
      await user.click(within(settings).getByRole('button', { name: 'Blanc' }));
      const dialog = screen.getByRole('alertdialog', {
        name: 'Repartir du modèle Blanc ?',
      });
      await user.click(
        within(dialog).getByRole('button', { name: 'Repartir' }),
      );
      await within(dialog).findByText(
        'La modification n’a pas pu être enregistrée. Réessaie dans un instant.',
      );
      await user.click(within(dialog).getByRole('button', { name: 'Annuler' }));

      // Agir
      await user.click(
        within(settings).getByRole('button', { name: 'Vermillon' }),
      );

      // Vérifier
      const reopened = screen.getByRole('alertdialog', {
        name: 'Repartir du modèle Vermillon ?',
      });
      expect(within(reopened).getByRole('alert')).toBeEmptyDOMElement();
    });
  });

  describe('La couleur de fond', () => {
    // L'onglet Fond, ouvert.
    async function backgroundPanel(
      user: ReturnType<typeof userEvent.setup>,
    ): Promise<HTMLElement> {
      const settings = await settingsColumn();
      await user.click(within(settings).getByRole('tab', { name: 'Fond' }));
      return within(settings).getByRole('tabpanel', { name: 'Fond' });
    }

    it('montre la couleur de fond du projet parmi les cinq', async () => {
      // Préparer
      apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);

      // Agir
      const panel = await backgroundPanel(user);

      // Vérifier
      expect(
        within(panel)
          .getAllByRole('radio')
          .map((radio) => radio.getAttribute('value')),
      ).toEqual(['#1A1C1B', '#F9F9F6', '#FFED00', '#B81211', '#686000']);
      expect(within(panel).getByRole('radio', { name: 'Noir' })).toBeChecked();
    });

    it('pose la palette du jaune : le choix se montre pendant l’enregistrement, puis la J-card en prend les couleurs', async () => {
      // Préparer : la réponse attend le signal du test
      const yellow = {
        primary: '#FFED00',
        secondary: '#1A1C1B',
        accent: '#B81211',
      };
      let answerWrite = (): void => undefined;
      const writeAnswered = new Promise<void>((resolve) => {
        answerWrite = resolve;
      });
      const fetchMock = apiReplies(
        [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
        [
          {
            status: 200,
            body: { ...NUIT_BLANCHE, colors: yellow },
            version: '"2"',
            until: writeAnswered,
          },
        ],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const panel = await backgroundPanel(user);

      // Agir
      await user.click(within(panel).getByRole('radio', { name: 'Jaune' }));

      // Vérifier : la réponse n'est pas encore là
      expect(within(panel).getByRole('radio', { name: 'Jaune' })).toBeChecked();
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767',
        patchOf({ colors: yellow }),
      );
      answerWrite();
      await waitFor(() => {
        // le premier rectangle de la J-card est son fond
        expect(recto().querySelector('rect')).toHaveAttribute(
          'fill',
          '#FFED00',
        );
      });
    });

    it('dit qu’une couleur n’a pas pu être enregistrée, et garde celle que l’API garde', async () => {
      // Préparer
      apiReplies(
        [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
        [{ status: 500 }],
      );
      const user = userEvent.setup();
      renderWithProviders(<Jcard />);
      const panel = await backgroundPanel(user);

      // Agir
      await user.click(within(panel).getByRole('radio', { name: 'Olive' }));

      // Vérifier
      expect(
        await within(panel).findByText(
          'La modification n’a pas pu être enregistrée. Réessaie dans un instant.',
        ),
      ).toBeInTheDocument();
      expect(within(panel).getByRole('radio', { name: 'Noir' })).toBeChecked();
    });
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
    expect(
      within(settings).getByRole('radio', { name: 'J-card Folded flap' }),
    ).toBeChecked();
    expect(
      within(settings).getByRole('radio', { name: 'Standard 26.5 mm' }),
    ).toBeChecked();
    expect(
      within(settings).getByRole('radio', { name: '4 panels 167.4 mm' }),
    ).not.toBeChecked();
    expect(
      within(
        within(settings).getByRole('group', { name: 'Type set' }),
      ).getByRole('radio', { name: 'Sombre' }),
    ).toBeChecked();
    expect(
      within(settings).getByRole('tab', { name: 'Template' }),
    ).toHaveAttribute('aria-selected', 'true');
    expect(
      within(settings).getByRole('tab', { name: 'Background' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Unfolded J-card · 101.5 × 104 mm · 3 panels'),
    ).toBeInTheDocument();
  });
});
