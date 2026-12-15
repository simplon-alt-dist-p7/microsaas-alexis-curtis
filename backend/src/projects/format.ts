// Les codes des trois formats de la table t_formats : un projet prend l'un d'eux.
export const FORMAT_CODES = ['C46', 'C60', 'C90'] as const;

// Un format de cassette du commerce (C46, C60, C90) et la durée que tient chacune de ses faces.
// Données de référence, lues dans la table t_formats.
export class Format {
  constructor(
    readonly code: string,
    readonly sideCapacitySeconds: number,
  ) {}
}
