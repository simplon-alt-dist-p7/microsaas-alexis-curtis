// Les trois jeux typographiques de Curtis, un par modèle : Sombre, Blanc, Vermillon.
// La base n'accepte qu'eux (contrainte t_projects_type_set_ck).
export const TYPE_SETS = ['dark', 'white', 'vermilion'] as const;

export type TypeSet = (typeof TYPE_SETS)[number];

// Vérifie qu'un texte, lu dans la base, est bien un jeu typographique.
export function isTypeSet(value: string): value is TypeSet {
  return TYPE_SETS.some((typeSet) => typeSet === value);
}
