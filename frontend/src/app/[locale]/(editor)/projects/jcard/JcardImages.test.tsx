import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { stubBrowserText } from '@/test/stubBrowserText';
import { stubScreen } from '@/test/stubScreen';
import {
  apiReplies,
  libraryImage,
  LIBRARY,
  NUIT_BLANCHE,
} from '../../fixtures';
import type { Project } from '../../project';
import Jcard from './Jcard';

// Les images vivent dans l'étape : elles se testent dans l'écran entier.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// Le projet avec une étoile de la bibliothèque, l'élément 7, sur la façade.
function withStar(darkened = false): Project {
  return {
    ...NUIT_BLANCHE,
    elements: [...NUIT_BLANCHE.elements, libraryImage(7, 'star', darkened)],
  };
}

function recto(): HTMLElement {
  return screen.getByRole('img', { name: 'Recto de la J-card' });
}

// La bibliothèque commune, ouverte par « + Image ».
async function openLibrary(
  user: ReturnType<typeof userEvent.setup>,
): Promise<HTMLElement> {
  await user.click(await screen.findByRole('button', { name: '+ Image' }));
  return screen.findByRole('region', { name: 'Bibliothèque commune' });
}

describe('Les images de la J-card', () => {
  beforeEach(() => {
    stubBrowserText();
    stubScreen(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('ouvre la bibliothèque commune par « + Image », ses dessins rangés par nature', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);

    // Agir
    const library = await openLibrary(user);

    // Vérifier
    expect(within(library).getByText('Formes')).toBeInTheDocument();
    expect(within(library).getByText('Motifs')).toBeInTheDocument();
    expect(
      within(library)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Barre', 'Étoile', 'Grain']);
  });

  it('pose une étoile au milieu de la façade, à sa taille, et la sélectionne', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 201, body: withStar(), version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const library = await openLibrary(user);

    // Agir
    await user.click(within(library).getByRole('button', { name: 'Étoile' }));

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          surface: 'jcard_front',
          posXMm: 40.75,
          posYMm: 22.99,
          widthMm: 20,
          heightMm: 19.02,
          rotationDegrees: 0,
          type: 'image',
          visualFile: 'library/star',
        }),
      }),
    );
    expect(
      await screen.findByRole('heading', {
        name: 'Élément sélectionné · Image · Étoile',
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Bibliothèque commune' }),
    ).not.toBeInTheDocument();
  });

  it('réduit un motif pour qu’il tienne dans la façade, à 3 mm de ses bords', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 201, body: NUIT_BLANCHE, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const library = await openLibrary(user);

    // Agir
    await user.click(within(library).getByRole('button', { name: 'Grain' }));

    // Vérifier : 101,5 × 65 mm réduits à 59 mm de haut, la façade moins 2 × 3 mm
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements',
      expect.objectContaining({
        body: expect.stringContaining(
          '"posXMm":4.69,"posYMm":3,"widthMm":92.13,"heightMm":59',
        ) as unknown,
      }),
    );
  });

  it('dessine un dessin de la bibliothèque dans la couleur de la palette, à la taille de son cadre', async () => {
    // Préparer
    apiReplies([{ status: 200, body: withStar(), version: '"1"' }]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    await waitFor(() => {
      expect(recto().querySelector('svg path')).not.toBeNull();
    });
    const drawing = recto().querySelector('svg svg');
    expect(drawing).toHaveAttribute('width', '20');
    expect(drawing).toHaveAttribute('viewBox', '0 0 20 19.02');
    expect(drawing?.querySelector('path')).toHaveAttribute('fill', '#FFED00');
    expect(drawing?.querySelector('path')).toHaveAttribute(
      'd',
      LIBRARY[1].path,
    );
  });

  it('assombrit une image : la case suit le choix, puis l’aperçu l’assombrit', async () => {
    // Préparer : la réponse attend le signal du test
    let answerWrite = (): void => undefined;
    const writeAnswered = new Promise<void>((resolve) => {
      answerWrite = resolve;
    });
    const fetchMock = apiReplies(
      [{ status: 200, body: withStar(), version: '"1"' }],
      [
        {
          status: 200,
          body: withStar(true),
          version: '"2"',
          until: writeAnswered,
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await screen.findByRole('region', { name: 'Éléments' });
    await user.click(
      within(column).getByRole('button', { name: 'Image · Étoile · Façade' }),
    );
    const darken = screen.getByRole('checkbox', {
      name: 'Assombrir pour garder le titre lisible',
    });
    expect(darken).not.toBeChecked();

    // Agir
    await user.click(darken);

    // Vérifier : la réponse n'est pas encore là
    expect(darken).toBeChecked();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements/7',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ darkened: true }),
      }),
    );
    answerWrite();
    await waitFor(() => {
      expect(recto().querySelector('g[filter]')).not.toBeNull();
    });
  });

  it('ne propose d’assombrir qu’une image', async () => {
    // Préparer
    apiReplies([{ status: 200, body: withStar(), version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const column = await screen.findByRole('region', { name: 'Éléments' });

    // Agir
    await user.click(
      within(column).getByRole('button', {
        name: 'Durée · 5 titres · 20:44 · Façade',
      }),
    );

    // Vérifier
    expect(
      screen.queryByRole('checkbox', {
        name: 'Assombrir pour garder le titre lisible',
      }),
    ).not.toBeInTheDocument();
  });
});
