import { vi, type Mock } from 'vitest';
import type { Project, ProjectTrack } from '../../project';

// Données et doublure partagées par les tests de l'étape « Liste des titres ».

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

// La face A de la maquette (20:44), et un titre sur la face B.
export const NUIT_BLANCHE: Project = {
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
