import * as z from 'zod';
import { getFromApi } from '@/lib/api';

const currentUserSchema = z.object({
  name: z.string(),
  email: z.string(),
  interfaceLanguage: z.enum(['fr', 'en']),
});

export type CurrentUser = z.infer<typeof currentUserSchema>;

// La personne connectée (GET /auth/me), vérifiée avant usage : la réponse vient d'un autre
// service. Sans session, l'API répond 401.
export async function fetchCurrentUser(): Promise<CurrentUser> {
  return currentUserSchema.parse(await getFromApi('/auth/me'));
}
