import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { stubBrowserText } from '@/test/stubBrowserText';
import { stubScreen } from '@/test/stubScreen';
import { apiReplies, NUIT_BLANCHE_WITH_STICKERS } from '../../fixtures';
import type { Project, ProjectSticker } from '../../project';
import Sticker from './Sticker';

// L'adresse de la page, lue par useSearchParams.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// Un changement envoyé à l'étiquette de la face A, avec la version lue.
function stickerPatchOf(body: object): unknown {
  return expect.objectContaining({
    method: 'PATCH',
    headers: expect.objectContaining({ 'If-Match': '"1"' }) as unknown,
    body: JSON.stringify(body),
  });
}

// Le projet dont l'étiquette A a ces réglages.
function withStickerA(changes: Partial<ProjectSticker>): Project {
  return {
    ...NUIT_BLANCHE_WITH_STICKERS,
    stickers: NUIT_BLANCHE_WITH_STICKERS.stickers.map((sticker) =>
      sticker.side === 'A' ? { ...sticker, ...changes } : sticker,
    ),
  };
}

// La colonne « Configuration », une fois le projet lu.
function settingsColumn(name = 'Configuration'): Promise<HTMLElement> {
  return screen.findByRole('region', { name });
}

function stickerA(): HTMLElement {
  return screen.getByRole('img', { name: 'Étiquette de la face A' });
}

// Le fond de l'étiquette : le rectangle que la fenêtre perce.
function stickerBackground(): Element | null {
  return stickerA().querySelector('rect[mask]');
}

describe('Les réglages de l’étiquette', () => {
  beforeEach(() => {
    stubBrowserText();
    stubScreen(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('montrent la fenêtre et la couleur de fond de l’étiquette, puis les options des listes', async () => {
    // Préparer
    apiReplies([
      { status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' },
    ]);

    // Agir
    renderWithProviders(<Sticker side="A" />);

    // Vérifier
    const settings = await settingsColumn();
    expect(
      within(settings).getByRole('radio', {
        name: 'Arrondie 88,9 × 40,92 mm',
      }),
    ).toBeChecked();
    expect(
      within(settings).getByRole('radio', {
        name: 'Rectangulaire 88,56 × 40,25 mm',
      }),
    ).not.toBeChecked();
    expect(within(settings).getByRole('radio', { name: 'Noir' })).toBeChecked();
    expect(
      within(settings).getByRole('button', {
        name: 'Même couleur que la J-card',
      }),
    ).toBeInTheDocument();
    expect(
      within(settings).getByRole('checkbox', { name: 'Numéroter les titres' }),
    ).toBeChecked();
  });

  it('passe à la fenêtre rectangulaire : le choix se montre pendant l’enregistrement, puis l’étiquette à ses cotes', async () => {
    // Préparer : la réponse attend le signal du test
    let answerWrite = (): void => undefined;
    const writeAnswered = new Promise<void>((resolve) => {
      answerWrite = resolve;
    });
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' }],
      [
        {
          status: 200,
          body: withStickerA({ windowShape: 'square' }),
          version: '"2"',
          until: writeAnswered,
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Sticker side="A" />);
    const settings = await settingsColumn();

    // Agir
    await user.click(
      within(settings).getByRole('radio', {
        name: 'Rectangulaire 88,56 × 40,25 mm',
      }),
    );

    // Vérifier : la réponse n'est pas encore là
    expect(
      within(settings).getByRole('radio', {
        name: 'Rectangulaire 88,56 × 40,25 mm',
      }),
    ).toBeChecked();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/stickers/A',
      stickerPatchOf({ windowShape: 'square' }),
    );
    answerWrite();
    expect(
      await screen.findByText(
        'Étiquette · fenêtre rectangulaire · 88,56 × 40,25 mm',
      ),
    ).toBeInTheDocument();
  });

  it('prend le fond jaune, et le texte qui s’y lit : le titre s’écrit en noir', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' }],
      [
        {
          status: 200,
          body: withStickerA({ backgroundColor: '#FFED00' }),
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Sticker side="A" />);
    const settings = await settingsColumn();

    // Agir
    await user.click(within(settings).getByRole('radio', { name: 'Jaune' }));

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/stickers/A',
      stickerPatchOf({ backgroundColor: '#FFED00' }),
    );
    await waitFor(() => {
      expect(stickerBackground()).toHaveAttribute('fill', '#FFED00');
    });
    expect(
      within(stickerA()).getByText('NUIT BLANCHE').closest('g'),
    ).toHaveAttribute('fill', '#1A1C1B');
  });

  it('reprend la couleur de fond de la J-card, d’un clic', async () => {
    // Préparer : l'étiquette est jaune, la J-card noire
    const fetchMock = apiReplies(
      [
        {
          status: 200,
          body: withStickerA({ backgroundColor: '#FFED00' }),
          version: '"1"',
        },
      ],
      [{ status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Sticker side="A" />);
    const settings = await settingsColumn();

    // Agir
    await user.click(
      within(settings).getByRole('button', {
        name: 'Même couleur que la J-card',
      }),
    );

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/stickers/A',
      stickerPatchOf({ backgroundColor: '#1A1C1B' }),
    );
    await waitFor(() => {
      expect(stickerBackground()).toHaveAttribute('fill', '#1A1C1B');
    });
  });

  it('dit qu’un réglage n’a pas pu être enregistré, et garde celui que l’API garde', async () => {
    // Préparer
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' }],
      [{ status: 500 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Sticker side="A" />);
    const settings = await settingsColumn();

    // Agir
    await user.click(
      within(settings).getByRole('radio', {
        name: 'Rectangulaire 88,56 × 40,25 mm',
      }),
    );

    // Vérifier
    expect(
      await within(settings).findByText(
        'La modification n’a pas pu être enregistrée. Réessaie dans un instant.',
      ),
    ).toBeInTheDocument();
    expect(
      within(settings).getByRole('radio', {
        name: 'Arrondie 88,9 × 40,92 mm',
      }),
    ).toBeChecked();
  });

  it('existe en anglais', async () => {
    // Préparer
    apiReplies([
      { status: 200, body: NUIT_BLANCHE_WITH_STICKERS, version: '"1"' },
    ]);

    // Agir
    renderWithProviders(<Sticker side="A" />, 'en');

    // Vérifier
    const settings = await settingsColumn('Settings');
    expect(
      within(settings).getByRole('radio', { name: 'Round 88.9 × 40.92 mm' }),
    ).toBeChecked();
    expect(
      within(settings).getByRole('button', {
        name: 'Same color as the J-card',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Side A label' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Label · round window · 88.9 × 40.92 mm'),
    ).toBeInTheDocument();
  });
});
