import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import type { Project } from '../../project';
import { apiReplies, NUIT_BLANCHE, trackOf } from '../../fixtures';
import Tracklist from './Tracklist';

// L'adresse de la page, lue par useSearchParams : chaque test y met le projet ouvert.
const page = vi.hoisted(() => ({
  searchParams: new URLSearchParams('id=767'),
}));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => page.searchParams,
}));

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
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);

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
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    await screen.findByText('Ceremony');
    const tracks = within(
      screen.getByRole('list', { name: 'Titres de la face A' }),
    ).getAllByRole('listitem');
    expect(tracks).toHaveLength(5);
    expect(within(tracks[0]).getByText('01')).toBeInTheDocument();
    expect(within(tracks[0]).getByText('Joy Division')).toBeInTheDocument();
    expect(within(tracks[0]).getByText('4:23')).toBeInTheDocument();
    expect(within(tracks[4]).getByText('05')).toBeInTheDocument();
    expect(screen.queryByText('Blue Monday')).not.toBeInTheDocument();
  });

  it('passe sur la face B, numérotée à son tour à partir de 01', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);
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
    const tracks = within(
      screen.getByRole('list', { name: 'Titres de la face B' }),
    ).getAllByRole('listitem');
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
    apiReplies([{ status: 200, body: projectWithSideA(1638), version: '"1"' }]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(
      await screen.findByText('Face presque pleine — il reste 2:42'),
    ).toBeInTheDocument();
  });

  it('écrit un dépassement en toutes lettres', async () => {
    // Préparer : 32:14 sur 30:00
    apiReplies([{ status: 200, body: projectWithSideA(1934), version: '"1"' }]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(
      await screen.findByText('Dépassement de 2:14 — retirer un titre'),
    ).toBeInTheDocument();
    expect(screen.getByText('32:14 / 30:00')).toBeInTheDocument();
  });

  it('signale une liste trop longue pour la cassette, quelle que soit la face affichée', async () => {
    // Préparer : 32:14 sur la face A et 30:56 sur la face B, pour 60:00 de cassette
    apiReplies([
      {
        status: 200,
        body: {
          ...NUIT_BLANCHE,
          tracks: [
            trackOf(1, 'Ceremony', 'Joy Division', 1934, 'A'),
            trackOf(2, 'Blue Monday', 'New Order', 1856, 'B'),
          ],
        },
        version: '"1"',
      },
    ]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(
      await screen.findByText('Ta liste dépasse la cassette de 3:10.'),
    ).toBeInTheDocument();
  });

  it('ne dit rien de la cassette quand la liste la remplit tout juste', async () => {
    // Préparer : 30:00 sur chaque face d'une C60
    apiReplies([
      {
        status: 200,
        body: {
          ...NUIT_BLANCHE,
          tracks: [
            trackOf(1, 'Ceremony', 'Joy Division', 1800, 'A'),
            trackOf(2, 'Blue Monday', 'New Order', 1800, 'B'),
          ],
        },
        version: '"1"',
      },
    ]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    await screen.findByText('Ceremony');
    expect(screen.queryByText(/dépasse la cassette/)).not.toBeInTheDocument();
  });

  it('invite à ajouter des titres quand la liste est vide', async () => {
    // Préparer
    apiReplies([
      { status: 200, body: { ...NUIT_BLANCHE, tracks: [] }, version: '"1"' },
    ]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(
      await screen.findByText('Aucun titre pour l’instant'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Ajoute tes titres un par un.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('list', { name: /^Titres de la face/ }),
    ).not.toBeInTheDocument();
    // pas de jauge : il n'y a rien à mesurer
    expect(screen.queryByText(/sur cette face/)).not.toBeInTheDocument();
  });

  it('montre les cinq étapes du projet, la liste des titres en cours', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    const steps = within(
      await screen.findByRole('navigation', { name: 'Étapes du projet' }),
    ).getAllByRole('listitem');
    expect(steps.map((step) => step.textContent)).toEqual([
      '01 Liste des titres',
      '02 J-card',
      '03 Face A',
      '04 Face B',
      '05 Export',
    ]);
    expect(steps[0]).toHaveAttribute('aria-current', 'step');
    expect(steps[1]).not.toHaveAttribute('aria-current');
    // les autres étapes sont des liens vers le même projet
    expect(within(steps[1]).getByRole('link')).toHaveAttribute(
      'href',
      '/fr/projects/jcard?id=767',
    );
    expect(within(steps[2]).getByRole('link')).toHaveAttribute(
      'href',
      '/fr/projects/side-a?id=767',
    );
    expect(within(steps[3]).getByRole('link')).toHaveAttribute(
      'href',
      '/fr/projects/side-b?id=767',
    );
    expect(within(steps[4]).getByRole('link')).toHaveAttribute(
      'href',
      '/fr/projects/export?id=767',
    );
  });

  it('montre la durée des deux faces dans « Durée par face »', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    const durations = await screen.findByRole('complementary', {
      name: 'Durée par face',
    });
    expect(within(durations).getByText('20:44 / 30:00')).toBeInTheDocument();
    expect(within(durations).getByText('7:29 / 30:00')).toBeInTheDocument();
  });

  it('mène à mes projets par « Curtis », sur un grand écran', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    expect(
      await screen.findByRole('link', { name: 'Curtis, Mes projets' }),
    ).toHaveAttribute('href', '/fr/projects');
  });

  it('mène à mes projets, par la barre du haut et par « Retour »', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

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

  it('mène à l’étape J-card par « Suivant », en haut sur un grand écran, en bas sur un téléphone', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Tracklist />);

    // Vérifier
    await screen.findByText('Ceremony');
    const nextLinks = screen.getAllByRole('link', { name: 'Suivant' });
    expect(nextLinks).toHaveLength(2);
    for (const link of nextLinks) {
      expect(link).toHaveAttribute('href', '/fr/projects/jcard?id=767');
    }
  });

  it('invite à se connecter sans session', async () => {
    // Préparer
    apiReplies([{ status: 401 }]);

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
      apiReplies([{ status }]);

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
      const fetchMock = apiReplies([
        { status: 200, body: NUIT_BLANCHE, version: '"1"' },
      ]);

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
    // Préparer : une panne, puis le projet
    apiReplies([
      { status: 500 },
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<Tracklist />);
    expect(
      await screen.findByText(
        'Le projet n’a pas pu être chargé. Réessaie dans un instant.',
      ),
    ).toBeInTheDocument();

    // Agir
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    // Vérifier
    expect(await screen.findByText('Ceremony')).toBeInTheDocument();
  });

  it('existe en anglais', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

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
