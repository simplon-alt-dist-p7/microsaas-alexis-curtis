// Un format de cassette du commerce (C46, C60, C90) et la durée que tient chacune de ses faces.
// Données de référence, lues dans la table t_formats.
export class Format {
  constructor(
    readonly code: string,
    readonly sideCapacitySeconds: number,
  ) {}
}
