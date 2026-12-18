import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { stubBrowserText } from '@/test/stubBrowserText';
import { stubScreen } from '@/test/stubScreen';
import { apiReplies, NUIT_BLANCHE } from '../../fixtures';
import type { Project } from '../../project';
import Jcard from './Jcard';

// Les éléments vivent dans l'étape : ils se testent dans l'écran entier.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// jsdom ne sait pas ouvrir une fenêtre modale. La doublure fait comme le navigateur :
// showModal() ouvre la fenêtre (attribut open), close() la ferme et envoie l'événement close.
HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};

// Le projet après une modification du titre de la façade, son premier élément.
function withFrontTitle(
  changes: Partial<
    Pick<
      Project['elements'][number],
      'posXMm' | 'posYMm' | 'widthMm' | 'heightMm' | 'rotationDegrees'
    >
  >,
): Project {
  return {
    ...NUIT_BLANCHE,
    elements: NUIT_BLANCHE.elements.map((element) =>
      element.number === 1 ? { ...element, ...changes } : element,
    ),
  };
}

// Une écriture sur un élément, partie de la version lue (If-Match), avec ce corps.
function writeOf(method: 'PATCH' | 'DELETE', body?: object): unknown {
  return expect.objectContaining({
    method,
    headers: expect.objectContaining({ 'If-Match': '"1"' }) as unknown,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function elementsColumn(): Promise<HTMLElement> {
  return screen.findByRole('region', { name: 'Éléments' });
}

// Sélectionne le titre de la façade dans la liste et rend son panneau.
async function selectFrontTitle(user: UserEvent): Promise<HTMLElement> {
  const column = await elementsColumn();
  await user.click(
    within(column).getByRole('button', {
      name: 'Titre · Nuit blanche · Façade',
    }),
  );
  return within(column).getByRole('region', {
    name: 'Élément sélectionné · Titre · Nuit blanche',
  });
}

describe('Les éléments de la J-card, sur un grand écran', () => {
  beforeEach(() => {
    stubBrowserText();
    stubScreen(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('liste les éléments du recto, du dessus vers le fond, nommés par leur donnée et leur volet', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    const column = await elementsColumn();
    // les lignes, et non les poignées : leurs boutons disent s'ils sont sélectionnés
    expect(
      within(column)
        .getAllByRole('button', { pressed: false })
        .map((button) => button.textContent),
    ).toEqual([
      'Mentions · Rabat',
      'Liste des titres · Face A · Rabat',
      'Titre · Nuit blanche · Dos',
      'Durée · 5 titres · 20:44 · Façade',
      'Titre · Nuit blanche · Façade',
    ]);
  });

  it('montre les cotes de l’élément sélectionné', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);

    // Agir
    const panel = await selectFrontTitle(user);

    // Vérifier : une espace insécable (\u00a0) colle chaque cote à son unité
    expect(
      within(await elementsColumn()).getByRole('button', {
        name: 'Titre · Nuit blanche · Façade',
      }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(within(panel).getByLabelText('X')).toHaveValue('5,9\u00a0mm');
    expect(within(panel).getByLabelText('Y')).toHaveValue('30,0\u00a0mm');
    expect(within(panel).getByLabelText('Largeur')).toHaveValue('89,6\u00a0mm');
    expect(within(panel).getByLabelText('Hauteur')).toHaveValue('9,0\u00a0mm');
    expect(within(panel).getByLabelText('Rotation')).toHaveValue('0°');
  });

  it('enregistre une cote quand on quitte son champ, avec la version lue', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: withFrontTitle({ posXMm: 10 }),
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const panel = await selectFrontTitle(user);

    // Agir
    await user.clear(within(panel).getByLabelText('X'));
    await user.type(within(panel).getByLabelText('X'), '10');
    await user.tab();

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements/1',
      writeOf('PATCH', { posXMm: 10 }),
    );
    await waitFor(() =>
      expect(within(panel).getByLabelText('X')).toHaveValue('10,0\u00a0mm'),
    );
  });

  it('refuse une cote illisible ou une taille nulle, sans l’envoyer', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const panel = await selectFrontTitle(user);

    // Agir
    await user.clear(within(panel).getByLabelText('X'));
    await user.type(within(panel).getByLabelText('X'), 'à gauche');
    await user.clear(within(panel).getByLabelText('Largeur'));
    await user.type(within(panel).getByLabelText('Largeur'), '0');
    await user.tab();

    // Vérifier
    expect(within(panel).getByLabelText('X')).toHaveAccessibleDescription(
      'Écris une longueur en millimètres, par exemple 12,5',
    );
    expect(within(panel).getByLabelText('Largeur')).toHaveAccessibleDescription(
      'La taille doit dépasser 0 mm',
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('fait pivoter l’élément d’un quart de tour, dans un sens ou dans l’autre', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: withFrontTitle({ rotationDegrees: 90 }),
          version: '"2"',
        },
        {
          status: 200,
          body: withFrontTitle({ rotationDegrees: 0 }),
          version: '"3"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const panel = await selectFrontTitle(user);

    // Agir
    await user.click(
      within(panel).getByRole('button', {
        name: 'Pivoter de 90° vers la droite',
      }),
    );

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements/1',
      writeOf('PATCH', { rotationDegrees: 90 }),
    );
    await waitFor(() =>
      expect(within(panel).getByLabelText('Rotation')).toHaveValue('90°'),
    );
    await user.click(
      within(panel).getByRole('button', {
        name: 'Pivoter de 90° vers la gauche',
      }),
    );
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/projects/767/elements/1',
      expect.objectContaining({
        body: JSON.stringify({ rotationDegrees: 0 }),
      }),
    );
  });

  it('supprime l’élément : il quitte la liste, et un message le dit et reçoit le focus', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: {
            ...NUIT_BLANCHE,
            elements: NUIT_BLANCHE.elements.filter(
              (element) => element.number !== 1,
            ),
          },
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const panel = await selectFrontTitle(user);

    // Agir
    await user.click(within(panel).getByRole('button', { name: 'Supprimer' }));

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements/1',
      writeOf('DELETE'),
    );
    const column = await elementsColumn();
    const message = await within(column).findByText(
      '« Titre · Nuit blanche » est supprimé.',
    );
    expect(message).toHaveFocus();
    expect(
      within(column).queryByRole('button', {
        name: 'Titre · Nuit blanche · Façade',
      }),
    ).not.toBeInTheDocument();
  });

  it('sélectionne un élément d’un clic sur l’aperçu', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const recto = await screen.findByRole('img', {
      name: 'Recto de la J-card',
    });

    // Agir : le premier « NUIT BLANCHE » dessiné est celui de la façade
    await user.click(within(recto).getAllByText('NUIT BLANCHE')[0]);

    // Vérifier
    expect(
      within(await elementsColumn()).getByRole('region', {
        name: 'Élément sélectionné · Titre · Nuit blanche',
      }),
    ).toBeInTheDocument();
  });

  it('garde ses cotes à jour quand la forme de la J-card déplace l’élément', async () => {
    // Préparer : un volet de plus fait descendre les éléments de 63,41 mm
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: { ...withFrontTitle({ posYMm: 93.41 }), panelCount: 4 },
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const panel = await selectFrontTitle(user);

    // Agir
    await user.click(screen.getByRole('radio', { name: '4 volets 167,4 mm' }));

    // Vérifier
    await waitFor(() =>
      expect(within(panel).getByLabelText('Y')).toHaveValue('93,41\u00a0mm'),
    );
  });
});

// Les lignes de la liste, du dessus vers le fond : leurs boutons de sélection, pas leurs poignées.
function listedElements(column: HTMLElement): string[] {
  return within(column)
    .getAllByRole('button', { pressed: false })
    .map((button) => button.textContent ?? '');
}

// Le projet après que la durée de la face A (élément 2) a pris le rang du titre du dos (3).
// L'API rend les éléments du fond vers le dessus : la liste les trie ainsi.
const DURATION_IN_FRONT_OF_SPINE: Project = {
  ...NUIT_BLANCHE,
  elements: [1, 3, 2, 4, 5, 6].map((elementNumber, index) => {
    const element = NUIT_BLANCHE.elements.find(
      (each) => each.number === elementNumber,
    );
    if (element === undefined) {
      throw new Error(`Aucun élément ${elementNumber} dans le projet de test`);
    }
    return { ...element, stackRank: index + 1 };
  }),
};

describe('La pile des éléments', () => {
  beforeEach(() => {
    stubBrowserText();
    stubScreen(true);
    // jsdom ne place rien : chaque ligne reçoit une boîte de 44 px, l'une sous l'autre, pour
    // que dnd-kit trouve la place où poser un élément déplacé au clavier.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        const item = this.closest('li');
        const index =
          item?.parentElement === null || item === null
            ? 0
            : Array.from(item.parentElement.children).indexOf(item);
        const top = index * 44;
        return {
          x: 0,
          y: top,
          top,
          left: 0,
          width: 250,
          height: 44,
          right: 250,
          bottom: top + 44,
          toJSON: () => ({}),
        };
      },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('donne à chaque élément une poignée nommée par son nom et son volet', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    const column = await elementsColumn();
    expect(
      within(column).getByRole('button', {
        name: 'Déplacer « Titre · Nuit blanche · Dos »',
      }),
    ).toHaveAttribute('aria-roledescription', 'poignée');
    expect(
      within(column).getAllByRole('button', { name: /^Déplacer/ }),
    ).toHaveLength(5);
  });

  it('passe un élément devant au clavier : il prend le rang de celui dont il prend la place', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 200, body: DURATION_IN_FRONT_OF_SPINE, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await elementsColumn();

    // Agir : Espace prend la durée, la flèche la monte d'une place, Espace la pose
    within(column)
      .getByRole('button', {
        name: 'Déplacer « Durée · 5 titres · 20:44 · Façade »',
      })
      .focus();
    await user.keyboard(' ');
    await user.keyboard('{ArrowUp}');
    await user.keyboard(' ');

    // Vérifier
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767/elements/2',
        writeOf('PATCH', { stackRank: 3 }),
      ),
    );
    await waitFor(() =>
      expect(listedElements(column)).toEqual([
        'Mentions · Rabat',
        'Liste des titres · Face A · Rabat',
        'Durée · 5 titres · 20:44 · Façade',
        'Titre · Nuit blanche · Dos',
        'Titre · Nuit blanche · Façade',
      ]),
    );
  });

  it('montre l’élément à sa nouvelle place avant la réponse de l’API', async () => {
    // Préparer : la réponse attend le signal du test
    let answerMove = (): void => undefined;
    const moveAnswered = new Promise<void>((resolve) => {
      answerMove = resolve;
    });
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: DURATION_IN_FRONT_OF_SPINE,
          version: '"2"',
          until: moveAnswered,
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await elementsColumn();

    // Agir
    within(column)
      .getByRole('button', {
        name: 'Déplacer « Durée · 5 titres · 20:44 · Façade »',
      })
      .focus();
    await user.keyboard(' ');
    await user.keyboard('{ArrowUp}');
    await user.keyboard(' ');

    // Vérifier : la réponse n'est pas encore là
    await waitFor(() =>
      expect(listedElements(column)[2]).toBe(
        'Durée · 5 titres · 20:44 · Façade',
      ),
    );
    answerMove();
    await waitFor(() =>
      expect(listedElements(column)[3]).toBe('Titre · Nuit blanche · Dos'),
    );
  });

  it('remet l’élément à sa place quand l’API refuse, et le dit', async () => {
    // Préparer
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 500 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await elementsColumn();

    // Agir
    within(column)
      .getByRole('button', {
        name: 'Déplacer « Durée · 5 titres · 20:44 · Façade »',
      })
      .focus();
    await user.keyboard(' ');
    await user.keyboard('{ArrowUp}');
    await user.keyboard(' ');

    // Vérifier
    expect(
      await within(column).findByText(
        'La modification n’a pas pu être enregistrée. Réessaie dans un instant.',
      ),
    ).toBeInTheDocument();
    expect(listedElements(column)[3]).toBe('Durée · 5 titres · 20:44 · Façade');
  });
});

describe('Les éléments de la J-card, sur un téléphone', () => {
  beforeEach(() => {
    stubBrowserText();
    stubScreen(false);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('ouvre la liste par son bouton, puis l’élément choisi dans une feuille basse, que « Terminé » ferme', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const toggle = await screen.findByRole('button', { name: 'Éléments' });

    // Agir
    await user.click(toggle);
    await user.click(
      screen.getByRole('button', { name: 'Titre · Nuit blanche · Façade' }),
    );

    // Vérifier
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const sheet = screen.getByRole('dialog', {
      name: 'Élément sélectionné · Titre · Nuit blanche',
    });
    expect(within(sheet).getByLabelText('Y')).toHaveValue('30,0\u00a0mm');
    await user.click(within(sheet).getByRole('button', { name: 'Terminé' }));
    expect(sheet).not.toHaveAttribute('open');
  });
});

describe('Les éléments de la J-card, en anglais', () => {
  beforeEach(() => {
    stubBrowserText();
    stubScreen(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('existe en anglais', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
    const user = userEvent.setup();

    // Agir
    renderWithProviders(<Jcard />, 'en');
    const column = await screen.findByRole('region', { name: 'Elements' });
    await user.click(
      within(column).getByRole('button', {
        name: 'Title · Nuit blanche · Front',
      }),
    );

    // Vérifier
    const panel = within(column).getByRole('region', {
      name: 'Selected element · Title · Nuit blanche',
    });
    expect(within(panel).getByLabelText('Width')).toHaveValue('89.6\u00a0mm');
    expect(
      within(panel).getByRole('button', { name: 'Rotate 90° right' }),
    ).toBeInTheDocument();
    expect(
      within(column).getByRole('button', {
        name: 'Duration · 5 tracks · 20:44 · Front',
      }),
    ).toBeInTheDocument();
  });
});
