import * as z from 'zod';
import { getFromApi } from '@/lib/api';

// Les trois filtres de « Mes projets » : tous les projets, les brouillons, les projets prêts.
export const PROJECT_FILTERS = ['all', 'draft', 'ready'] as const;
export type ProjectFilter = (typeof PROJECT_FILTERS)[number];

// Une couleur de la J-card, au format #RRGGBB. Vérifiée : elle finit dans un attribut style.
const coverColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

const projectSummarySchema = z.object({
  id: z.number(),
  title: z.string(),
  formatCode: z.string(),
  creationDate: z.string(),
  trackCount: z.number(),
  totalDurationSeconds: z.number(),
  isReady: z.boolean(),
  colors: z.object({
    primary: coverColor,
    secondary: coverColor,
    accent: coverColor,
  }),
});

const projectListSchema = z.object({
  projects: z.array(projectSummarySchema),
  counts: z.object({ all: z.number(), draft: z.number(), ready: z.number() }),
  page: z.number(),
  pageCount: z.number(),
});

export type ProjectSummary = z.infer<typeof projectSummarySchema>;
export type ProjectList = z.infer<typeof projectListSchema>;

// Une page de mes projets (GET /projects). La réponse vient d'un autre service : elle est
// vérifiée avant de s'afficher.
export async function fetchProjects(
  filter: ProjectFilter,
  page: number,
): Promise<ProjectList> {
  const body = await getFromApi(`/projects?status=${filter}&page=${page}`);
  return projectListSchema.parse(body);
}
