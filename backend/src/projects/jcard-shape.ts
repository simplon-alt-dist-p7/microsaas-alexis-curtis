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

// La forme de la J-card : son insert, son rabat et son nombre de volets.
export type JcardShape = {
  insertType: InsertType;
  flapType: FlapType;
  panelCount: PanelCount;
};

// Les cotes de SPECS § 2.1, en millimètres. Le front a les mêmes (frontend/…/jcard-shape.ts), et
// les tests des deux côtés vérifient les mêmes longueurs. La J-card se lit debout : sa hauteur de
// 101,5 mm est la largeur du dessin, la façade en haut.
export const JCARD_WIDTH_MM = 101.5;
const FRONT_MM = 65;
const SPINE_MM = 12.5;
const FLAP_LENGTHS_MM: Record<FlapType, number> = {
  standard: 26.5,
  short: 12.7,
};
// Le dos plein d'une U-card a la taille de la façade (gabarit NAC).
const UCARD_BACK_MM = FRONT_MM;
// La façade, puis le dos et le rabat (ou le dos plein) : les trois volets de toute J-card.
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

export type PanelKind = 'inner' | 'front' | 'spine' | 'flap' | 'back';

// Un volet : sa nature, son bord haut depuis le haut de la J-card dépliée, et sa longueur.
export type Panel = { kind: PanelKind; topMm: number; lengthMm: number };

// Les volets de la J-card dépliée, de haut en bas : les volets intérieurs (le plus éloigné, le
// plus étroit, d'abord), la façade, le dos, puis le rabat, ou le dos plein d'une U-card.
export function jcardPanels(shape: JcardShape): Panel[] {
  const lengths: { kind: PanelKind; lengthMm: number }[] = [];
  for (let index = shape.panelCount - BASE_PANEL_COUNT; index >= 1; index--) {
    lengths.push({
      kind: 'inner',
      lengthMm: FRONT_MM - index * INNER_PANEL_STEP_MM,
    });
  }
  lengths.push({ kind: 'front', lengthMm: FRONT_MM });
  lengths.push({ kind: 'spine', lengthMm: SPINE_MM });
  if (shape.insertType === 'ucard') {
    lengths.push({ kind: 'back', lengthMm: UCARD_BACK_MM });
  } else {
    lengths.push({ kind: 'flap', lengthMm: FLAP_LENGTHS_MM[shape.flapType] });
  }
  // chaque volet commence où finit le précédent
  const panels: Panel[] = [];
  let topMm = 0;
  for (const { kind, lengthMm } of lengths) {
    panels.push({ kind, topMm, lengthMm });
    topMm += lengthMm;
  }
  return panels;
}

// La longueur de la J-card dépliée : 104 mm en 3 volets à rabat standard.
export function jcardLengthMm(shape: JcardShape): number {
  let lengthMm = 0;
  for (const panel of jcardPanels(shape)) {
    lengthMm += panel.lengthMm;
  }
  return lengthMm;
}

// Les plis : le bord haut de chaque volet, sauf le premier.
export function foldsMm(panels: Panel[]): number[] {
  return panels.slice(1).map((panel) => panel.topMm);
}

// Les deux trous d'une U-card, pour les axes du boîtier (gabarit NAC) : Ø 1/2", centres à
// 1 3/8" du pli du dos et à 1 11/16" l'un de l'autre, centrés sur la largeur.
export const HUB_HOLE_RADIUS_MM = 6.35;
const HUB_HOLE_FROM_SPINE_FOLD_MM = 34.925;
const HUB_HOLE_SPACING_MM = 42.8625;

export type HubHole = { centerXMm: number; centerYMm: number };

export function hubHoles(panels: Panel[]): HubHole[] {
  const back = panels.find((panel) => panel.kind === 'back');
  if (back === undefined) {
    return [];
  }
  const centerYMm = back.topMm + HUB_HOLE_FROM_SPINE_FOLD_MM;
  const middleXMm = JCARD_WIDTH_MM / 2;
  return [
    { centerXMm: middleXMm - HUB_HOLE_SPACING_MM / 2, centerYMm },
    { centerXMm: middleXMm + HUB_HOLE_SPACING_MM / 2, centerYMm },
  ];
}
