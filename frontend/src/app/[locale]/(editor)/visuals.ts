import { useQuery } from '@tanstack/react-query';
import * as z from 'zod';
import { ApiError, getFromApi } from '@/lib/api';

// Un visuel déposé tel que l'API le rend (GET et POST /visuals) : sa référence, sa définition en
// pixels et un lien de lecture, valable dix minutes. Vérifié avant usage : il vient de l'API.
const visualSchema = z.object({
  visualFile: z.string(),
  widthPx: z.number().int().positive(),
  heightPx: z.number().int().positive(),
  url: z.url(),
});

export type Visual = z.infer<typeof visualSchema>;

// Un visuel se dépose en JPG ou en PNG, de 5 Mo au plus (SPECS § 2.2) : l'écran le vérifie avant
// l'envoi, l'API reste seule juge.
export const VISUAL_MAX_BYTES = 5 * 1024 * 1024;
export const VISUAL_TYPES = ['image/jpeg', 'image/png'];

// Une image montre un visuel déposé quand sa référence commence ainsi.
export function isUploadedVisual(visualFile: string): boolean {
  return visualFile.startsWith('visuals/');
}

async function fetchVisuals(): Promise<Visual[]> {
  return z.array(visualSchema).parse(await getFromApi('/visuals'));
}

// Les visuels de l'utilisateur, relus toutes les cinq minutes : un lien de lecture ne vaut que
// dix minutes. Lus seulement quand l'écran en a besoin.
export function useMyVisuals(isNeeded: boolean) {
  return useQuery({
    queryKey: ['visuals'],
    queryFn: fetchVisuals,
    enabled: isNeeded,
    staleTime: 5 * 60 * 1000,
  });
}

// Dépose un fichier : le formulaire l'envoie tel quel, l'API le normalise et le range.
export async function depositVisual(file: File): Promise<Visual> {
  const form = new FormData();
  form.append('file', file);
  const response = await fetch('/api/visuals', { method: 'POST', body: form });
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return visualSchema.parse(await response.json());
}
