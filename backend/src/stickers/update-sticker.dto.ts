import { IsIn, Matches, ValidateIf } from 'class-validator';
import { HEX_COLOR } from '../validation/hex-color.js';
import { isSent } from '../validation/is-sent.js';
import { WINDOW_SHAPES, type WindowShape } from './sticker-shape.js';

// Les réglages d'une étiquette, tous facultatifs (PATCH) : un réglage absent garde sa valeur.
export class UpdateStickerDto {
  // une couleur comme la base la garde ; « Même couleur que la J-card » envoie la couleur
  // primaire du projet
  @ValidateIf(isSent)
  @Matches(HEX_COLOR)
  backgroundColor?: string;

  @ValidateIf(isSent)
  @IsIn(WINDOW_SHAPES)
  windowShape?: WindowShape;
}
