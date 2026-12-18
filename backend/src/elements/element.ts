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

// Ce qui distingue chaque nature d'élément : sa nature, et ce qu'elle affiche.
export type NatureValues = {
  type: 'linked_block';
  displayedData: DisplayedData;
};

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
