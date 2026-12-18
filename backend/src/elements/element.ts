import {
  foldsMm,
  HUB_HOLE_RADIUS_MM,
  hubHoles,
  JCARD_WIDTH_MM,
  type HubHole,
} from '../projects/jcard-shape.js';
import type { Project } from '../projects/project.js';
import { visualDetailsOf } from '../visuals/visual-file.js';

// Le contenu se tient à 3 mm des traits de coupe, des plis et du bord des trous (SPECS § 2.1).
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

// Une boîte alignée sur les bords de la J-card, en millimètres.
type Box = { left: number; right: number; top: number; bottom: number };

// La distance du centre d'un trou au point le plus proche d'une boîte ; 0 s'il est dedans.
function distanceToBoxMm(hole: HubHole, box: Box): number {
  const dx = Math.max(box.left - hole.centerXMm, 0, hole.centerXMm - box.right);
  const dy = Math.max(box.top - hole.centerYMm, 0, hole.centerYMm - box.bottom);
  return Math.hypot(dx, dy);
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

  // Un élément de la J-card qui s'approche à moins de 3 mm d'un bord, d'un pli ou d'un trou risque
  // d'être coupé ou plié à l'impression (SPECS § 2.1).
  leavesSafeArea(project: Project): boolean {
    if (!this.isOnJcard()) {
      return false;
    }
    const box = this.printedBoxMm();
    const panels = project.panels();
    const lastPanel = panels[panels.length - 1];
    const lengthMm = lastPanel.topMm + lastPanel.lengthMm;
    const nearEdge =
      box.left < SAFE_MARGIN_MM ||
      box.right > JCARD_WIDTH_MM - SAFE_MARGIN_MM ||
      box.top < SAFE_MARGIN_MM ||
      box.bottom > lengthMm - SAFE_MARGIN_MM;
    const nearFold = foldsMm(panels).some(
      (foldMm) =>
        foldMm > box.top - SAFE_MARGIN_MM &&
        foldMm < box.bottom + SAFE_MARGIN_MM,
    );
    const nearHole = hubHoles(panels).some(
      (hole) =>
        distanceToBoxMm(hole, box) < HUB_HOLE_RADIUS_MM + SAFE_MARGIN_MM,
    );
    return nearEdge || nearFold || nearHole;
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

  // Une image peut franchir un pli et aller jusqu'aux bords, comme une image de fond ou de
  // couverture : seul ce qui se lit est signalé (SPECS § 2.2).
  crossesFold(): boolean {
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
}
