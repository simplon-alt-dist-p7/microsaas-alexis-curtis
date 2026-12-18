import type { Surface } from '../elements/element.js';
import type { ListeningSide } from '../tracks/listening-side.js';
import {
  STICKER_OUTLINES,
  type StickerOutline,
  type WindowShape,
} from './sticker-shape.js';

export type StickerValues = {
  side: ListeningSide;
  backgroundColor: string;
  windowShape: WindowShape;
};

// L'étiquette d'une face de la cassette (RG-21 à RG-24) : sa couleur de fond (#RRGGBB) et sa
// fenêtre. Ce qu'elle imprime, ce sont les éléments du projet posés sur son emplacement.
export class Sticker {
  readonly side: ListeningSide;
  private _backgroundColor: string;
  private _windowShape: WindowShape;

  constructor(values: StickerValues) {
    this.side = values.side;
    this._backgroundColor = values.backgroundColor;
    this._windowShape = values.windowShape;
  }

  get backgroundColor(): string {
    return this._backgroundColor;
  }

  get windowShape(): WindowShape {
    return this._windowShape;
  }

  // L'emplacement de ses éléments : label_a pour la face A, label_b pour la face B.
  get surface(): Surface {
    return this.side === 'A' ? 'label_a' : 'label_b';
  }

  // Ses cotes : celles du gabarit de sa fenêtre.
  outline(): StickerOutline {
    return STICKER_OUTLINES[this._windowShape];
  }

  // Sa couleur de fond et sa fenêtre ; une valeur absente garde la sienne. La couleur reste
  // propre à l'étiquette : la reprendre de la J-card la recopie, sans lien (RG-22).
  change(changes: {
    backgroundColor?: string;
    windowShape?: WindowShape;
  }): void {
    if (changes.backgroundColor !== undefined) {
      this._backgroundColor = changes.backgroundColor;
    }
    if (changes.windowShape !== undefined) {
      this._windowShape = changes.windowShape;
    }
  }
}
