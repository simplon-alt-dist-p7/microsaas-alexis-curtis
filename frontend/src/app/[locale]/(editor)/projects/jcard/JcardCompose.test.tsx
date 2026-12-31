import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { stubBrowserText } from '@/test/stubBrowserText';
import { stubScreen } from '@/test/stubScreen';
import { apiReplies, NUIT_BLANCHE } from '../../fixtures';
import type { Project, ProjectElement } from '../../project';
import Jcard from './Jcard';

// La composition se teste dans l'écran entier, sur un grand écran.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// Un texte libre posé au milieu de la façade, septième élément du projet.
function freeText(content: string): ProjectElement {
  return {
    number: 7,
    type: 'text',
    content,
    surface: 'jcard_front',
    posXMm: 20.75,
    posYMm: 27.5,
    widthMm: 60,
    heightMm: 10,
    rotationDegrees: 0,
    stackRank: 7,
    crossesFold: false,
    crossesWindow: false,
    leavesSafeArea: false,
    lowResolution: false,
  };
}

function withElement(element: ProjectElement): Project {
  return { ...NUIT_BLANCHE, elements: [...NUIT_BLANCHE.elements, element] };
}

// Le projet où le titre de la façade (élément 1) est modifié ainsi.
function withFrontTitle(changes: Partial<ProjectElement>): Project {
  return {
    ...NUIT_BLANCHE,
    elements: NUIT_BLANCHE.elements.map((element) =>
      element.number === 1
        ? ({ ...element, ...changes } as ProjectElement)
        : element,
    ),
  };
}

function elementsColumn(): Promise<HTMLElement> {
  return screen.findByRole('region', { name: 'Éléments' });
}

describe('La composition de la J-card', () => {
  beforeEach(() => {
    stubBrowserText();
    stubScreen(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('pose un texte libre au milieu de la façade, au-dessus des autres, et le sélectionne', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 201,
          body: withElement(freeText('Nouveau texte')),
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await elementsColumn();

    // Agir
    await user.click(screen.getByRole('button', { name: '+ Texte' }));
    await user.click(screen.getByRole('button', { name: 'Texte libre' }));

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'If-Match': '"1"' }) as unknown,
        body: JSON.stringify({
          surface: 'jcard_front',
          posXMm: 20.75,
          posYMm: 27.5,
          widthMm: 60,
          heightMm: 10,
          rotationDegrees: 0,
          type: 'text',
          content: 'Nouveau texte',
        }),
      }),
    );
    const panel = await within(column).findByRole('region', {
      name: 'Élément sélectionné · Texte · Nouveau texte',
    });
    expect(within(panel).getByLabelText('Texte')).toHaveValue('Nouveau texte');
  });

  it('pose un nouvel élément sous les volets intérieurs, au centième près', async () => {
    // Préparer : en 4 volets, la façade commence sous un volet intérieur de 63,4125 mm
    const fetchMock = apiReplies(
      [
        {
          status: 200,
          body: { ...NUIT_BLANCHE, panelCount: 4 },
          version: '"1"',
        },
      ],
      [{ status: 201, body: NUIT_BLANCHE, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    await elementsColumn();

    // Agir
    await user.click(screen.getByRole('button', { name: '+ Texte' }));
    await user.click(screen.getByRole('button', { name: 'Texte libre' }));

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements',
      expect.objectContaining({
        body: expect.stringContaining('"posYMm":90.91,') as unknown,
      }),
    );
  });

  it('pose un bloc lié dont la donnée est déjà affichée', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 201, body: NUIT_BLANCHE, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    await elementsColumn();

    // Agir
    await user.click(screen.getByRole('button', { name: '+ Texte' }));
    await user.click(screen.getByRole('button', { name: 'Titre' }));

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements',
      expect.objectContaining({
        body: expect.stringContaining(
          '"type":"linked_block","displayedData":"title"',
        ) as unknown,
      }),
    );
  });

  it('change le contenu d’un texte quand on quitte son champ', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [
        {
          status: 200,
          body: withElement(freeText('Nouveau texte')),
          version: '"1"',
        },
      ],
      [
        {
          status: 200,
          body: withElement(freeText('Pour Théo')),
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await elementsColumn();
    await user.click(
      within(column).getByRole('button', {
        name: 'Texte · Nouveau texte · Façade',
      }),
    );

    // Agir
    await user.clear(within(column).getByLabelText('Texte'));
    await user.type(within(column).getByLabelText('Texte'), 'Pour Théo');
    await user.tab();

    // Vérifier
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767/elements/7',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ content: 'Pour Théo' }),
        }),
      ),
    );
  });

  it('refuse un texte vidé, sans l’envoyer', async () => {
    // Préparer
    const fetchMock = apiReplies([
      {
        status: 200,
        body: withElement(freeText('Nouveau texte')),
        version: '"1"',
      },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await elementsColumn();
    await user.click(
      within(column).getByRole('button', {
        name: 'Texte · Nouveau texte · Façade',
      }),
    );
    const field = within(column).getByLabelText('Texte');

    // Agir
    await user.clear(field);
    await user.tab();

    // Vérifier
    expect(field).toHaveAccessibleDescription('Le texte est obligatoire');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('montre le verso : ses éléments, et les ajouts s’y posent', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 201, body: NUIT_BLANCHE, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await elementsColumn();

    // Agir
    await user.click(screen.getByRole('radio', { name: 'Verso' }));

    // Vérifier
    expect(
      screen.getByRole('img', { name: 'Verso de la J-card' }),
    ).toBeInTheDocument();
    expect(
      within(column)
        .getAllByRole('button', { pressed: false })
        .map((button) => button.textContent),
    ).toEqual(['Liste des titres · Face B · Façade']);
    await user.click(screen.getByRole('button', { name: '+ Texte' }));
    await user.click(screen.getByRole('button', { name: 'Texte libre' }));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements',
      expect.objectContaining({
        body: expect.stringContaining('"surface":"jcard_back"') as unknown,
      }),
    );
  });

  it('ne garde pas sélectionné au verso un élément du recto', async () => {
    // Préparer : le titre de la façade est sélectionné
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await elementsColumn();
    await user.click(
      within(column).getByRole('button', {
        name: 'Titre · Nuit blanche · Façade',
      }),
    );

    // Agir
    await user.click(screen.getByRole('radio', { name: 'Verso' }));

    // Vérifier
    expect(
      within(column).queryByRole('region', { name: /^Élément sélectionné/ }),
    ).not.toBeInTheDocument();
  });

  it('n’imprime rien d’une face sans titre, mais nomme sa liste par sa face', async () => {
    // Préparer : tous les titres sont sur la face A
    const project = {
      ...NUIT_BLANCHE,
      tracks: NUIT_BLANCHE.tracks.filter(
        (track) => track.listeningSide === 'A',
      ),
    };
    apiReplies([{ status: 200, body: project, version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await elementsColumn();

    // Agir
    await user.click(screen.getByRole('radio', { name: 'Verso' }));

    // Vérifier
    const verso = screen.getByRole('img', { name: 'Verso de la J-card' });
    expect(within(verso).queryByText('FACE B')).not.toBeInTheDocument();
    expect(
      within(column)
        .getAllByRole('button', { pressed: false })
        .map((button) => button.textContent),
    ).toEqual(['Liste des titres · Face B · Façade']);
  });

  it('signale en mots un élément à cheval sur un pli, dans la liste et dans son panneau', async () => {
    // Préparer : l'API dit que le titre de la façade franchit un pli
    apiReplies([
      {
        status: 200,
        body: withFrontTitle({
          posYMm: 60,
          crossesFold: true,
          leavesSafeArea: true,
        }),
        version: '"1"',
      },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await elementsColumn();

    // Agir
    await user.click(
      within(column).getByRole('button', {
        name: 'Titre · Nuit blanche · Façade · à cheval sur un pli',
      }),
    );

    // Vérifier
    expect(
      within(column).getByText(
        'Cet élément est à cheval sur un pli : une partie s’imprimera sur l’autre volet.',
      ),
    ).toBeInTheDocument();
  });

  it('signale un texte qui s’imprimerait en moins de 5 pt', async () => {
    // Préparer : le titre de la façade, dans un cadre de 1,5 mm de haut
    apiReplies([
      {
        status: 200,
        body: withFrontTitle({ heightMm: 1.5 }),
        version: '"1"',
      },
    ]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    const column = await elementsColumn();
    expect(
      within(column).getByRole('button', {
        name: 'Titre · Nuit blanche · Façade · texte trop petit',
      }),
    ).toBeInTheDocument();
  });

  // La durée de la face A, dans un cadre de 2,85 mm : une ligne de 2,85 / 1,7 = 1,68 mm (4,8 pt)
  // avec l'interligne de Sombre, de 2,85 / 1,5 = 1,9 mm (5,4 pt) avec celui de Vermillon.
  it.each([
    ['dark', 'Durée · 5 titres · 20:44 · Façade · texte trop petit'],
    ['vermilion', 'Durée · 5 titres · 20:44 · Façade'],
  ] as const)(
    'mesure un texte dans le jeu typographique du projet (%s)',
    async (typeSet, name) => {
      // Préparer
      const project = {
        ...NUIT_BLANCHE,
        typeSet,
        elements: NUIT_BLANCHE.elements.map((element) =>
          element.number === 2 ? { ...element, heightMm: 2.85 } : element,
        ),
      };
      apiReplies([{ status: 200, body: project, version: '"1"' }]);

      // Agir
      renderWithProviders(<Jcard />);

      // Vérifier
      const column = await elementsColumn();
      expect(within(column).getByRole('button', { name })).toBeInTheDocument();
    },
  );
});
