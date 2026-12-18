import {
  foldsMm,
  HUB_HOLE_RADIUS_MM,
  hubHoles,
  JCARD_WIDTH_MM,
  type Panel,
} from '../projects/jcard-shape.js';
import type { Project } from '../projects/project.js';
import type {
  RoundedRectangle,
  StickerOutline,
} from '../stickers/sticker-shape.js';
import { visualDetailsOf } from '../visuals/visual-file.js';
import {
  linesOfData,
  linesOfText,
  type PrintedTexts,
  type TextLine,
} from './printed-lines.js';

// Le contenu se tient à 3 mm des traits de coupe, des plis, du bord des trous de la J-card et de
// la fenêtre des étiquettes (SPECS § 2.1).
const SAFE_MARGIN_MM = 3;

// Une image s'imprime nette à 300 points par pouce, un pouce faisant 25,4 mm.
const PRINT_DPI = 300;
const MM_PER_INCH = 25.4;

// Les quatre emplacements où se posent les éléments d'un projet : le recto et le verso de la
// J-card, les étiquettes des faces A et B. La base n'accepte qu'eux (contrainte t_elements_surface_ck).
export const SURFACES = [
  'jcard_front',
  'jcard_back',
  'label_a',
  'label_b',
] as const;

export type Surface = (typeof SURFACES)[number];

// Vérifie qu'un texte, lu dans la base, est bien un emplacement.
export function isSurface(value: string): value is Surface {
  return SURFACES.some((surface) => surface === value);
}

// Les données du projet qu'un bloc lié peut afficher (contrainte t_elements_displayed_data_ck).
export const DISPLAYED_DATA = [
  'title',
  'notes',
  'tracklist_a',
  'tracklist_b',
  'duration_a',
  'duration_b',
] as const;

export type DisplayedData = (typeof DISPLAYED_DATA)[number];

export function isDisplayedData(value: string): value is DisplayedData {
  return DISPLAYED_DATA.some((displayedData) => displayedData === value);
}

// Où se trouve un élément : son emplacement, son cadre en millimètres depuis le coin haut gauche
// de l'emplacement, sa rotation, et son rang d'empilement (1 tout au fond). Son numéro l'identifie
// dans le projet.
export type ElementPlacement = {
  number: number;
  surface: Surface;
  posXMm: number;
  posYMm: number;
  widthMm: number;
  heightMm: number;
  rotationDegrees: number;
  stackRank: number;
};

// Les cotes se gardent au centième de millimètre, comme en base (numeric(6,2)). Arrondir un
// calcul à cette précision évite qu'un écart minuscule ne rende une position négative.
export function roundToHundredthMm(valueMm: number): number {
  const rounded = Math.round(valueMm * 100) / 100;
  // Math.round(-0.25) donne -0 : une cote nulle s'écrit 0
  return rounded === 0 ? 0 : rounded;
}

// Une boîte alignée sur les bords de sa pièce, en millimètres.
type Box = { left: number; right: number; top: number; bottom: number };

// Le centre d'un trou ou d'une ellipse, en millimètres.
type Center = { centerXMm: number; centerYMm: number };

// Deux boîtes se chevauchent, même si l'une n'a pas d'épaisseur.
function overlaps(box: Box, other: Box): boolean {
  return (
    box.left < other.right &&
    box.right > other.left &&
    box.top < other.bottom &&
    box.bottom > other.top
  );
}

// Une boîte entre dans une ellipse si son point le plus proche du centre y est. Rapportée à ses
// rayons, l'ellipse devient un cercle de rayon 1 ; un cercle est une ellipse aux rayons égaux.
function entersEllipse(
  center: Center,
  radiusXMm: number,
  radiusYMm: number,
  box: Box,
): boolean {
  const gapXMm = Math.max(
    box.left - center.centerXMm,
    0,
    center.centerXMm - box.right,
  );
  const gapYMm = Math.max(
    box.top - center.centerYMm,
    0,
    center.centerYMm - box.bottom,
  );
  return Math.hypot(gapXMm / radiusXMm, gapYMm / radiusYMm) < 1;
}

// Une boîte entre dans un rectangle arrondi, agrandi de marginMm tout autour. Le rectangle est une
// croix de deux bandes, et une ellipse à chaque coin. Agrandie de 3 mm, une ellipse presque ronde,
// comme le bout de la fenêtre ovale, reste une ellipse à moins d'un centième de millimètre près.
function entersRoundedRectangle(
  rectangle: RoundedRectangle,
  marginMm: number,
  box: Box,
): boolean {
  const left = rectangle.leftMm;
  const right = rectangle.leftMm + rectangle.widthMm;
  const top = rectangle.topMm;
  const bottom = rectangle.topMm + rectangle.heightMm;
  const radiusXMm = rectangle.radiusXMm;
  const radiusYMm = rectangle.radiusYMm;
  // la bande large passe entre les coins du haut et ceux du bas, la bande haute entre ceux de
  // gauche et ceux de droite
  const wideBand = {
    left: left - marginMm,
    right: right + marginMm,
    top: top + radiusYMm,
    bottom: bottom - radiusYMm,
  };
  const tallBand = {
    left: left + radiusXMm,
    right: right - radiusXMm,
    top: top - marginMm,
    bottom: bottom + marginMm,
  };
  if (overlaps(box, wideBand) || overlaps(box, tallBand)) {
    return true;
  }
  const cornerCenters = [
    { centerXMm: left + radiusXMm, centerYMm: top + radiusYMm },
    { centerXMm: right - radiusXMm, centerYMm: top + radiusYMm },
    { centerXMm: left + radiusXMm, centerYMm: bottom - radiusYMm },
    { centerXMm: right - radiusXMm, centerYMm: bottom - radiusYMm },
  ];
  return cornerCenters.some((center) =>
    entersEllipse(center, radiusXMm + marginMm, radiusYMm + marginMm, box),
  );
}

// Une boîte à moins de 3 mm d'un bord d'une pièce de cette taille.
function isNearEdge(box: Box, widthMm: number, heightMm: number): boolean {
  return (
    box.left < SAFE_MARGIN_MM ||
    box.right > widthMm - SAFE_MARGIN_MM ||
    box.top < SAFE_MARGIN_MM ||
    box.bottom > heightMm - SAFE_MARGIN_MM
  );
}

// Sur la J-card : à moins de 3 mm d'un bord, d'un pli ou d'un trou de U-card.
function leavesJcardSafeArea(panels: Panel[], box: Box): boolean {
  const lastPanel = panels[panels.length - 1];
  const lengthMm = lastPanel.topMm + lastPanel.lengthMm;
  const nearFold = foldsMm(panels).some(
    (foldMm) =>
      foldMm > box.top - SAFE_MARGIN_MM && foldMm < box.bottom + SAFE_MARGIN_MM,
  );
  const holeRadiusMm = HUB_HOLE_RADIUS_MM + SAFE_MARGIN_MM;
  const nearHole = hubHoles(panels).some((hole) =>
    entersEllipse(hole, holeRadiusMm, holeRadiusMm, box),
  );
  return isNearEdge(box, JCARD_WIDTH_MM, lengthMm) || nearFold || nearHole;
}

// Sur une étiquette : à moins de 3 mm d'un bord ou de sa fenêtre.
function leavesStickerSafeArea(outline: StickerOutline, box: Box): boolean {
  return (
    isNearEdge(box, outline.widthMm, outline.heightMm) ||
    entersRoundedRectangle(outline.window, SAFE_MARGIN_MM, box)
  );
}

// Ce qui distingue chaque nature d'élément : sa nature, et ce qu'elle affiche.
export type NatureValues =
  | { type: 'linked_block'; displayedData: DisplayedData }
  | { type: 'text'; content: string }
  | { type: 'image'; visualFile: string; darkened: boolean };

// La place d'un nouvel élément : son cadre en millimètres et sa rotation.
export type ElementFrame = {
  posXMm: number;
  posYMm: number;
  widthMm: number;
  heightMm: number;
  rotationDegrees: number;
};

// La longueur maximale d'un texte libre (t_elements.text_content).
export const TEXT_MAX_LENGTH = 500;

// Un élément posé sur la J-card ou sur une étiquette. Toutes ses natures se placent, se
// redimensionnent et s'empilent de la même façon ; chacune ajoute ce qu'elle affiche.
export abstract class Element {
  readonly number: number;
  readonly surface: Surface;
  // son cadre, sa rotation et son rang ne changent que par ses méthodes, qui gardent les règles
  // de la base
  private _posXMm: number;
  private _posYMm: number;
  private _widthMm: number;
  private _heightMm: number;
  private _rotationDegrees: number;
  private _stackRank: number;

  constructor(placement: ElementPlacement) {
    this.number = placement.number;
    this.surface = placement.surface;
    this._posXMm = placement.posXMm;
    this._posYMm = placement.posYMm;
    this._widthMm = placement.widthMm;
    this._heightMm = placement.heightMm;
    this._rotationDegrees = placement.rotationDegrees;
    this._stackRank = placement.stackRank;
  }

  get posXMm(): number {
    return this._posXMm;
  }

  get posYMm(): number {
    return this._posYMm;
  }

  get widthMm(): number {
    return this._widthMm;
  }

  get heightMm(): number {
    return this._heightMm;
  }

  get rotationDegrees(): number {
    return this._rotationDegrees;
  }

  get stackRank(): number {
    return this._stackRank;
  }

  // Un élément de la J-card à cheval sur un pli : une partie s'imprimerait sur un volet, le reste
  // sur l'autre. Les étiquettes n'ont pas de pli.
  crossesFold(project: Project): boolean {
    if (!this.isOnJcard()) {
      return false;
    }
    const box = this.printedBoxMm();
    return foldsMm(project.panels()).some(
      (foldMm) => foldMm > box.top && foldMm < box.bottom,
    );
  }

  // Un élément d'une étiquette à cheval sur sa fenêtre : ce qui est posé sur la fenêtre est
  // découpé avec elle. Seules les étiquettes ont une fenêtre.
  crossesWindow(project: Project): boolean {
    const sticker = project.stickerOf(this.surface);
    if (sticker === undefined) {
      return false;
    }
    return entersRoundedRectangle(
      sticker.outline().window,
      0,
      this.printedBoxMm(),
    );
  }

  // Un élément qui s'approche à moins de 3 mm d'un bord, d'un pli ou d'un trou de la J-card, ou du
  // bord et de la fenêtre d'une étiquette, risque d'être coupé ou plié à l'impression (SPECS § 2.1).
  leavesSafeArea(project: Project): boolean {
    const box = this.printedBoxMm();
    const sticker = project.stickerOf(this.surface);
    if (sticker !== undefined) {
      return leavesStickerSafeArea(sticker.outline(), box);
    }
    return leavesJcardSafeArea(project.panels(), box);
  }

  // La boîte qui entoure le cadre tel qu'il s'imprime, tourné autour de son centre : un cadre
  // de 30 × 9 mm pivoté d'un quart de tour occupe 9 mm de large et 30 mm de haut.
  private printedBoxMm(): Box {
    const radians = (this._rotationDegrees * Math.PI) / 180;
    const cos = Math.abs(Math.cos(radians));
    const sin = Math.abs(Math.sin(radians));
    const halfWidth = (this._widthMm * cos + this._heightMm * sin) / 2;
    const halfHeight = (this._widthMm * sin + this._heightMm * cos) / 2;
    const centerX = this._posXMm + this._widthMm / 2;
    const centerY = this._posYMm + this._heightMm / 2;
    return {
      left: centerX - halfWidth,
      right: centerX + halfWidth,
      top: centerY - halfHeight,
      bottom: centerY + halfHeight,
    };
  }

  // Un élément dont la définition ne suffit pas à 300 dpi ; seul un visuel déposé en a une.
  isLowResolution(): boolean {
    return false;
  }

  // Un élément de la J-card, au recto ou au verso ; les autres sont sur les étiquettes.
  isOnJcard(): boolean {
    return this.surface === 'jcard_front' || this.surface === 'jcard_back';
  }

  // La position compte depuis le coin haut gauche de l'emplacement : elle n'est jamais
  // négative (contraintes t_elements_pos_x_mm_ck et _pos_y_mm_ck).
  moveTo(posXMm: number, posYMm: number): void {
    if (posXMm < 0 || posYMm < 0) {
      throw new RangeError(
        `Position hors de l'emplacement : ${posXMm}, ${posYMm}`,
      );
    }
    this._posXMm = posXMm;
    this._posYMm = posYMm;
  }

  // Une taille nulle ne se verrait pas (contraintes t_elements_width_mm_ck et _height_mm_ck).
  resizeTo(widthMm: number, heightMm: number): void {
    if (widthMm <= 0 || heightMm <= 0) {
      throw new RangeError(`Taille nulle : ${widthMm} × ${heightMm}`);
    }
    this._widthMm = widthMm;
    this._heightMm = heightMm;
  }

  // Un angle s'écrit d'une seule façon, entre 0 et 360° (contrainte t_elements_rotation_degrees_ck).
  rotateTo(rotationDegrees: number): void {
    if (rotationDegrees < 0 || rotationDegrees >= 360) {
      throw new RangeError(`Rotation hors de 0 à 360° : ${rotationDegrees}`);
    }
    this._rotationDegrees = rotationDegrees;
  }

  // 1 tout au fond (contrainte t_elements_stack_rank_ck) ; c'est le projet qui range sa pile.
  changeStackRank(stackRank: number): void {
    if (stackRank < 1) {
      throw new RangeError(`Rang d'empilement sous le premier : ${stackRank}`);
    }
    this._stackRank = stackRank;
  }

  // Les valeurs propres à sa nature : chaque nature donne les siennes, sans que l'appelant ait
  // à demander de quelle nature il s'agit.
  abstract natureValues(): NatureValues;

  // Les lignes qu'il imprime, dans la langue de l'export : chaque nature donne les siennes.
  abstract printedLines(project: Project, printed: PrintedTexts): TextLine[];

  // Sa place et les valeurs de sa nature, d'un seul tenant : ce que le repository enregistre
  // et ce que l'API décrit au front.
  values(): ElementPlacement & NatureValues {
    return {
      number: this.number,
      surface: this.surface,
      posXMm: this.posXMm,
      posYMm: this.posYMm,
      widthMm: this.widthMm,
      heightMm: this.heightMm,
      rotationDegrees: this.rotationDegrees,
      stackRank: this.stackRank,
      ...this.natureValues(),
    };
  }
}

// Un bloc lié affiche une donnée du projet (titre, mentions, liste ou durée d'une face) :
// son contenu suit le projet, sans ressaisie.
export class LinkedBlock extends Element {
  constructor(
    placement: ElementPlacement,
    readonly displayedData: DisplayedData,
  ) {
    super(placement);
  }

  natureValues(): NatureValues {
    return { type: 'linked_block', displayedData: this.displayedData };
  }

  // La donnée du projet qu'il suit.
  printedLines(project: Project, printed: PrintedTexts): TextLine[] {
    return linesOfData(this.displayedData, project, printed);
  }
}

// Une image montre un visuel : un dessin de la bibliothèque commune, ou un fichier que
// l'utilisateur a déposé (RG-30). Assombrie, elle garde lisible ce qui est posé dessus.
export class Image extends Element {
  private _darkened: boolean;

  constructor(
    placement: ElementPlacement,
    readonly visualFile: string,
    darkened: boolean,
  ) {
    super(placement);
    this._darkened = darkened;
  }

  get darkened(): boolean {
    return this._darkened;
  }

  changeDarkened(darkened: boolean): void {
    this._darkened = darkened;
  }

  // Un visuel déposé s'imprime flou en dessous de 300 dpi (SPECS § 2.2) : ses pixels, rapportés à
  // la taille de son cadre en pouces. Un dessin de la bibliothèque, vectoriel, n'a pas de limite.
  isLowResolution(): boolean {
    const details = visualDetailsOf(this.visualFile);
    if (details === null) {
      return false;
    }
    const widthDpi = details.widthPx / (this.widthMm / MM_PER_INCH);
    const heightDpi = details.heightPx / (this.heightMm / MM_PER_INCH);
    return Math.min(widthDpi, heightDpi) < PRINT_DPI;
  }

  // Une image peut franchir un pli ou la fenêtre d'une étiquette et aller jusqu'aux bords, comme
  // une image de fond ou de couverture : seul ce qui se lit est signalé (SPECS § 2.2).
  crossesFold(): boolean {
    return false;
  }

  crossesWindow(): boolean {
    return false;
  }

  leavesSafeArea(): boolean {
    return false;
  }

  natureValues(): NatureValues {
    return {
      type: 'image',
      visualFile: this.visualFile,
      darkened: this._darkened,
    };
  }

  // Une image n'écrit rien.
  printedLines(): TextLine[] {
    return [];
  }
}

// Un texte libre, que l'utilisateur écrit lui-même ; un retour à la ligne le fait passer à la
// ligne suivante, comme le titre imprimé.
export class Text extends Element {
  private _content: string;

  constructor(placement: ElementPlacement, content: string) {
    super(placement);
    this._content = content;
  }

  get content(): string {
    return this._content;
  }

  // Un texte vide ne s'imprimerait pas : il se supprime plutôt (contrainte de t_elements).
  changeContent(content: string): void {
    if (content === '' || content.length > TEXT_MAX_LENGTH) {
      throw new RangeError(
        `Texte vide ou trop long : ${content.length} caractères`,
      );
    }
    this._content = content;
  }

  natureValues(): NatureValues {
    return { type: 'text', content: this._content };
  }

  // Son contenu, ligne à ligne.
  printedLines(): TextLine[] {
    return linesOfText(this._content);
  }
}
