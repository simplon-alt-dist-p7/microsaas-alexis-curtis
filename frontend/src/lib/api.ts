// Codes HTTP que les écrans distinguent pour choisir leur message.
export const BAD_REQUEST = 400;
export const UNAUTHORIZED = 401;
export const FORBIDDEN = 403;
export const CONFLICT = 409;
export const PRECONDITION_FAILED = 412;
export const TOO_MANY_REQUESTS = 429;

// Refus de l'API : son code HTTP dit à l'écran quel message afficher.
export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`L'API a répondu ${status}`);
    this.name = 'ApiError';
  }
}

// Envoie une écriture à l'API. Le navigateur appelle le domaine du front (/api/…), que
// Next.js relaie vers le back : le cookie de session reste celui du site.
export async function postToApi(path: string, body: unknown): Promise<void> {
  const response = await fetch(`/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new ApiError(response.status);
  }
}

// Lit une ressource de l'API. La réponse vient d'un autre service : l'appelant la vérifie
// avant de s'en servir.
export async function getFromApi(path: string): Promise<unknown> {
  const response = await fetch(`/api${path}`);
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return response.json();
}

// Une ressource et sa version, que l'API donne dans l'en-tête ETag. Une écriture renvoie
// la version qu'elle modifie (If-Match) : l'API refuse d'écrire sur une version dépassée
// (412), pour qu'un appareil n'efface pas sans le savoir ce qu'un autre a enregistré.
export type Versioned = { body: unknown; version: string };

export async function getWithVersion(path: string): Promise<Versioned> {
  const response = await fetch(`/api${path}`);
  return readVersioned(response);
}

// Une écriture (ajout, modification, suppression) sur la version donnée ; l'API rend la
// ressource à jour et sa nouvelle version.
export async function sendWithVersion(
  method: 'POST' | 'PATCH' | 'DELETE',
  path: string,
  version: string,
  body?: unknown,
): Promise<Versioned> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'If-Match': version },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return readVersioned(response);
}

async function readVersioned(response: Response): Promise<Versioned> {
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  const version = response.headers.get('ETag');
  if (version === null) {
    throw new Error("L'API n'a pas donné la version de la ressource");
  }
  return { body: await response.json(), version };
}

// Relancer une lecture refusée par l'API (4xx) ne changerait rien ; une panne passagère
// (5xx, réseau) mérite deux essais de plus.
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status < 500) {
    return false;
  }
  return failureCount < 3;
}
