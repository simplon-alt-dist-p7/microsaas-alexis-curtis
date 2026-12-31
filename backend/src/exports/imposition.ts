import type { Surface } from '../elements/element.js';
import type { Project } from '../projects/project.js';
import { footprintMm } from './piece.js';

// Une feuille A4 debout, en millimètres, et la marge que la plupart des imprimantes laissent
// blanche au bord de la feuille.
export const SHEET_WIDTH_MM = 210;
export const SHEET_HEIGHT_MM = 297;
export const PRINTER_MARGIN_MM = 5;

// Le nombre d'exemplaires d'une pièce, de 1 à 12 : deux planches d'étiquettes au plus.
export const MAX_COPIES = 12;

// Les supports de chaque pièce (SPECS § 2.5). Le papier ordinaire des deux pièces est le même
// papier : seul lui se partage entre une J-card et des étiquettes.
export const JCARD_SUPPORTS = ['plain', 'cardstock', 'photo'] as const;
export const STICKER_SUPPORTS = ['plain', 'vinyl', 'adhesive_photo'] as const;

export type JcardSupport = (typeof JCARD_SUPPORTS)[number];
export type StickerSupport = (typeof STICKER_SUPPORTS)[number];
export type Support = JcardSupport | StickerSupport;

// Le verso de la J-card : au dos de la même feuille, en la retournant, ou sur une autre feuille,
// les deux couches collées dos à dos (SPECS § 2.4).
export const VERSO_METHODS = ['flip', 'layers'] as const;

export type VersoMethod = (typeof VERSO_METHODS)[number];

// Ce que l'utilisateur choisit pour la mise en page : chaque pièce et son nombre d'exemplaires,
// le support de chaque pièce, s'il serre les pièces sur leur support commun, et la manière
// d'obtenir le verso.
export type LayoutOptions = {
  pieces: { piece: Surface; copies: number }[];
  jcardSupport: JcardSupport;
  stickerSupport: StickerSupport;
  shareSheets: boolean;
  verso: VersoMethod;
};

// Une pièce posée sur une face de feuille : la place qu'elle occupe, repères compris, et son
// sens : debout (0°), couchée (90°), ou couchée dans l'autre sens au dos d'une feuille retournée
// (270°).
export type Placement = {
  piece: Surface;
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
  rotationDegrees: 0 | 90 | 270;
};

// Une feuille : son support, les pièces de sa face, et celles de son dos s'il est imprimé.
export type Sheet = {
  support: Support;
  front: Placement[];
  back: Placement[];
};

// La mise en page : les feuilles, le nombre de passages dans l'imprimante, et le risque de
// décalage d'un verso imprimé en retournant la feuille (SPECS § 2.4).
export type Layout = {
  sheets: Sheet[];
  passCount: number;
  misalignmentRisk: boolean;
};

// Un exemplaire à poser : sa face, celle imprimée à son dos le cas échéant, et sa place debout.
type Item = {
  front: Surface;
  back: Surface | null;
  widthMm: number;
  heightMm: number;
  isSticker: boolean;
};

function isJcard(piece: Surface): boolean {
  return piece === 'jcard_front' || piece === 'jcard_back';
}

function copiesOf(options: LayoutOptions, piece: Surface): number {
  return options.pieces.find((each) => each.piece === piece)?.copies ?? 0;
}

// Les exemplaires à poser. En retournant la feuille, chaque verso s'imprime au dos d'un recto :
// autant de J-cards recto verso que le plus petit des deux nombres, et le reste sur une seule
// face.
function itemsOf(project: Project, options: LayoutOptions): Item[] {
  const item = (front: Surface, back: Surface | null): Item => {
    const footprint = footprintMm(project, front);
    return {
      front,
      back,
      widthMm: footprint.widthMm,
      heightMm: footprint.heightMm,
      isSticker: !isJcard(front),
    };
  };
  const items: Item[] = [];
  let pairs = 0;
  if (options.verso === 'flip') {
    pairs = Math.min(
      copiesOf(options, 'jcard_front'),
      copiesOf(options, 'jcard_back'),
    );
  }
  for (let copy = 0; copy < pairs; copy++) {
    items.push(item('jcard_front', 'jcard_back'));
  }
  for (const { piece, copies } of options.pieces) {
    const single = isJcard(piece) ? copies - pairs : copies;
    for (let copy = 0; copy < single; copy++) {
      items.push(item(piece, null));
    }
  }
  return items;
}

// Pose des exemplaires sur des feuilles, dans l'ordre des pièces choisies, en rangées, de gauche à
// droite et de haut en bas : une rangée pleine en ouvre une autre, une feuille pleine une autre
// feuille.
// Les pièces couchées le sont toutes, selon leur nature. null si une pièce ne tient pas sur une
// feuille dans ce sens : une J-card de 5 volets couchée est plus large qu'une A4.
function packItems(
  items: Item[],
  support: Support,
  liesDown: (item: Item) => boolean,
): Sheet[] | null {
  const sized = items.map((item) => ({
    item,
    rotated: liesDown(item),
    widthMm: liesDown(item) ? item.heightMm : item.widthMm,
    heightMm: liesDown(item) ? item.widthMm : item.heightMm,
  }));
  const right = SHEET_WIDTH_MM - PRINTER_MARGIN_MM;
  const bottom = SHEET_HEIGHT_MM - PRINTER_MARGIN_MM;
  const fitsOnASheet = sized.every(
    (each) =>
      each.widthMm <= right - PRINTER_MARGIN_MM &&
      each.heightMm <= bottom - PRINTER_MARGIN_MM,
  );
  if (!fitsOnASheet) {
    return null;
  }
  const sheets: Sheet[] = [];
  let sheet: Sheet | null = null;
  let x = PRINTER_MARGIN_MM;
  let y = PRINTER_MARGIN_MM;
  let rowHeight = 0;
  for (const each of sized) {
    if (x + each.widthMm > right) {
      // la rangée est pleine : la suivante commence dessous
      x = PRINTER_MARGIN_MM;
      y += rowHeight;
      rowHeight = 0;
    }
    if (sheet === null || y + each.heightMm > bottom) {
      sheet = { support, front: [], back: [] };
      sheets.push(sheet);
      x = PRINTER_MARGIN_MM;
      y = PRINTER_MARGIN_MM;
      rowHeight = 0;
    }
    const placement: Placement = {
      piece: each.item.front,
      xMm: x,
      yMm: y,
      widthMm: each.widthMm,
      heightMm: each.heightMm,
      rotationDegrees: each.rotated ? 90 : 0,
    };
    sheet.front.push(placement);
    // au dos, la feuille retournée de gauche à droite : la même place, en miroir
    if (each.item.back !== null) {
      sheet.back.push({
        ...placement,
        piece: each.item.back,
        xMm: SHEET_WIDTH_MM - x - each.widthMm,
        rotationDegrees: each.rotated ? 270 : 0,
      });
    }
    x += each.widthMm;
    rowHeight = Math.max(rowHeight, each.heightMm);
  }
  return sheets;
}

// Les exemplaires d'un support, sur le moins de feuilles possible : Curtis essaie les J-cards et
// les étiquettes debout et couchées, et garde la disposition qui prend le moins de feuilles, la
// plus debout à égalité.
function sheetsOf(items: Item[], support: Support): Sheet[] {
  let best: Sheet[] | null = null;
  for (const jcardsLieDown of [false, true]) {
    for (const stickersLieDown of [false, true]) {
      const sheets = packItems(items, support, (item) =>
        item.isSticker ? stickersLieDown : jcardsLieDown,
      );
      if (sheets !== null && (best === null || sheets.length < best.length)) {
        best = sheets;
      }
    }
  }
  return best ?? [];
}

// Met en page les pièces choisies sur des feuilles A4 (SPECS § 2.4) : jamais deux supports sur une
// feuille, chaque support sur le moins de feuilles possible. La J-card et les étiquettes ne
// partagent des feuilles que si l'utilisateur les serre sur un support commun, le papier
// ordinaire ; sinon, elles sont réparties par support. Un passage dans l'imprimante par
// support, et un de plus pour imprimer le dos des feuilles retournées.
export function imposeSheets(project: Project, options: LayoutOptions): Layout {
  const items = itemsOf(project, options);
  const jcardItems = items.filter((item) => !item.isSticker);
  const stickerItems = items.filter((item) => item.isSticker);
  const groups: { support: Support; items: Item[] }[] = [];
  if (options.shareSheets && options.jcardSupport === options.stickerSupport) {
    groups.push({ support: options.jcardSupport, items });
  } else {
    groups.push({ support: options.jcardSupport, items: jcardItems });
    groups.push({ support: options.stickerSupport, items: stickerItems });
  }
  const sheets: Sheet[] = [];
  let passCount = 0;
  for (const group of groups) {
    if (group.items.length === 0) {
      continue;
    }
    const groupSheets = sheetsOf(group.items, group.support);
    sheets.push(...groupSheets);
    const hasBacks = groupSheets.some((sheet) => sheet.back.length > 0);
    passCount += hasBacks ? 2 : 1;
  }
  return {
    sheets,
    passCount,
    misalignmentRisk: sheets.some((sheet) => sheet.back.length > 0),
  };
}
