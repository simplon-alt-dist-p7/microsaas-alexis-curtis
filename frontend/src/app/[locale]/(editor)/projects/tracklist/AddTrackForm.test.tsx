import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import type { Project } from '../../project';
import { apiReplies, NUIT_BLANCHE, trackOf } from '../../fixtures';
import Tracklist from './Tracklist';

// Le formulaire vit dans l'étape : il se teste dans l'écran entier, qui change de face
// après un ajout.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

const EMPTY: Project = { ...NUIT_BLANCHE, tracks: [] };
const CEREMONY = trackOf(1, 'Ceremony', 'Joy Division', 263, 'A');

// Remplit le formulaire et l'envoie. user.clear d'abord : user-event garde sa propre copie
// de la saisie, que le form.reset() de jsdom ne vide pas (un vrai navigateur, si).
async function fillTrack(
  user: UserEvent,
  title: string,
  artist: string,
  duration: string,
): Promise<void> {
  const fields: [string, string][] = [
    ['Titre', title],
    ['Artiste', artist],
    ['Durée', duration],
  ];
  for (const [label, value] of fields) {
    const field = await screen.findByLabelText(label);
    await user.clear(field);
    await user.type(field, value);
  }
  await user.click(screen.getByRole('button', { name: 'Ajouter le titre' }));
}

describe('L’ajout d’un titre', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('envoie le titre avec la version lue, puis le montre dans la liste', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: EMPTY, version: '"1"' }],
      [{ status: 201, body: { ...EMPTY, tracks: [CEREMONY] }, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);

    // Agir
    await fillTrack(user, 'Ceremony', 'Joy Division', '4:23');

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/tracks',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'If-Match': '"1"' }) as unknown,
        body: JSON.stringify({
          title: 'Ceremony',
          artist: 'Joy Division',
          durationSeconds: 263,
        }),
      }),
    );
    expect(await screen.findByText('4:23')).toBeInTheDocument();
    // dnd-kit a sa propre zone d'annonces : le message se cherche par son texte
    expect(screen.getByText('Ajouté à la face A.')).toHaveAttribute(
      'role',
      'status',
    );
    // le formulaire se vide et rend le focus au titre, pour enchaîner
    expect(screen.getByLabelText('Titre')).toHaveValue('');
    expect(screen.getByLabelText('Titre')).toHaveFocus();
  });

  it('enchaîne deux ajouts, chacun avec la dernière version', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: EMPTY, version: '"1"' }],
      [
        { status: 201, body: { ...EMPTY, tracks: [CEREMONY] }, version: '"2"' },
        {
          status: 201,
          body: {
            ...EMPTY,
            tracks: [CEREMONY, trackOf(2, 'A Forest', 'The Cure', 355, 'A')],
          },
          version: '"3"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    await fillTrack(user, 'Ceremony', 'Joy Division', '4:23');
    await screen.findByText('4:23');

    // Agir
    await fillTrack(user, 'A Forest', 'The Cure', '5:55');

    // Vérifier
    expect(await screen.findByText('5:55')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/projects/767/tracks',
      expect.objectContaining({
        headers: expect.objectContaining({ 'If-Match': '"2"' }) as unknown,
      }),
    );
  });

  it('montre la face où la règle de répartition a mis le titre, et la nomme', async () => {
    // Préparer : 28:20 sur la face A ; le nouveau titre n'y tient plus
    const almostFull = {
      ...EMPTY,
      tracks: [trackOf(1, 'Soundtrack', 'Artiste', 1700, 'A')],
    };
    apiReplies(
      [{ status: 200, body: almostFull, version: '"1"' }],
      [
        {
          status: 201,
          body: {
            ...almostFull,
            tracks: [
              ...almostFull.tracks,
              trackOf(2, 'Ceremony', 'Joy Division', 263, 'B'),
            ],
          },
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    await user.click(
      await screen.findByRole('button', { name: 'Ajouter un titre' }),
    );

    // Agir
    await fillTrack(user, 'Ceremony', 'Joy Division', '4:23');

    // Vérifier
    expect(await screen.findByText('Ajouté à la face B.')).toHaveAttribute(
      'role',
      'status',
    );
    expect(screen.getByRole('button', { name: 'Face B' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('4:23')).toBeInTheDocument();
  });

  it('s’ouvre par « Ajouter un titre », le focus sur le titre', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const openButton = await screen.findByRole('button', {
      name: 'Ajouter un titre',
    });
    expect(screen.queryByLabelText('Titre')).not.toBeInTheDocument();

    // Agir
    await user.click(openButton);

    // Vérifier
    expect(screen.getByLabelText('Titre')).toHaveFocus();
  });

  it('refuse une saisie incomplète, sans appeler l’API', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: EMPTY, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);

    // Agir
    await user.click(
      await screen.findByRole('button', { name: 'Ajouter le titre' }),
    );

    // Vérifier
    expect(screen.getByLabelText('Titre')).toHaveAccessibleDescription(
      'Le titre est obligatoire',
    );
    expect(screen.getByLabelText('Artiste')).toHaveAccessibleDescription(
      'L’artiste est obligatoire',
    );
    expect(screen.getByLabelText('Durée')).toHaveAccessibleDescription(
      'Écris la durée en minutes et secondes, par exemple 4:23',
    );
    expect(screen.getByLabelText('Titre')).toHaveFocus();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('refuse un titre et un artiste de 151 caractères, la limite de l’API', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: EMPTY, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);

    // Agir
    await fillTrack(user, 'a'.repeat(151), 'b'.repeat(151), '4:23');

    // Vérifier
    expect(screen.getByLabelText('Titre')).toHaveAccessibleDescription(
      '150 caractères au plus',
    );
    expect(screen.getByLabelText('Artiste')).toHaveAccessibleDescription(
      '150 caractères au plus',
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('refuse une durée mal écrite, puis une durée nulle', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: EMPTY, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    await fillTrack(user, 'Ceremony', 'Joy Division', '4:7');
    expect(screen.getByLabelText('Durée')).toHaveAccessibleDescription(
      'Écris la durée en minutes et secondes, par exemple 4:23',
    );

    // Agir
    await user.clear(screen.getByLabelText('Durée'));
    await user.type(screen.getByLabelText('Durée'), '0:00');
    await user.click(screen.getByRole('button', { name: 'Ajouter le titre' }));

    // Vérifier
    expect(screen.getByLabelText('Durée')).toHaveAccessibleDescription(
      'La durée doit dépasser 0:00',
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('relit le projet quand un autre appareil l’a changé (412), et garde la saisie', async () => {
    // Préparer : l'autre appareil a ajouté « Ceremony » entre-temps
    const fetchMock = apiReplies(
      [
        { status: 200, body: EMPTY, version: '"1"' },
        { status: 200, body: { ...EMPTY, tracks: [CEREMONY] }, version: '"2"' },
      ],
      [{ status: 412 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);

    // Agir
    await fillTrack(user, 'A Forest', 'The Cure', '5:55');

    // Vérifier
    expect(
      await screen.findByText(
        'Le projet a changé sur un autre appareil : vérifie la liste, puis ajoute de nouveau.',
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText('Ceremony')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.getByLabelText('Titre')).toHaveValue('A Forest');
    // le focus revient au titre : Entrée renvoie la saisie
    expect(screen.getByLabelText('Titre')).toHaveFocus();
  });

  it('invite à se reconnecter quand la session a expiré', async () => {
    // Préparer
    apiReplies(
      [{ status: 200, body: EMPTY, version: '"1"' }],
      [{ status: 401 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);

    // Agir
    await fillTrack(user, 'Ceremony', 'Joy Division', '4:23');

    // Vérifier
    expect(
      await screen.findByText('Ta session a expiré : connecte-toi de nouveau.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/fr/login',
    );
  });

  it('signale une panne et garde la saisie', async () => {
    // Préparer
    apiReplies(
      [{ status: 200, body: EMPTY, version: '"1"' }],
      [{ status: 500 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);

    // Agir
    await fillTrack(user, 'Ceremony', 'Joy Division', '4:23');

    // Vérifier
    expect(
      await screen.findByText(
        'Le titre n’a pas pu être ajouté. Réessaie dans un instant.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Titre')).toHaveValue('Ceremony');
  });
});
