// Codes HTTP que les écrans distinguent pour choisir leur message.
export const BAD_REQUEST = 400;
export const UNAUTHORIZED = 401;
export const FORBIDDEN = 403;
export const CONFLICT = 409;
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

// Relancer une lecture refusée par l'API (4xx) ne changerait rien ; une panne passagère
// (5xx, réseau) mérite deux essais de plus.
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status < 500) {
    return false;
  }
  return failureCount < 3;
}
