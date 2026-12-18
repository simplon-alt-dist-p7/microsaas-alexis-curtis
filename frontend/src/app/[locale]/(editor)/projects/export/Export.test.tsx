import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi, type Mock } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import type { Layout, LayoutOptions, Placement } from '../../exports';
import { NUIT_BLANCHE_WITH_STICKERS } from '../../fixtures';
import type { Project, Surface } from '../../project';
import Export from './Export';

// L'adresse de la page, lue par useSearchParams.
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useSearchParams: () => new URLSearchParams('id=767'),
}));

const PROJECT_URL = '/api/projects/767';
const LAYOUT_URL = '/api/projects/767/exports/layout';
const EXPORTS_URL = '/api/projects/767/exports';

// Une pièce posée sur la feuille à cette place, repères compris : une J-card de 3 volets
// (101,5 × 104 mm) ou une étiquette à fenêtre arrondie (88,9 × 40,92 mm), plus 8 mm de chaque
// côté.
function placed(piece: Surface, xMm: number, yMm: number): Placement {
  const isJcard = piece === 'jcard_front' || piece === 'jcard_back';
  return {
    piece,
    xMm,
    yMm,
    widthMm: isJcard ? 117.5 : 104.9,
    heightMm: isJcard ? 120 : 56.92,
    rotationDegrees: 0,
  };
}

const STICKER_SHEET = {
  support: 'vinyl',
  front: [placed('label_a', 52.55, 5), placed('label_b', 52.55, 61.92)],
  back: [],
} as const;

// Le recto et le verso de la J-card sur une feuille retournée, les étiquettes sur leur vinyle.
const FLIPPED: Layout = {
  sheets: [
    {
      support: 'cardstock',
      front: [placed('jcard_front', 46.25, 5)],
      back: [placed('jcard_back', 46.25, 5)],
    },
    { ...STICKER_SHEET, front: [...STICKER_SHEET.front], back: [] },
  ],
  passCount: 3,
  misalignmentRisk: true,
};

// Les deux côtés de la J-card sur la même face, à coller dos à dos.
const LAYERED: Layout = {
  sheets: [
    {
      support: 'cardstock',
      front: [
        placed('jcard_front', 46.25, 5),
        placed('jcard_back', 46.25, 125),
      ],
      back: [],
    },
    { ...STICKER_SHEET, front: [...STICKER_SHEET.front], back: [] },
  ],
  passCount: 2,
  misalignmentRisk: false,
};

// Toutes les pièces serrées sur une feuille de papier ordinaire, retournée pour le verso.
const SHARED: Layout = {
  sheets: [
    {
      support: 'plain',
      front: [
        placed('jcard_front', 46.25, 5),
        placed('label_a', 5, 130),
        placed('label_b', 5, 190),
      ],
      back: [placed('jcard_back', 46.25, 5)],
    },
  ],
  passCount: 2,
  misalignmentRisk: true,
};

// La mise en page que la doublure rend pour ces choix.
function layoutOf(options: LayoutOptions): Layout {
  if (options.shareSheets) {
    return SHARED;
  }
  return options.verso === 'flip' ? FLIPPED : LAYERED;
}

// L'export enregistré, tel que l'API le rend : son lien signé nomme le fichier téléchargé.
const EXPORTED = {
  number: 1,
  date: '2026-12-18T10:00:00.000Z',
  url: 'https://stockage.test/exports/1/8c1e3f4a.pdf?token=jeton&download=nuit-blanche_c60.pdf',
  fileName: 'nuit-blanche_c60.pdf',
};

function jsonResponse(
  status: number,
  body?: unknown,
  version?: string,
): Response {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (version !== undefined) {
    headers.set('ETag', version);
  }
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers,
  });
}

// Le corps JSON d'une requête envoyée à l'API.
function bodyOf(init: RequestInit | undefined): unknown {
  if (typeof init?.body !== 'string') {
    throw new Error('La requête n’a pas de corps JSON');
  }
  return JSON.parse(init.body);
}

// Doublure de fetch : l'API, un autre service. Le projet se lit à la version "4", la mise en
// page suit les choix envoyés, et l'export répond par ce code.
function stubApi({
  project = NUIT_BLANCHE_WITH_STICKERS,
  exportStatus = 201,
}: { project?: Project; exportStatus?: number } = {}): Mock<typeof fetch> {
  function replyTo(input: RequestInfo | URL, init?: RequestInit): Response {
    if (input === PROJECT_URL) {
      return jsonResponse(200, project, '"4"');
    }
    if (input === LAYOUT_URL) {
      return jsonResponse(200, layoutOf(bodyOf(init) as LayoutOptions));
    }
    if (input === EXPORTS_URL) {
      return exportStatus === 201
        ? jsonResponse(201, EXPORTED)
        : jsonResponse(exportStatus);
    }
    throw new Error('Aucune réponse prévue pour cet appel à l’API');
  }
  const fetchMock = vi.fn<typeof fetch>((input, init) =>
    Promise.resolve(replyTo(input, init)),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

// Les appels à cette adresse.
function callsTo(fetchMock: Mock<typeof fetch>, url: string) {
  return fetchMock.mock.calls.filter(([input]) => input === url);
}

// Les choix envoyés à chaque demande de mise en page.
function layoutRequests(fetchMock: Mock<typeof fetch>): unknown[] {
  return callsTo(fetchMock, LAYOUT_URL).map(([, init]) => bodyOf(init));
}

// Les quatre pièces, un exemplaire de chacune.
const ALL_PIECES = [
  { piece: 'jcard_front', copies: 1 },
  { piece: 'jcard_back', copies: 1 },
  { piece: 'label_a', copies: 1 },
  { piece: 'label_b', copies: 1 },
];

// Les choix de départ : le support proposé à chaque pièce, le verso par retournement.
const DEFAULT_OPTIONS = {
  pieces: ALL_PIECES,
  jcardSupport: 'cardstock',
  stickerSupport: 'vinyl',
  shareSheets: false,
  verso: 'flip',
};

function pagesRegion(): Promise<HTMLElement> {
  return screen.findByRole('region', { name: 'Pages du PDF' });
}

describe('L’étape « Export »', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('ouvre l’export à l’étape 5, avec le projet et la durée de chaque face', async () => {
    // Préparer
    stubApi();

    // Agir
    renderWithProviders(<Export />);

    // Vérifier
    expect(await screen.findByText('C60 · 2 × 30 min')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Export' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Étape 5 / 5')).toBeInTheDocument();
    expect(screen.getByText('5 titres · 20:44')).toBeInTheDocument();
    expect(screen.getByText('1 titre · 7:29')).toBeInTheDocument();
    expect(screen.getByText('28:13')).toBeInTheDocument();
  });

  it('montre les pages que l’API met en page, avec le papier de chacune', async () => {
    // Préparer
    const fetchMock = stubApi();

    // Agir
    renderWithProviders(<Export />);

    // Vérifier
    const pages = await pagesRegion();
    expect(
      await within(pages).findByText('Page 1 · J-card recto'),
    ).toBeInTheDocument();
    expect(
      within(pages).getByText('Page 2 · dos de la page 1 · J-card verso'),
    ).toBeInTheDocument();
    expect(
      within(pages).getByText('Page 3 · Étiquette A, Étiquette B'),
    ).toBeInTheDocument();
    expect(within(pages).getAllByText('Cartonné 200-250 g/m²')).toHaveLength(2);
    expect(within(pages).getByText('Vinyle adhésif')).toBeInTheDocument();
    expect(screen.getByText('3 pages A4 · 2 supports')).toBeInTheDocument();
    expect(layoutRequests(fetchMock)).toContainEqual(DEFAULT_OPTIONS);
  });

  it('redemande la mise en page quand le nombre d’exemplaires d’une pièce change', async () => {
    // Préparer
    const user = userEvent.setup();
    const fetchMock = stubApi();
    renderWithProviders(<Export />);

    // Agir
    await user.selectOptions(
      await screen.findByRole('combobox', {
        name: 'Exemplaires : Étiquette Face A',
      }),
      '3',
    );

    // Vérifier
    expect(layoutRequests(fetchMock)).toContainEqual({
      ...DEFAULT_OPTIONS,
      pieces: [
        { piece: 'jcard_front', copies: 1 },
        { piece: 'jcard_back', copies: 1 },
        { piece: 'label_a', copies: 3 },
        { piece: 'label_b', copies: 1 },
      ],
    });
  });

  it('retire de la mise en page une pièce décochée, et son nombre d’exemplaires avec elle', async () => {
    // Préparer
    const user = userEvent.setup();
    const fetchMock = stubApi();
    renderWithProviders(<Export />);

    // Agir
    await user.click(
      await screen.findByRole('checkbox', { name: 'Étiquette Face B' }),
    );

    // Vérifier
    expect(
      screen.queryByRole('combobox', {
        name: 'Exemplaires : Étiquette Face B',
      }),
    ).not.toBeInTheDocument();
    expect(layoutRequests(fetchMock)).toContainEqual({
      ...DEFAULT_OPTIONS,
      pieces: ALL_PIECES.slice(0, 3),
    });
  });

  it('sans pièce choisie, invite à en choisir une et ne génère rien', async () => {
    // Préparer
    const user = userEvent.setup();
    const fetchMock = stubApi();
    renderWithProviders(<Export />);
    await screen.findByRole('checkbox', { name: 'J-card — extérieur' });

    // Agir
    for (const name of [
      'J-card — extérieur',
      'J-card — intérieur (verso)',
      'Étiquette Face A',
      'Étiquette Face B',
    ]) {
      await user.click(screen.getByRole('checkbox', { name }));
    }

    // Vérifier
    expect(
      screen.getByText('Choisis au moins une pièce à exporter.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Générer le PDF' }),
    ).toBeDisabled();
    for (const request of layoutRequests(fetchMock)) {
      expect(request).not.toMatchObject({ pieces: [] });
    }
  });

  it('annonce les feuilles, les passages et le risque de décalage de chaque manière d’obtenir le verso', async () => {
    // Préparer
    const user = userEvent.setup();
    const fetchMock = stubApi();
    renderWithProviders(<Export />);

    // Agir
    const flip = await screen.findByRole('radio', {
      name: 'Retourner la feuille 2 feuilles · 3 passages · décalage possible',
    });
    await user.click(
      await screen.findByRole('radio', {
        name: 'Deux couches à coller 2 feuilles · 2 passages · aucun décalage',
      }),
    );

    // Vérifier
    expect(flip).not.toBeChecked();
    expect(layoutRequests(fetchMock)).toContainEqual({
      ...DEFAULT_OPTIONS,
      verso: 'layers',
    });
  });

  it('ne demande comment obtenir le verso que si la J-card s’exporte des deux côtés', async () => {
    // Préparer
    const user = userEvent.setup();
    stubApi();
    renderWithProviders(<Export />);
    expect(
      await screen.findByRole('group', { name: 'Comment obtenir le verso' }),
    ).toBeInTheDocument();

    // Agir
    await user.click(
      screen.getByRole('checkbox', { name: 'J-card — intérieur (verso)' }),
    );

    // Vérifier
    expect(
      screen.queryByRole('group', { name: 'Comment obtenir le verso' }),
    ).not.toBeInTheDocument();
  });

  it('ne serre la J-card et les étiquettes sur un même papier que s’il est ordinaire pour les deux', async () => {
    // Préparer
    const user = userEvent.setup();
    const fetchMock = stubApi();
    renderWithProviders(<Export />);
    const share = await screen.findByRole('radio', {
      name: 'Serrer sur un support commun Indisponible : papiers différents',
    });
    expect(share).toBeDisabled();

    // Agir
    await user.click(
      within(
        screen.getByRole('group', { name: 'J-card · 3 volets · g/m²' }),
      ).getByRole('radio', { name: 'Ordinaire 80-120' }),
    );
    await user.click(
      within(screen.getByRole('group', { name: 'Étiquettes' })).getByRole(
        'radio',
        { name: 'Ordinaire à coller' },
      ),
    );

    // Vérifier
    expect(
      await screen.findByRole('radio', {
        name: 'Serrer sur un support commun 1 feuille · 2 passages',
      }),
    ).toBeChecked();
    expect(
      screen.getByRole('radio', {
        name: 'Répartir par support 2 feuilles · 3 passages',
      }),
    ).not.toBeChecked();
    expect(layoutRequests(fetchMock)).toContainEqual({
      ...DEFAULT_OPTIONS,
      jcardSupport: 'plain',
      stickerSupport: 'plain',
      shareSheets: true,
    });
  });

  it('plafonne le grammage proposé à 200 g/m² pour une J-card de 5 volets', async () => {
    // Préparer
    stubApi({ project: { ...NUIT_BLANCHE_WITH_STICKERS, panelCount: 5 } });

    // Agir
    renderWithProviders(<Export />);

    // Vérifier
    const jcardPaper = await screen.findByRole('group', {
      name: 'J-card · 5 volets · g/m²',
    });
    expect(
      within(jcardPaper).getByRole('radio', { name: 'Cartonné 200' }),
    ).toBeChecked();
    expect(
      within(jcardPaper).getByRole('radio', { name: 'Photo 180-200' }),
    ).toBeInTheDocument();
  });

  it('génère le PDF avec la version lue, puis donne le lien et les consignes avant d’imprimer', async () => {
    // Préparer
    const user = userEvent.setup();
    const fetchMock = stubApi();
    renderWithProviders(<Export />);
    await user.click(
      within(
        await screen.findByRole('group', { name: 'Finition de la J-card' }),
      ).getByRole('radio', { name: 'Brillant' }),
    );
    await user.click(
      screen.getByRole('checkbox', { name: 'Repère de contrôle 100 mm' }),
    );

    // Agir
    await user.click(
      await screen.findByRole('button', { name: 'Générer le PDF' }),
    );

    // Vérifier
    expect(
      await screen.findByRole('heading', { name: 'Ton PDF est prêt.' }),
    ).toBeInTheDocument();
    const [exportCall] = callsTo(fetchMock, EXPORTS_URL);
    expect(exportCall[1]?.headers).toMatchObject({ 'If-Match': '"4"' });
    expect(bodyOf(exportCall[1])).toEqual({
      ...DEFAULT_OPTIONS,
      cutMarks: true,
      foldMarks: true,
      controlMark: false,
      language: 'fr',
    });
    expect(
      screen.getByText('nuit-blanche_c60.pdf · 3 pages · A4'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Télécharger le PDF' }),
    ).toHaveAttribute('href', EXPORTED.url);
    expect(
      screen.getByRole('link', { name: 'Revenir à mes projets' }),
    ).toHaveAttribute('href', '/fr/projects');
    const instructions = within(
      screen.getByRole('list', { name: 'Avant d’imprimer' }),
    ).getAllByRole('listitem');
    expect(instructions.map((each) => each.textContent)).toEqual([
      'Imprime à 100 % Désactive « ajuster à la page ».',
      'J-card : papier cartonné 200-250 g/m², brillant',
      'Étiquettes : vinyle adhésif, mat',
      'Pour le dos, retourne la feuille sur son grand côté.',
      'Coupe, puis plie',
    ]);
  });

  it('dit que le projet a changé ailleurs quand l’API refuse sa version, et le relit', async () => {
    // Préparer
    const user = userEvent.setup();
    const fetchMock = stubApi({ exportStatus: 412 });
    renderWithProviders(<Export />);

    // Agir
    await user.click(
      await screen.findByRole('button', { name: 'Générer le PDF' }),
    );

    // Vérifier
    expect(
      await screen.findByText(
        'Le projet a changé sur un autre appareil : vérifie l’aperçu, puis génère à nouveau.',
      ),
    ).toBeInTheDocument();
    expect(callsTo(fetchMock, PROJECT_URL)).toHaveLength(2);
  });

  it('demande d’attendre quand trop de PDF ont été demandés d’un coup', async () => {
    // Préparer
    const user = userEvent.setup();
    stubApi({ exportStatus: 429 });
    renderWithProviders(<Export />);

    // Agir
    await user.click(
      await screen.findByRole('button', { name: 'Générer le PDF' }),
    );

    // Vérifier
    expect(
      await screen.findByText(
        'Trop de PDF d’un coup : attends une minute, puis réessaie.',
      ),
    ).toBeInTheDocument();
  });

  it('dit que le PDF n’a pas pu être créé quand l’API échoue', async () => {
    // Préparer
    const user = userEvent.setup();
    stubApi({ exportStatus: 500 });
    renderWithProviders(<Export />);

    // Agir
    await user.click(
      await screen.findByRole('button', { name: 'Générer le PDF' }),
    );

    // Vérifier
    expect(
      await screen.findByText(
        'Le PDF n’a pas pu être créé. Réessaie dans un instant.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Ton PDF est prêt.' }),
    ).not.toBeInTheDocument();
  });

  it('exporte en anglais depuis l’interface en anglais', async () => {
    // Préparer
    const user = userEvent.setup();
    const fetchMock = stubApi();
    renderWithProviders(<Export />, 'en');

    // Agir
    await user.click(
      await screen.findByRole('button', { name: 'Generate the PDF' }),
    );

    // Vérifier
    expect(
      await screen.findByRole('heading', { name: 'Your PDF is ready.' }),
    ).toBeInTheDocument();
    const [exportCall] = callsTo(fetchMock, EXPORTS_URL);
    expect(bodyOf(exportCall[1])).toMatchObject({
      language: 'en',
    });
  });
});
