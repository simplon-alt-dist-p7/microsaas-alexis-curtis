// La forme de la J-card (RG-07 à RG-09) : son insert, son rabat et son nombre de volets. La base
// n'accepte que ces valeurs (contraintes t_projects_insert_type_ck, _flap_type_ck et
// _panel_count_ck).

// J-card : le rabat arrière se replie derrière la cassette. U-card : un dos plein, à la taille de
// la façade, le remplace, percé de deux trous pour les axes du boîtier (gabarit NAC).
export const INSERT_TYPES = ['jcard', 'ucard'] as const;

export type InsertType = (typeof INSERT_TYPES)[number];

// Le rabat d'une J-card : standard (26,5 mm) ou court (12,7 mm), selon le boîtier.
export const FLAP_TYPES = ['standard', 'short'] as const;

export type FlapType = (typeof FLAP_TYPES)[number];

// Au-delà de 5 volets, la J-card dépliée et son fond perdu ne tiennent plus sur une A4 (RG-09).
export const PANEL_COUNTS = [3, 4, 5] as const;

export type PanelCount = (typeof PANEL_COUNTS)[number];

export function isInsertType(value: string): value is InsertType {
  return INSERT_TYPES.some((insertType) => insertType === value);
}

export function isFlapType(value: string): value is FlapType {
  return FLAP_TYPES.some((flapType) => flapType === value);
}

export function isPanelCount(value: number): value is PanelCount {
  return PANEL_COUNTS.some((panelCount) => panelCount === value);
}

// La façade, puis le dos et le rabat (ou le dos plein) : les trois volets de toute J-card.
const FRONT_MM = 65;
const BASE_PANEL_COUNT = 3;

// Chaque volet intérieur est 1/16" (1,5875 mm) plus étroit que le précédent, pour que les plis
// s'emboîtent sans gonfler (gabarits AMS et JP5).
const INNER_PANEL_STEP_MM = 1.5875;

// La longueur des volets intérieurs, qui prolongent la façade par son bord libre et se replient
// derrière elle : 0 en 3 volets, 63,4 mm en 4, 125,2 mm en 5.
export function innerPanelsLengthMm(panelCount: PanelCount): number {
  let lengthMm = 0;
  for (let index = 1; index <= panelCount - BASE_PANEL_COUNT; index++) {
    lengthMm += FRONT_MM - index * INNER_PANEL_STEP_MM;
  }
  return lengthMm;
}
