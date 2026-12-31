import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import Projects from './Projects';
import type { ProjectList, ProjectSummary } from './project-list';

// Doublure de fetch : l'API, un autre service, répond par ce code et ce corps JSON.
// Chaque appel reçoit sa propre réponse : un corps ne se lit qu'une fois.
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

const NUIT_BLANCHE: ProjectSummary = {
  id: 1,
  title: 'Nuit blanche',
  formatCode: 'C60',
  creationDate: '2026-08-12T10:00:00.000Z',
  trackCount: 10,
  totalDurationSeconds: 2752,
  isReady: true,
  colors: { primary: '#1A1C1B', secondary: '#F1F1EE', accent: '#FFED00' },
};

const POUR_LA_ROUTE: ProjectSummary = {
  id: 2,
  title: 'Pour la route',
  formatCode: 'C46',
  creationDate: '2026-07-03T10:00:00.000Z',
  trackCount: 1,
  totalDurationSeconds: 180,
  isReady: false,
  colors: { primary: '#FFFFFF', secondary: '#1A1C1B', accent: '#1A1C1B' },
};

function listOf(
  projects: ProjectSummary[],
  page = 1,
  pageCount = 1,
): ProjectList {
  return { projects, counts: { all: 2, draft: 1, ready: 1 }, page, pageCount };
}

describe("L'écran « Mes projets »", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('montre chaque projet : format, titre, date de création, titres, durée et état', async () => {
    // Préparer
    apiRespondsWith(200, listOf([NUIT_BLANCHE, POUR_LA_ROUTE]));

    // Agir
    renderWithProviders(<Projects />);

    // Vérifier
    const card = (
      await screen.findByRole('heading', { name: 'Nuit blanche' })
    ).closest('article');
    expect(card).not.toBeNull();
    const nuitBlanche = within(card as HTMLElement);
    expect(nuitBlanche.getByText('C60')).toBeInTheDocument();
    expect(nuitBlanche.getByText('Créé le 12 août 2026')).toBeInTheDocument();
    expect(nuitBlanche.getByText('10 titres · 45:52')).toBeInTheDocument();
    expect(nuitBlanche.getByText('Prêt')).toBeInTheDocument();
    expect(screen.getByText('1 titre · 3:00')).toBeInTheDocument();
    expect(screen.getByText('Brouillon')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Nouveau projet' }),
    ).toHaveAttribute('href', '/fr/projects/new');
  });

  it('ouvre chaque projet à sa liste des titres', async () => {
    // Préparer
    apiRespondsWith(200, listOf([NUIT_BLANCHE, POUR_LA_ROUTE]));

    // Agir
    renderWithProviders(<Projects />);

    // Vérifier
    expect(
      await screen.findByRole('link', { name: 'Nuit blanche' }),
    ).toHaveAttribute('href', '/fr/projects/tracklist?id=1');
    expect(screen.getByRole('link', { name: 'Pour la route' })).toHaveAttribute(
      'href',
      '/fr/projects/tracklist?id=2',
    );
  });

  it('filtre les brouillons, en repartant de la première page', async () => {
    // Préparer : deux pages, et l'utilisateur sur la seconde
    const fetchMock = apiRespondsWith(200, listOf([NUIT_BLANCHE], 1, 2));
    const user = userEvent.setup();
    renderWithProviders(<Projects />);
    await user.click(
      await screen.findByRole('button', { name: 'Page suivante' }),
    );

    // Agir
    await user.click(screen.getByRole('button', { name: 'Brouillons (1)' }));

    // Vérifier
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/projects?status=draft&page=1',
    );
    expect(
      screen.getByRole('button', { name: 'Brouillons (1)' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('passe d’une page à l’autre', async () => {
    // Préparer : deux pages
    const fetchMock = apiRespondsWith(200, listOf([NUIT_BLANCHE], 1, 2));
    const user = userEvent.setup();
    renderWithProviders(<Projects />);

    // Agir
    await user.click(
      await screen.findByRole('button', { name: 'Page suivante' }),
    );

    // Vérifier
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/projects?status=all&page=2',
    );
    expect(screen.getByText('Page 2 sur 2')).toBeInTheDocument();
  });

  it('invite à créer un premier projet quand il n’y en a aucun', async () => {
    // Préparer
    apiRespondsWith(200, {
      projects: [],
      counts: { all: 0, draft: 0, ready: 0 },
      page: 1,
      pageCount: 1,
    });

    // Agir
    renderWithProviders(<Projects />);

    // Vérifier
    expect(
      await screen.findByText('Aucune mixtape pour l’instant.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Nouveau projet' }),
    ).toHaveAttribute('href', '/fr/projects/new');
  });

  it('invite à se connecter sans session', async () => {
    // Préparer : l'API répond 401
    apiRespondsWith(401);

    // Agir
    renderWithProviders(<Projects />);

    // Vérifier
    expect(
      await screen.findByText('Connecte-toi pour retrouver tes projets.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/fr/login',
    );
  });

  it('annonce un échec du chargement, et laisse réessayer', async () => {
    // Préparer : une panne, puis l'API répond
    apiRespondsWith(500);
    const user = userEvent.setup();
    renderWithProviders(<Projects />);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tes projets n’ont pas pu s’afficher. Réessaie dans un instant.',
    );
    apiRespondsWith(200, listOf([NUIT_BLANCHE]));

    // Agir
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    // Vérifier
    expect(
      await screen.findByRole('heading', { name: 'Nuit blanche' }),
    ).toBeInTheDocument();
  });

  it('refuse une couleur de pochette mal formée', async () => {
    // Préparer : une réponse dont une couleur n'est pas #RRGGBB
    apiRespondsWith(
      200,
      listOf([
        { ...NUIT_BLANCHE, colors: { ...NUIT_BLANCHE.colors, primary: 'red' } },
      ]),
    );

    // Agir
    renderWithProviders(<Projects />);

    // Vérifier : rien ne s'affiche de cette réponse
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText('Nuit blanche')).not.toBeInTheDocument();
  });

  it('écrit la date et le nombre de titres en anglais sur la page anglaise', async () => {
    // Préparer
    apiRespondsWith(200, listOf([NUIT_BLANCHE]));

    // Agir
    renderWithProviders(<Projects />, 'en');

    // Vérifier
    expect(
      await screen.findByText('Created on August 12, 2026'),
    ).toBeInTheDocument();
    expect(screen.getByText('10 tracks · 45:52')).toBeInTheDocument();
  });
});
