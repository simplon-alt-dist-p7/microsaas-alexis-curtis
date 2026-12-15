import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { apiReplies, NUIT_BLANCHE } from '../../fixtures';
import Jcard from './Jcard';

// L'adresse de la page, lue par useSearchParams.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

// jsdom n'a ni canvas ni API des polices : deux doublures d'API du navigateur. Le canvas mesure
// comme une police à chasse fixe, et les polices sont chargées.
function stubBrowserText(): void {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    font: '',
    measureText: (text: string) => ({ width: [...text].length * 60 }),
  } as unknown as CanvasRenderingContext2D);
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: {
      status: 'loaded',
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    },
  });
}

// Note : Testing Library ramène les espaces doublés à un seul dans le texte qu'il lit
// (« 01  CEREMONY » se lit « 01 CEREMONY »).
describe('L’étape « J-card »', () => {
  beforeEach(() => {
    stubBrowserText();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('ouvre la J-card du projet de l’adresse, à l’étape 2', async () => {
    // Préparer
    const fetchMock = apiReplies([
      { status: 200, body: NUIT_BLANCHE, version: '"1"' },
    ]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    expect(
      await screen.findByRole('img', { name: 'Recto de la J-card' }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/projects/767');
    expect(
      screen.getByRole('heading', { level: 1, name: 'J-card' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Étape 2 / 5')).toBeInTheDocument();
  });

  it('dessine le recto du modèle : le titre sur la façade et sur le dos, la durée et la liste de la face A', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    const recto = await screen.findByRole('img', {
      name: 'Recto de la J-card',
    });
    expect(within(recto).getAllByText('NUIT BLANCHE')).toHaveLength(2);
    expect(within(recto).getByText('5 TITRES · 20:44')).toBeInTheDocument();
    expect(within(recto).getByText('FACE A')).toBeInTheDocument();
    expect(within(recto).getByText('01 CEREMONY')).toBeInTheDocument();
    expect(within(recto).getByText('4:23')).toBeInTheDocument();
    expect(within(recto).getByText('05 JUST LIKE HEAVEN')).toBeInTheDocument();
    // la liste de la face B est au verso
    expect(within(recto).queryByText(/BLUE MONDAY/)).not.toBeInTheDocument();
  });

  it('suit le projet : son titre imprimé et ses mentions', async () => {
    // Préparer
    apiReplies([
      {
        status: 200,
        body: {
          ...NUIT_BLANCHE,
          jcardTitle: 'Minuit, face A',
          jcardNotes: 'C60 · Type I',
        },
        version: '"1"',
      },
    ]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    const recto = await screen.findByRole('img', {
      name: 'Recto de la J-card',
    });
    expect(within(recto).getAllByText('MINUIT, FACE A')).toHaveLength(2);
    expect(within(recto).getByText('C60 · TYPE I')).toBeInTheDocument();
  });

  it('attend les polices avant d’écrire le texte, pour le mesurer juste', async () => {
    // Préparer
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        status: 'loading',
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      },
    });
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    const recto = await screen.findByRole('img', {
      name: 'Recto de la J-card',
    });
    expect(within(recto).queryByText('NUIT BLANCHE')).not.toBeInTheDocument();
  });

  it('mène à la liste des titres par « Retour » ; pas de « Suivant » tant que l’étape 3 n’existe pas', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    await screen.findByRole('img', { name: 'Recto de la J-card' });
    expect(screen.getByRole('link', { name: 'Retour' })).toHaveAttribute(
      'href',
      '/fr/projects/tracklist?id=767',
    );
    expect(
      screen.queryByRole('link', { name: 'Suivant' }),
    ).not.toBeInTheDocument();
  });

  it('montre l’étape J-card en cours dans le rail, la liste des titres en lien', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Jcard />);

    // Vérifier
    const steps = within(
      await screen.findByRole('navigation', { name: 'Étapes du projet' }),
    ).getAllByRole('listitem');
    expect(steps[1]).toHaveAttribute('aria-current', 'step');
    expect(within(steps[1]).queryByRole('link')).not.toBeInTheDocument();
    expect(within(steps[0]).getByRole('link')).toHaveAttribute(
      'href',
      '/fr/projects/tracklist?id=767',
    );
  });

  it('existe en anglais', async () => {
    // Préparer
    apiReplies([{ status: 200, body: NUIT_BLANCHE, version: '"1"' }]);

    // Agir
    renderWithProviders(<Jcard />, 'en');

    // Vérifier
    const recto = await screen.findByRole('img', {
      name: 'Front of the J-card',
    });
    expect(screen.getByText('Step 2 / 5')).toBeInTheDocument();
    expect(within(recto).getByText('SIDE A')).toBeInTheDocument();
    expect(within(recto).getByText('5 TRACKS · 20:44')).toBeInTheDocument();
  });
});
