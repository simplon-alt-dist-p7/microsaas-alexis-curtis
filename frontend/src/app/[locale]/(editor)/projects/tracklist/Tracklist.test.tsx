import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import type { Project, ProjectTrack } from '../../project';
import Tracklist from './Tracklist';

// L'adresse de la page, lue par useSearchParams : chaque test y met le projet ouvert.
const page = vi.hoisted(() => ({
  searchParams: new URLSearchParams('id=767'),
}));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => page.searchParams,
}));

// Doublure de fetch : l'API, un autre service, répond par ce code et ce corps JSON.
function apiRespondsWith(
  status: number,
  body?: unknown,
): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn().mockImplementation(() =>
    Promise.resolve(
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function trackOf(
  position: number,
  title: string,
  artist: string,
  durationSeconds: number,
  listeningSide: 'A' | 'B',
): ProjectTrack {
  return {
    id: position,
    position,
    title,
    artist,
    durationSeconds,
    listeningSide,
  };
}

// La face A de la maquette (20:44), et un titre sur la face B.
const NUIT_BLANCHE: Project = {
  id: 767,
  title: 'Nuit blanche',
  format: { code: 'C60', sideCapacitySeconds: 1800 },
  tracks: [
    trackOf(1, 'Ceremony', 'Joy Division', 263, 'A'),
    trackOf(2, 'A Forest', 'The Cure', 355, 'A'),
    trackOf(3, 'Bizarre Love Triangle', 'New Order', 260, 'A'),
    trackOf(4, 'Tainted Love', 'Soft Cell', 154, 'A'),
    trackOf(5, 'Just Like Heaven', 'The Cure', 212, 'A'),
    trackOf(6, 'Blue Monday', 'New Order', 449, 'B'),
  ],
};

function projectWithSideA(durationSeconds: number): Project {
  return {
    ...NUIT_BLANCHE,
    tracks: [trackOf(1, 'Ceremony', 'Joy Division', durationSeconds, 'A')],
  };
}

describe("L'étape « Liste des titres »", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    page.searchParams = new URLSearchParams('id=767');
  });

  it('ouvre le projet de l’adresse sur sa face A et sa jauge', async () => {
    // Préparer
    const fetchMock = apiRespondsWith(200, NUIT_BLANCHE);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(await screen.findByText('Nuit blanche')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/projects/767');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Liste des titres' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Étape 1 / 5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Face A' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('20:44 / 30:00')).toBeInTheDocument();
    expect(
      screen.getByText('Il reste 9:16 sur cette face'),
    ).toBeInTheDocument();
  });

  it('liste les titres de la face, numérotés à partir de 01', async () => {
    // Préparer
    apiRespondsWith(200, NUIT_BLANCHE);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    await screen.findByText('Ceremony');
    const tracks = screen.getAllByRole('listitem');
    expect(tracks).toHaveLength(5);
    expect(within(tracks[0]).getByText('01')).toBeInTheDocument();
    expect(within(tracks[0]).getByText('Joy Division')).toBeInTheDocument();
    expect(within(tracks[0]).getByText('4:23')).toBeInTheDocument();
    expect(within(tracks[4]).getByText('05')).toBeInTheDocument();
    expect(screen.queryByText('Blue Monday')).not.toBeInTheDocument();
  });

  it('passe sur la face B, numérotée à son tour à partir de 01', async () => {
    // Préparer
    apiRespondsWith(200, NUIT_BLANCHE);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    await screen.findByText('Ceremony');

    // Agir
    await user.click(screen.getByRole('button', { name: 'Face B' }));

    // Vérifier
    expect(screen.getByRole('button', { name: 'Face B' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const tracks = screen.getAllByRole('listitem');
    expect(tracks).toHaveLength(1);
    expect(within(tracks[0]).getByText('01')).toBeInTheDocument();
    expect(within(tracks[0]).getByText('Blue Monday')).toBeInTheDocument();
    expect(screen.getByText('7:29 / 30:00')).toBeInTheDocument();
    expect(
      screen.getByText('Il reste 22:31 sur cette face'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Ceremony')).not.toBeInTheDocument();
  });

  it('écrit une face presque pleine en toutes lettres', async () => {
    // Préparer : 27:18 sur 30:00
    apiRespondsWith(200, projectWithSideA(1638));

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(
      await screen.findByText('Face presque pleine — il reste 2:42'),
    ).toBeInTheDocument();
  });

  it('écrit un dépassement en toutes lettres', async () => {
    // Préparer : 32:14 sur 30:00
    apiRespondsWith(200, projectWithSideA(1934));

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(
      await screen.findByText('Dépassement de 2:14 — retirer un titre'),
    ).toBeInTheDocument();
    expect(screen.getByText('32:14 / 30:00')).toBeInTheDocument();
  });

  it('invite à ajouter des titres quand la liste est vide', async () => {
    // Préparer
    apiRespondsWith(200, { ...NUIT_BLANCHE, tracks: [] });

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(
      await screen.findByText('Aucun titre pour l’instant'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Ajoute tes titres un par un.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    // pas de jauge : il n'y a rien à mesurer
    expect(screen.queryByText(/sur cette face/)).not.toBeInTheDocument();
  });

  it('mène à mes projets, par la barre du haut et par « Retour »', async () => {
    // Préparer
    apiRespondsWith(200, NUIT_BLANCHE);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    await screen.findByText('Ceremony');
    expect(screen.getByRole('link', { name: 'Mes projets' })).toHaveAttribute(
      'href',
      '/fr/projects',
    );
    expect(screen.getByRole('link', { name: 'Retour' })).toHaveAttribute(
      'href',
      '/fr/projects',
    );
  });

  it('invite à se connecter sans session', async () => {
    // Préparer
    apiRespondsWith(401);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(
      await screen.findByText('Connecte-toi pour ouvrir ce projet.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/fr/login',
    );
  });

  it.each([403, 404])(
    'dit le projet introuvable quand l’API répond %i, sans dire s’il existe',
    async (status) => {
      // Préparer
      apiRespondsWith(status);

      // Agir
      renderWithProviders(<Tracklist />);

      // Vérifier
      expect(
        await screen.findByText('Ce projet est introuvable.'),
      ).toBeInTheDocument();
    },
  );

  it.each(['id=abc', 'id=0', ''])(
    'dit le projet introuvable sans appeler l’API pour l’adresse « ?%s »',
    async (search) => {
      // Préparer
      page.searchParams = new URLSearchParams(search);
      const fetchMock = apiRespondsWith(200, NUIT_BLANCHE);

      // Agir
      renderWithProviders(<Tracklist />);

      // Vérifier
      expect(
        await screen.findByText('Ce projet est introuvable.'),
      ).toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('annonce un échec du chargement, et laisse réessayer', async () => {
    // Préparer
    const fetchMock = apiRespondsWith(500);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    expect(
      await screen.findByText(
        'Le projet n’a pas pu être chargé. Réessaie dans un instant.',
      ),
    ).toBeInTheDocument();
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(NUIT_BLANCHE), { status: 200 }),
    );

    // Agir
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    // Vérifier
    expect(await screen.findByText('Ceremony')).toBeInTheDocument();
  });

  it('existe en anglais', async () => {
    // Préparer
    apiRespondsWith(200, NUIT_BLANCHE);

    // Agir
    renderWithProviders(<Tracklist />, 'en');

    // Vérifier
    expect(
      await screen.findByText('9:16 left on this side'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Tracklist' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Step 1 / 5')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Side A' })).toBeInTheDocument();
  });
});
