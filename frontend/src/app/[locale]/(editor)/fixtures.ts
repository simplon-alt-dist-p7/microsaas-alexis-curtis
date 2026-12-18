import { vi, type Mock } from 'vitest';
import type {
  DisplayedData,
  Project,
  ProjectElement,
  ProjectTrack,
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

// Un bloc lié du modèle Sombre, à sa place sur la J-card.
function linkedBlock(
  number: number,
  surface: 'jcard_front' | 'jcard_back',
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
    leavesSafeArea: false,
  };
}

// La face A de la maquette (20:44), et un titre sur la face B ; la J-card d'un nouveau projet,
// telle que l'API la pose (modèle Sombre).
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
): Mock<typeof fetch> {
  const fetchMock = vi.fn<typeof fetch>(async (_input, init) => {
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
