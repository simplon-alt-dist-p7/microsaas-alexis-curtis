import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import type { Project } from '../../project';
import { apiReplies, NUIT_BLANCHE } from '../../fixtures';
import Tracklist from './Tracklist';

// Le déplacement se fait dans la liste de l'étape : il se teste dans l'écran entier.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// Le projet après le déplacement de Ceremony (position 1) en position 2.
const [CEREMONY, A_FOREST, ...OTHERS] = NUIT_BLANCHE.tracks;
const AFTER_MOVE: Project = {
  ...NUIT_BLANCHE,
  tracks: [
    { ...A_FOREST, position: 1 },
    { ...CEREMONY, position: 2 },
    ...OTHERS,
  ],
};

// Le texte des lignes de la face, dans l'ordre affiché : chacune commence par son numéro et
// son titre (« 01 Ceremony Joy Division 4:23 »).
function displayedRows(): string[] {
  return screen
    .getAllByRole('button', { expanded: false })
    .map((button) => button.textContent ?? '');
}

// Au clavier : Espace prend le titre, la flèche le descend d'une place, Espace le pose.
async function moveDownWithKeyboard(
  user: UserEvent,
  title: string,
): Promise<void> {
  const handle = await screen.findByRole('button', {
    name: new RegExp(`Déplacer.*${title}`),
  });
  handle.focus();
  await user.keyboard(' ');
  await user.keyboard('{ArrowDown}');
  await user.keyboard(' ');
}

describe('Le déplacement d’un titre', () => {
  beforeEach(() => {
    // jsdom ne place rien : chaque ligne reçoit une boîte de 56 px, l'une sous l'autre,
    // pour que dnd-kit trouve la place où poser un titre déplacé au clavier.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        const item = this.closest('li');
        const index =
          item?.parentElement === null || item === null
            ? 0
            : Array.from(item.parentElement.children).indexOf(item);
        const top = index * 56;
        return {
          x: 0,
          y: top,
          top,
          left: 0,
          width: 300,
          height: 56,
          right: 300,
          bottom: top + 56,
          toJSON: () => ({}),
        };
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('donne à chaque titre une poignée nommée par son titre', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(
      await screen.findByRole('button', { name: /Déplacer.*Ceremony/ }),
    ).toHaveAttribute('aria-roledescription', 'poignée');
    expect(screen.getAllByRole('button', { name: /^Déplacer/ })).toHaveLength(
      5,
    );
  });

  it('déplace un titre au clavier, avec la version lue', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 200, body: AFTER_MOVE, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);

    // Agir
    await moveDownWithKeyboard(user, 'Ceremony');

    // Vérifier
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/projects/767/tracks/1',
        expect.objectContaining({
          method: 'PATCH',
          headers: expect.objectContaining({ 'If-Match': '"1"' }) as unknown,
          body: JSON.stringify({ position: 2 }),
        }),
      ),
    );
    await waitFor(() => expect(displayedRows()[0]).toMatch(/^01 A Forest/));
    expect(displayedRows()[1]).toMatch(/^02 Ceremony/);
  });

  it('montre le titre à sa nouvelle place avant la réponse de l’API', async () => {
    // Préparer : la réponse attend le signal du test
    let answerMove = (): void => undefined;
    const moveAnswered = new Promise<void>((resolve) => {
      answerMove = resolve;
    });
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 200, body: AFTER_MOVE, version: '"2"', until: moveAnswered }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);

    // Agir
    await moveDownWithKeyboard(user, 'Ceremony');

    // Vérifier : la réponse n'est pas encore là
    await waitFor(() => expect(displayedRows()[0]).toMatch(/^01 A Forest/));
    answerMove();
    await waitFor(() => expect(displayedRows()[1]).toMatch(/^02 Ceremony/));
  });

  it('remet le titre à sa place quand l’API refuse, et le dit', async () => {
    // Préparer
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 500 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);

    // Agir
    await moveDownWithKeyboard(user, 'Ceremony');

    // Vérifier
    expect(
      await screen.findByText(
        'Le titre n’a pas pu être déplacé. Réessaie dans un instant.',
      ),
    ).toBeInTheDocument();
    expect(displayedRows()[0]).toMatch(/^01 Ceremony/);
  });

  it('n’envoie rien quand le titre est reposé à sa place', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const handle = await screen.findByRole('button', {
      name: /Déplacer.*Ceremony/,
    });
    handle.focus();

    // Agir
    await user.keyboard(' ');
    await user.keyboard(' ');

    // Vérifier
    expect(
      await screen.findByText('« Ceremony » posé à la place 1 sur 5.'),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('annule au clavier avec Échap, sans rien envoyer', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const handle = await screen.findByRole('button', {
      name: /Déplacer.*Ceremony/,
    });
    handle.focus();

    // Agir
    await user.keyboard(' ');
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{Escape}');

    // Vérifier
    expect(
      await screen.findByText(
        'Déplacement annulé : « Ceremony » reste à sa place.',
      ),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(displayedRows()[0]).toMatch(/^01 Ceremony/);
  });
});
