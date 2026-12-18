import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { stubBrowserText } from '@/test/stubBrowserText';
import { stubScreen } from '@/test/stubScreen';
import { apiReplies, NUIT_BLANCHE_WITH_STICKERS } from '../../fixtures';
import type { Project, ProjectElement } from '../../project';
import Sticker from './Sticker';

// L'adresse de la page, lue par useSearchParams.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// Le projet où l'élément de ce numéro est modifié ainsi.
function withElement(
  elementNumber: number,
  changes: Partial<ProjectElement>,
): Project {
  return {
    ...NUIT_BLANCHE_WITH_STICKERS,
    elements: NUIT_BLANCHE_WITH_STICKERS.elements.map((element) =>
      element.number === elementNumber
        ? ({ ...element, ...changes } as ProjectElement)
        : element,
    ),
  };
}

function elementsColumn(): Promise<HTMLElement> {
  return screen.findByRole('region', { name: 'Éléments' });
}

// Note : Testing Library ramène les espaces doublés à un seul dans le texte qu'il lit.
describe('Les étapes « Face A » et « Face B »', () => {
  beforeEach(() => {
    stubBrowserText();
    stubScreen(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('ouvre l’étiquette de la face A, à l’étape 3, avec sa fenêtre et ses cotes', async () => {
    // Préparer
    apiReplies([
      { status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' },
    ]);

    // Agir
    renderWithProviders(<Sticker side="A" />);

    // Vérifier
    expect(
      await screen.findByRole('img', { name: 'Étiquette de la face A' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Face A' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Étape 3 / 5')).toBeInTheDocument();
    expect(
      screen.getByText('Étiquette · fenêtre arrondie · 88,9 × 40,92 mm'),
    ).toBeInTheDocument();
  });

  it('dessine les éléments de l’étiquette, et eux seuls : le titre et la durée de la face', async () => {
    // Préparer
    apiReplies([
      { status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' },
    ]);

    // Agir
    renderWithProviders(<Sticker side="A" />);

    // Vérifier
    const sticker = await screen.findByRole('img', {
      name: 'Étiquette de la face A',
    });
    expect(within(sticker).getByText('NUIT BLANCHE')).toBeInTheDocument();
    expect(within(sticker).getByText('5 TITRES · 20:44')).toBeInTheDocument();
    // la liste de la face A est sur la J-card, pas sur l'étiquette
    expect(within(sticker).queryByText('01 CEREMONY')).not.toBeInTheDocument();
  });

  it('liste les éléments de l’étiquette, du dessus vers le fond, sans volet', async () => {
    // Préparer
    apiReplies([
      { status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' },
    ]);

    // Agir
    renderWithProviders(<Sticker side="A" />);

    // Vérifier
    const column = await elementsColumn();
    const names = within(column)
      .getAllByRole('button', { pressed: false })
      .map((button) => button.textContent);
    expect(names).toEqual([
      'Durée · 5 titres · 20:44',
      'Mentions',
      'Titre · Nuit blanche',
      'Image · Face A',
    ]);
  });

  it('ouvre l’étiquette de la face B, à l’étape 4', async () => {
    // Préparer
    apiReplies([
      { status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' },
    ]);

    // Agir
    renderWithProviders(<Sticker side="B" />);

    // Vérifier
    const sticker = await screen.findByRole('img', {
      name: 'Étiquette de la face B',
    });
    expect(within(sticker).getByText('1 TITRE · 7:29')).toBeInTheDocument();
    expect(screen.getByText('Étape 4 / 5')).toBeInTheDocument();
  });

  it('mène de la face B à la face A par « Retour », à l’export par « Suivant »', async () => {
    // Préparer
    apiReplies([
      { status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' },
    ]);

    // Agir
    renderWithProviders(<Sticker side="B" />);

    // Vérifier
    await screen.findByRole('img', { name: 'Étiquette de la face B' });
    expect(screen.getByRole('link', { name: 'Retour' })).toHaveAttribute(
      'href',
      '/fr/projects/side-a?id=767',
    );
    // la barre du haut et celle du bas ont chacune leur « Suivant »
    for (const next of screen.getAllByRole('link', { name: 'Suivant' })) {
      expect(next).toHaveAttribute('href', '/fr/projects/export?id=767');
    }
  });

  it('dessine l’étiquette à fenêtre rectangulaire à ses cotes', async () => {
    // Préparer
    apiReplies([
      {
        status: 200,
        body: {
          ...NUIT_BLANCHE_WITH_STICKERS,
          stickers: [
            { side: 'A', backgroundColor: '#1A1C1B', windowShape: 'square' },
            { side: 'B', backgroundColor: '#1A1C1B', windowShape: 'round' },
          ],
        },
        version: '"1"',
      },
    ]);

    // Agir
    renderWithProviders(<Sticker side="A" />);

    // Vérifier
    expect(
      await screen.findByText(
        'Étiquette · fenêtre rectangulaire · 88,56 × 40,25 mm',
      ),
    ).toBeInTheDocument();
  });

  it('pose un texte libre sur l’étiquette, au-dessus de la fenêtre', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' }],
      [{ status: 201, body: NUIT_BLANCHE_WITH_STICKERS, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Sticker side="A" />);
    await elementsColumn();

    // Agir
    await user.click(screen.getByRole('button', { name: '+ Texte' }));
    await user.click(screen.getByRole('button', { name: 'Texte libre' }));

    // Vérifier : 60 × 6 mm au milieu de la bande de 15,3 mm au-dessus de la fenêtre
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          surface: 'label_a',
          posXMm: 14.45,
          posYMm: 4.65,
          widthMm: 60,
          heightMm: 6,
          rotationDegrees: 0,
          type: 'text',
          content: 'Nouveau texte',
        }),
      }),
    );
  });

  it('signale en mots un élément posé sur la fenêtre, dans la liste et dans son panneau', async () => {
    // Préparer : l'API dit que le titre de l'étiquette (élément 8) passe sur la fenêtre
    apiReplies([
      {
        status: 200,
        body: withElement(8, {
          posYMm: 12,
          crossesWindow: true,
          leavesSafeArea: true,
        }),
        version: '"1"',
      },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Sticker side="A" />);
    const column = await elementsColumn();

    // Agir
    const title = within(column).getByRole('button', { name: /^Titre/ });
    await user.click(title);

    // Vérifier : seule l'alerte la plus précise se dit
    expect(title).toHaveTextContent('sur la fenêtre');
    expect(title).not.toHaveTextContent('trop près d’un bord');
    expect(
      within(column).getByText(
        'Cet élément passe sur la fenêtre : ce qui est posé dessus sera découpé avec elle.',
      ),
    ).toBeInTheDocument();
  });

  it('dit qu’un élément trop près d’un bord de l’étiquette risque d’être coupé, sans parler de pli', async () => {
    // Préparer
    apiReplies([
      {
        status: 200,
        body: withElement(9, { posYMm: 37, leavesSafeArea: true }),
        version: '"1"',
      },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Sticker side="A" />);
    const column = await elementsColumn();

    // Agir
    await user.click(within(column).getByRole('button', { name: /^Mentions/ }));

    // Vérifier
    expect(
      within(column).getByText(
        'Cet élément est à moins de 3 mm d’un bord ou de la fenêtre : il risque d’être coupé.',
      ),
    ).toBeInTheDocument();
  });
});
