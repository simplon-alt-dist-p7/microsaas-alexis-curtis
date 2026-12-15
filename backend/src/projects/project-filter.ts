// Les trois filtres de « Mes projets » : tous les projets, les brouillons, les projets prêts.
export const PROJECT_FILTERS = ['all', 'draft', 'ready'] as const;
export type ProjectFilter = (typeof PROJECT_FILTERS)[number];
