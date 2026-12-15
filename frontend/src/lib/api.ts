// Codes HTTP que les écrans distinguent pour choisir leur message.
export const BAD_REQUEST = 400;
export const UNAUTHORIZED = 401;
export const FORBIDDEN = 403;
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
