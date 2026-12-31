import { vi, type Mock } from 'vitest';
import type { LibraryItem } from './library';
import type { Visual } from './visuals';
import type {
  DisplayedData,
  Project,
  ProjectElement,
  ProjectTrack,
  Surface,
} from './project';

// Données et doublure partagées par les tests des étapes de l'éditeur.

export function trackOf(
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

// Un bloc lié du modèle Sombre, à sa place sur la J-card ou sur une étiquette.
function linkedBlock(
  number: number,
  surface: Surface,
  displayedData: DisplayedData,
  [posXMm, posYMm, widthMm, heightMm]: [number, number, number, number],
): ProjectElement {
  return {
    number,
    type: 'linked_block',
    displayedData,
    surface,
    posXMm,
    posYMm,
    widthMm,
    heightMm,
    rotationDegrees: 0,
    stackRank: number,
    crossesFold: false,
    crossesWindow: false,
    leavesSafeArea: false,
    lowResolution: false,
  };
}

// La face A de la maquette (20:44), et un titre sur la face B ; les six blocs liés d'un nouveau
// projet, tels que l'API les pose (modèle Sombre), sans ses deux images de départ.
export const NUIT_BLANCHE: Project = {
  id: 767,
  title: 'Nuit blanche',
  format: { code: 'C60', sideCapacitySeconds: 1800 },
  jcardTitle: 'Nuit blanche',
  jcardNotes: null,
  typeSet: 'dark',
  colors: { primary: '#1A1C1B', secondary: '#F1F1EE', accent: '#FFED00' },
  insertType: 'jcard',
  flapType: 'standard',
  panelCount: 3,
  numberedTracklist: true,
  showDurations: true,
  stickers: [
    { side: 'A', backgroundColor: '#1A1C1B', windowShape: 'round' },
    { side: 'B', backgroundColor: '#1A1C1B', windowShape: 'round' },
  ],
  elements: [
    linkedBlock(1, 'jcard_front', 'title', [5.9, 30, 89.6, 9]),
    linkedBlock(2, 'jcard_front', 'duration_a', [5.9, 55.3, 89.6, 3.5]),
    linkedBlock(3, 'jcard_front', 'title', [5.9, 68.75, 89.6, 5]),
    linkedBlock(4, 'jcard_front', 'tracklist_a', [5.9, 80.5, 55, 20]),
    linkedBlock(5, 'jcard_front', 'notes', [62.9, 80.5, 32.6, 3.2]),
    linkedBlock(6, 'jcard_back', 'tracklist_b', [5.9, 6, 89.6, 30]),
  ],
  tracks: [
    trackOf(1, 'Ceremony', 'Joy Division', 263, 'A'),
    trackOf(2, 'A Forest', 'The Cure', 355, 'A'),
    trackOf(3, 'Bizarre Love Triangle', 'New Order', 260, 'A'),
    trackOf(4, 'Tainted Love', 'Soft Cell', 154, 'A'),
    trackOf(5, 'Just Like Heaven', 'The Cure', 212, 'A'),
    trackOf(6, 'Blue Monday', 'New Order', 449, 'B'),
  ],
};

// Les éléments de départ de l'étiquette d'une face, tels que l'API les pose, numérotés à partir de
// firstNumber : le badge de la face à gauche de la fenêtre, le titre, les mentions et la durée.
function stickerElements(
  firstNumber: number,
  surface: 'label_a' | 'label_b',
): ProjectElement[] {
  const isSideA = surface === 'label_a';
  return [
    {
      number: firstNumber,
      type: 'image',
      visualFile: isSideA ? 'library/side-a' : 'library/side-b',
      darkened: false,
      surface,
      posXMm: 3,
      posYMm: 19.55,
      widthMm: 7.6,
      heightMm: 7.6,
      rotationDegrees: 0,
      stackRank: firstNumber,
      crossesFold: false,
      crossesWindow: false,
      leavesSafeArea: false,
      lowResolution: false,
    },
    linkedBlock(firstNumber + 1, surface, 'title', [4, 5, 80.9, 6]),
    linkedBlock(firstNumber + 2, surface, 'notes', [4, 34.56, 46, 3.2]),
    linkedBlock(
      firstNumber + 3,
      surface,
      isSideA ? 'duration_a' : 'duration_b',
      [54, 34.56, 30.9, 3.2],
    ),
  ];
}

// Le même projet avec les éléments de départ de ses deux étiquettes, après les six blocs de la
// J-card.
export const NUIT_BLANCHE_WITH_STICKERS: Project = {
  ...NUIT_BLANCHE,
  elements: [
    ...NUIT_BLANCHE.elements,
    ...stickerElements(7, 'label_a'),
    ...stickerElements(11, 'label_b'),
  ],
};

// Une réponse de l'API : son code, son corps JSON et la version du projet (en-tête ETag).
// Avec until, elle attend cette promesse : une écriture reste en cours tant que le test
// ne l'a pas libérée.
export type ApiReply = {
  status: number;
  body?: unknown;
  version?: string;
  until?: Promise<void>;
};

function toResponse({ status, body, version }: ApiReply): Response {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (version !== undefined) {
    headers.set('ETag', version);
  }
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers,
  });
}

// Doublure de fetch : l'API, un autre service. Les lectures (GET) et les écritures reçoivent
// chacune les réponses prévues pour elles, dans l'ordre ; la dernière sert ensuite.
export function apiReplies(
  reads: ApiReply[],
  writes: ApiReply[] = [],
  // les visuels de l'utilisateur, que la doublure sert d'office
  visuals: Visual[] = [],
): Mock<typeof fetch> {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    // la bibliothèque commune répond toujours la même chose : la doublure la sert d'office
    if (input === '/api/library') {
      return toResponse({ status: 200, body: LIBRARY });
    }
    if (input === '/api/visuals' && init?.method === undefined) {
      return toResponse({ status: 200, body: visuals });
    }
    const replies = init?.method === undefined ? reads : writes;
    const reply = replies.length > 1 ? replies.shift() : replies[0];
    if (reply === undefined) {
      throw new Error('Aucune réponse prévue pour cet appel à l’API');
    }
    await reply.until;
    return toResponse(reply);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

// Trois dessins de la bibliothèque commune, tels que l'API les rend.
export const LIBRARY: LibraryItem[] = [
  {
    name: 'bar',
    kind: 'shape',
    color: 'accent',
    widthMm: 40,
    heightMm: 4,
    path: 'M0 0h40v4h-40z',
  },
  {
    name: 'star',
    kind: 'shape',
    color: 'accent',
    widthMm: 20,
    heightMm: 19.02,
    path: 'M10 0.5L12.35 7.26L19.51 7.41L13.8 11.74L15.88 18.59L10 14.5L4.12 18.59L6.2 11.74L0.49 7.41L7.65 7.26z',
  },
  {
    name: 'grain',
    kind: 'motif',
    color: 'secondary',
    widthMm: 101.5,
    heightMm: 65,
    path: 'M10 10h.4v.4h-.4zM50 30h.4v.4h-.4z',
  },
];

// Une image de la bibliothèque, posée sur la façade.
export function libraryImage(
  number: number,
  name: string,
  darkened = false,
): ProjectElement {
  return {
    number,
    type: 'image',
    visualFile: `library/${name}`,
    darkened,
    surface: 'jcard_front',
    posXMm: 40.75,
    posYMm: 22.99,
    widthMm: 20,
    heightMm: 19.02,
    rotationDegrees: 0,
    stackRank: number,
    crossesFold: false,
    crossesWindow: false,
    leavesSafeArea: false,
    lowResolution: false,
  };
}

// Un visuel déposé de cette définition, tel que l'API le rend, avec son lien de lecture.
export function visualOf(
  id: number,
  widthPx: number,
  heightPx: number,
): Visual {
  const visualFile = `visuals/1/00000000-0000-4000-8000-00000000000${id}-${widthPx}x${heightPx}.webp`;
  return {
    visualFile,
    widthPx,
    heightPx,
    url: `https://stockage.example/${visualFile}?token=jeton`,
  };
}

// Une image qui montre ce visuel déposé, sur toute la façade.
export function uploadedImage(
  number: number,
  visual: Visual,
  lowResolution = false,
): ProjectElement {
  return {
    number,
    type: 'image',
    visualFile: visual.visualFile,
    darkened: false,
    surface: 'jcard_front',
    posXMm: 0,
    posYMm: 0,
    widthMm: 101.5,
    heightMm: 65,
    rotationDegrees: 0,
    stackRank: number,
    crossesFold: false,
    crossesWindow: false,
    leavesSafeArea: false,
    lowResolution,
  };
}
