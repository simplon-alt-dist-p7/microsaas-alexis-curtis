import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import type { Project, ProjectTrack } from '../../project';
import { apiReplies, NUIT_BLANCHE, trackOf } from '../../fixtures';
import Tracklist from './Tracklist';

// Un titre s'ouvre sur place, dans la liste de l'étape : il se teste dans l'écran entier.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// Le projet après une modification du titre placé en position 1.
function withFirstTrack(changes: Partial<ProjectTrack>): Project {
  const [first, ...others] = NUIT_BLANCHE.tracks;
  return { ...NUIT_BLANCHE, tracks: [{ ...first, ...changes }, ...others] };
}

// Le bouton d'une ligne : son nom commence par le numéro du titre (« 01 Ceremony… ») ;
// celui de la poignée, par « Déplacer ».
function rowName(title: string): RegExp {
  return new RegExp(`^\\d+ ${title}`);
}

// Ouvre un titre de la liste et rend sa ligne, où se trouvent ses champs.
async function openTrack(user: UserEvent, title: string): Promise<HTMLElement> {
  const button = await screen.findByRole('button', { name: rowName(title) });
  await user.click(button);
  const item = button.closest('li');
  if (item === null) {
    throw new Error(`Le titre ${title} n’est pas dans la liste`);
  }
  return item;
}

describe('La modification et la suppression d’un titre', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('ouvre un titre sur place, ses champs remplis, et le referme', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);

    // Agir
    const ceremony = await openTrack(user, 'Ceremony');

    // Vérifier
    const button = screen.getByRole('button', { name: rowName('Ceremony') });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(within(ceremony).getByLabelText('Titre')).toHaveValue('Ceremony');
    expect(within(ceremony).getByLabelText('Artiste')).toHaveValue(
      'Joy Division',
    );
    expect(within(ceremony).getByLabelText('Durée')).toHaveValue('4:23');

    // Agir
    await user.click(button);

    // Vérifier
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(within(ceremony).queryByLabelText('Titre')).not.toBeInTheDocument();
  });

  it('n’ouvre qu’un titre à la fois', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    await openTrack(user, 'Ceremony');

    // Agir
    await openTrack(user, 'A Forest');

    // Vérifier
    expect(
      screen.getByRole('button', { name: rowName('Ceremony') }),
    ).toHaveAttribute('aria-expanded', 'false');
    expect(
      screen.getByRole('button', { name: rowName('A Forest') }),
    ).toHaveAttribute('aria-expanded', 'true');
  });

  it('enregistre un champ quand on le quitte : ce seul champ, avec la version lue', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: withFirstTrack({ title: 'Ceremony (live)' }),
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.clear(within(ceremony).getByLabelText('Titre'));
    await user.type(
      within(ceremony).getByLabelText('Titre'),
      'Ceremony (live)',
    );
    await user.tab();

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/tracks/1',
      expect.objectContaining({
        method: 'PATCH',
        headers: expect.objectContaining({ 'If-Match': '"1"' }) as unknown,
        body: JSON.stringify({ title: 'Ceremony (live)' }),
      }),
    );
    expect(await within(ceremony).findByRole('status')).toHaveTextContent(
      'Enregistré.',
    );
    expect(
      screen.getByRole('button', { name: rowName('Ceremony \\(live\\)') }),
    ).toBeInTheDocument();
  });

  it('enregistre une durée modifiée, en secondes', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: withFirstTrack({ durationSeconds: 270 }),
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.clear(within(ceremony).getByLabelText('Durée'));
    await user.type(within(ceremony).getByLabelText('Durée'), '4:30');
    await user.tab();

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/tracks/1',
      expect.objectContaining({
        body: JSON.stringify({ durationSeconds: 270 }),
      }),
    );
  });

  it('n’envoie rien quand on quitte un champ sans le changer', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.click(within(ceremony).getByLabelText('Titre'));
    await user.tab();

    // Vérifier
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('refuse un champ vidé, sans l’envoyer', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.clear(within(ceremony).getByLabelText('Artiste'));
    await user.tab();

    // Vérifier
    expect(
      within(ceremony).getByLabelText('Artiste'),
    ).toHaveAccessibleDescription('L’artiste est obligatoire');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('enchaîne deux modifications, chacune avec la dernière version', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: withFirstTrack({ title: 'Ceremony (live)' }),
          version: '"2"',
        },
        {
          status: 200,
          body: withFirstTrack({
            title: 'Ceremony (live)',
            artist: 'New Order',
          }),
          version: '"3"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');
    await user.clear(within(ceremony).getByLabelText('Titre'));
    await user.type(
      within(ceremony).getByLabelText('Titre'),
      'Ceremony (live)',
    );

    // Agir
    await user.tab();
    await user.clear(within(ceremony).getByLabelText('Artiste'));
    await user.type(within(ceremony).getByLabelText('Artiste'), 'New Order');
    await user.tab();

    // Vérifier
    expect(await within(ceremony).findByText('New Order')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/projects/767/tracks/1',
      expect.objectContaining({
        headers: expect.objectContaining({ 'If-Match': '"2"' }) as unknown,
        body: JSON.stringify({ artist: 'New Order' }),
      }),
    );
  });

  it('supprime le titre : la liste se renumérote, et l’écran le dit', async () => {
    // Préparer : l'API renumérote les titres qui suivent
    const [, ...others] = NUIT_BLANCHE.tracks;
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: {
            ...NUIT_BLANCHE,
            tracks: others.map((track) => ({
              ...track,
              position: track.position - 1,
            })),
          },
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.click(
      within(ceremony).getByRole('button', { name: 'Supprimer ce titre' }),
    );

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/tracks/1',
      expect.objectContaining({
        method: 'DELETE',
        headers: expect.objectContaining({ 'If-Match': '"1"' }) as unknown,
      }),
    );
    // Testing Library ramène les espaces fines du texte affiché à des espaces ordinaires.
    expect(await screen.findByText('« Ceremony » supprimé.')).toHaveFocus();
    const tracks = within(
      screen.getByRole('list', { name: 'Titres de la face A' }),
    ).getAllByRole('listitem');
    expect(tracks).toHaveLength(4);
    expect(within(tracks[0]).getByText('01')).toBeInTheDocument();
    expect(within(tracks[0]).getByText('A Forest')).toBeInTheDocument();
  });

  it('donne aussi le focus au message d’une seconde suppression', async () => {
    // Préparer
    const [, , ...rest] = NUIT_BLANCHE.tracks;
    const [, second] = NUIT_BLANCHE.tracks;
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: { ...NUIT_BLANCHE, tracks: [second, ...rest] },
          version: '"2"',
        },
        {
          status: 200,
          body: { ...NUIT_BLANCHE, tracks: rest },
          version: '"3"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');
    await user.click(
      within(ceremony).getByRole('button', { name: 'Supprimer ce titre' }),
    );
    await screen.findByText('« Ceremony » supprimé.');
    const forest = await openTrack(user, 'A Forest');

    // Agir
    await user.click(
      within(forest).getByRole('button', { name: 'Supprimer ce titre' }),
    );

    // Vérifier
    expect(await screen.findByText('« A Forest » supprimé.')).toHaveFocus();
  });

  it('modifie le bon titre quand une suppression le précède dans la file', async () => {
    // Préparer : la suppression de Ceremony attend sa réponse. Pendant ce temps, A Forest
    // est modifié ; une fois Ceremony supprimé, A Forest passe en position 1.
    let answerDeletion = (): void => undefined;
    const deletionAnswered = new Promise<void>((resolve) => {
      answerDeletion = resolve;
    });
    const [, ...others] = NUIT_BLANCHE.tracks;
    const afterDeletion: Project = {
      ...NUIT_BLANCHE,
      tracks: others.map((track) => ({
        ...track,
        position: track.position - 1,
      })),
    };
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: afterDeletion,
          version: '"2"',
          until: deletionAnswered,
        },
        { status: 200, body: afterDeletion, version: '"3"' },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');
    await user.click(
      within(ceremony).getByRole('button', { name: 'Supprimer ce titre' }),
    );
    const forest = await openTrack(user, 'A Forest');
    await user.clear(within(forest).getByLabelText('Titre'));
    await user.type(within(forest).getByLabelText('Titre'), 'A Forest (live)');
    await user.tab();

    // Agir
    answerDeletion();

    // Vérifier
    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        '/api/projects/767/tracks/1',
        expect.objectContaining({
          method: 'PATCH',
          headers: expect.objectContaining({ 'If-Match': '"2"' }) as unknown,
        }),
      ),
    );
  });

  it('garde le projet quand on supprime son dernier titre', async () => {
    // Préparer
    const single: Project = {
      ...NUIT_BLANCHE,
      tracks: [trackOf(1, 'Ceremony', 'Joy Division', 263, 'A')],
    };
    apiReplies(
      [{ status: 200, body: single, version: '"1"' }],
      [{ status: 200, body: { ...single, tracks: [] }, version: '"2"' }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.click(
      within(ceremony).getByRole('button', { name: 'Supprimer ce titre' }),
    );

    // Vérifier
    expect(
      await screen.findByText('Aucun titre pour l’instant'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Liste des titres',
    );
  });

  it('relit le projet quand un autre appareil l’a changé (412)', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [
        { status: 200, body: NUIT_BLANCHE, version: '"1"' },
        { status: 200, body: NUIT_BLANCHE, version: '"2"' },
      ],
      [{ status: 412 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.clear(within(ceremony).getByLabelText('Titre'));
    await user.type(
      within(ceremony).getByLabelText('Titre'),
      'Ceremony (live)',
    );
    await user.tab();

    // Vérifier
    expect(
      await within(ceremony).findByText(
        'Le projet a changé sur un autre appareil : vérifie la liste, puis recommence.',
      ),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(within(ceremony).getByLabelText('Titre')).toHaveValue(
      'Ceremony (live)',
    );
  });

  it('invite à se reconnecter quand la session a expiré', async () => {
    // Préparer
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 401 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.clear(within(ceremony).getByLabelText('Titre'));
    await user.type(
      within(ceremony).getByLabelText('Titre'),
      'Ceremony (live)',
    );
    await user.tab();

    // Vérifier
    expect(
      await within(ceremony).findByText(
        'Ta session a expiré : connecte-toi de nouveau.',
      ),
    ).toBeInTheDocument();
    expect(
      within(ceremony).getByRole('link', { name: 'Se connecter' }),
    ).toHaveAttribute('href', '/fr/login');
  });

  it('passe un titre sur l’autre face, et le dit', async () => {
    // Préparer
    const fetchMock = apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [
        {
          status: 200,
          body: withFirstTrack({ listeningSide: 'B' }),
          version: '"2"',
        },
      ],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.click(
      within(ceremony).getByRole('button', { name: 'Passer sur la face B' }),
    );

    // Vérifier
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/projects/767/tracks/1',
      expect.objectContaining({
        method: 'PATCH',
        headers: expect.objectContaining({ 'If-Match': '"1"' }) as unknown,
        body: JSON.stringify({ listeningSide: 'B' }),
      }),
    );
    // Testing Library ramène les espaces fines du texte affiché à des espaces ordinaires.
    expect(
      await screen.findByText('« Ceremony » passé sur la face B.'),
    ).toHaveFocus();
    expect(
      screen.queryByRole('button', { name: rowName('Ceremony') }),
    ).not.toBeInTheDocument();

    // Agir
    await user.click(screen.getByRole('button', { name: 'Face B' }));

    // Vérifier
    expect(
      screen.getByRole('button', { name: rowName('Ceremony') }),
    ).toBeInTheDocument();
  });

  it('propose de revenir sur la face A depuis la face B', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    await user.click(await screen.findByRole('button', { name: 'Face B' }));

    // Agir
    const blueMonday = await openTrack(user, 'Blue Monday');

    // Vérifier
    expect(
      within(blueMonday).getByRole('button', { name: 'Passer sur la face A' }),
    ).toBeInTheDocument();
  });

  it('signale un changement de face refusé', async () => {
    // Préparer
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 500 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.click(
      within(ceremony).getByRole('button', { name: 'Passer sur la face B' }),
    );

    // Vérifier
    expect(
      await within(ceremony).findByText(
        'Le titre n’a pas pu changer de face. Réessaie dans un instant.',
      ),
    ).toBeInTheDocument();
  });

  it('signale l’échec d’une suppression, et garde le titre', async () => {
    // Préparer
    apiReplies(
      [{ status: 200, body: NUIT_BLANCHE, version: '"1"' }],
      [{ status: 500 }],
    );
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    const ceremony = await openTrack(user, 'Ceremony');

    // Agir
    await user.click(
      within(ceremony).getByRole('button', { name: 'Supprimer ce titre' }),
    );

    // Vérifier
    expect(
      await within(ceremony).findByText(
        'Le titre n’a pas pu être supprimé. Réessaie dans un instant.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: rowName('Ceremony') }),
    ).toBeInTheDocument();
  });
});
