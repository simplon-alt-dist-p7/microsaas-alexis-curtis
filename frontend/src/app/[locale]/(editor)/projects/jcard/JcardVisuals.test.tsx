import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { stubBrowserText } from '@/test/stubBrowserText';
import { stubScreen } from '@/test/stubScreen';
import {
  apiReplies,
  NUIT_BLANCHE,
  uploadedImage,
  visualOf,
} from '../../fixtures';
import Jcard from './Jcard';

// Les visuels vivent dans l'étape : ils se testent dans l'écran entier.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// 300 × 150 px : 25,4 × 12,7 mm à 300 dpi
const COVER = visualOf(1, 300, 150);

function pngFile(bytes = 10): File {
  return new File([new Uint8Array(bytes)], 'couverture.png', {
    type: 'image/png',
  });
}

// « Mes visuels », ouvert par « + Image ».
async function openMyVisuals(
  user: ReturnType<typeof userEvent.setup>,
): Promise<HTMLElement> {
  await user.click(await screen.findByRole('button', { name: '+ Image' }));
  return screen.findByRole('region', { name: 'Mes visuels' });
}

describe('Les visuels déposés', () => {
  beforeEach(() => {
    stubBrowserText();
    stubScreen(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('dépose un visuel, puis le pose au milieu de la façade à sa taille à 300 dpi', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        { status: 201, body: COVER },
        {
          status: 201,
          body: {
            ...NUIT_BLANCHE,
            elements: [...NUIT_BLANCHE.elements, uploadedImage(9, COVER)],
          },
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const myVisuals = await openMyVisuals(user);

    // Agir
    await user.upload(
      within(myVisuals).getByLabelText('Déposer un visuel'),
      pngFile(),
    );

    // Vérifier : le fichier part dans un formulaire, puis l'image se pose
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767/elements',
        expect.objectContaining({
          body: JSON.stringify({
            surface: 'jcard_front',
            posXMm: 38.05,
            posYMm: 26.15,
            widthMm: 25.4,
            heightMm: 12.7,
            rotationDegrees: 0,
            type: 'image',
            visualFile: COVER.visualFile,
          }),
        }),
      );
    });
    const [, deposit] = fetchMock.mock.calls.find(
      ([url, init]) => url === '/api/visuals' && init?.method === 'POST',
    ) ?? [undefined, undefined];
    expect(deposit?.body).toBeInstanceOf(FormData);
    expect((deposit?.body as FormData).get('file')).toBeInstanceOf(File);
    expect(
      await screen.findByRole('heading', {
        name: 'Élément sélectionné · Image · Visuel déposé',
      }),
    ).toBeInTheDocument();
  });

  it('refuse sans l’envoyer un fichier qui n’est ni JPG ni PNG, ou de plus de 5 Mo', async () => {
    // Préparer : le sélecteur de fichiers laisse choisir tous les fichiers
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);
    const user = userEvent.setup({ applyAccept: false });
    renderWithProviders(<Jcard />);
    const myVisuals = await openMyVisuals(user);
    const input = within(myVisuals).getByLabelText('Déposer un visuel');

    // Agir et vérifier
    await user.upload(
      input,
      new File(['GIF89a'], 'anime.gif', { type: 'image/gif' }),
    );
    expect(
      within(myVisuals).getByText('Seuls les JPG et les PNG sont acceptés.'),
    ).toBeInTheDocument();
    await user.upload(input, pngFile(5 * 1024 * 1024 + 1));
    expect(
      within(myVisuals).getByText(
        'Ce fichier dépasse 5 Mo : choisis-en un plus léger.',
      ),
    ).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(([, init]) => init?.method === 'POST'),
    ).toBe(false);
  });

  it('dit le refus de l’API, sans rien poser', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 415 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const myVisuals = await openMyVisuals(user);

    // Agir
    await user.upload(
      within(myVisuals).getByLabelText('Déposer un visuel'),
      pngFile(),
    );

    // Vérifier
    expect(
      await within(myVisuals).findByText(
        'Seuls les JPG et les PNG sont acceptés.',
      ),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      '/api/projects/767/elements',
      expect.anything(),
    );
  });

  it('reprend un visuel déjà déposé, d’un projet à l’autre', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 201, body: NUIT_BLANCHE, version: '"2"' }],
      [COVER],
    );
    const user = userEvent.setup();
    renderWithProviders(<Jcard />);
    const myVisuals = await openMyVisuals(user);

    // Agir
    await user.click(
      await within(myVisuals).findByRole('button', { name: 'Visuel 1' }),
    );

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/elements',
      expect.objectContaining({
        body: expect.stringContaining(
          `"visualFile":"${COVER.visualFile}"`,
        ) as unknown,
      }),
    );
  });

  it('dessine un visuel déposé par son lien, et signale une définition trop faible', async () => {
    // Préparer
    apiReplies(
      [
        {
          status: 200,
          body: {
            ...NUIT_BLANCHE,
            elements: [...NUIT_BLANCHE.elements, uploadedImage(9, COVER, true)],
          },
          version: '"1"',
        },
      ],
      [],
      [COVER],
    );

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    const recto = await screen.findByRole('img', {
      name: 'Recto de la J-card',
    });
    await waitFor(() => {
      expect(recto.querySelector('image')).toHaveAttribute('href', COVER.url);
    });
    const column = screen.getByRole('region', { name: 'Éléments' });
    expect(
      within(column).getByRole('button', {
        name: 'Image · Visuel déposé · Façade · définition trop faible',
      }),
    ).toBeInTheDocument();
  });
});
