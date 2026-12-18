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
  // sa position ne change que par moveTo, qui la garde dans l'emplacement
  private _posXMm: number;
  private _posYMm: number;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly rotationDegrees: number;
  readonly stackRank: number;

  constructor(placement: ElementPlacement) {
    this.number = placement.number;
    this.surface = placement.surface;
    this._posXMm = placement.posXMm;
    this._posYMm = placement.posYMm;
    this.widthMm = placement.widthMm;
    this.heightMm = placement.heightMm;
    this.rotationDegrees = placement.rotationDegrees;
    this.stackRank = placement.stackRank;
  }

  get posXMm(): number {
    return this._posXMm;
  }

  get posYMm(): number {
    return this._posYMm;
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
