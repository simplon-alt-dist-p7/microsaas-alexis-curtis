import { IsInt, IsNumber, Max, Min, ValidateIf } from 'class-validator';
import { isSent } from '../validation/is-sent.js';

// Les cotes se gardent au centième de millimètre, 9 999,99 au plus (numeric(6,2)).
const MM_DECIMALS = { maxDecimalPlaces: 2 };
const MAX_MM = 9999.99;
const SMALLEST_SIZE_MM = 0.01;
// Un angle s'écrit d'une seule façon, entre 0 et 360° (numeric(5,2)).
const MAX_ROTATION_DEGREES = 359.99;

// Les changements d'un élément, tous facultatifs (PATCH) : son cadre en millimètres, sa rotation
// et son rang d'empilement. Un champ absent garde sa valeur ; la base reste le dernier rempart.
export class UpdateElementDto {
  @ValidateIf(isSent)
  @IsNumber(MM_DECIMALS)
  @Min(0)
  @Max(MAX_MM)
  posXMm?: number;

  @ValidateIf(isSent)
  @IsNumber(MM_DECIMALS)
  @Min(0)
  @Max(MAX_MM)
  posYMm?: number;

  @ValidateIf(isSent)
  @IsNumber(MM_DECIMALS)
  @Min(SMALLEST_SIZE_MM)
  @Max(MAX_MM)
  widthMm?: number;

  @ValidateIf(isSent)
  @IsNumber(MM_DECIMALS)
  @Min(SMALLEST_SIZE_MM)
  @Max(MAX_MM)
  heightMm?: number;

  @ValidateIf(isSent)
  @IsNumber(MM_DECIMALS)
  @Min(0)
  @Max(MAX_ROTATION_DEGREES)
  rotationDegrees?: number;

  // 1 tout au fond ; le service vérifie qu'il ne dépasse pas la pile
  @ValidateIf(isSent)
  @IsInt()
  @Min(1)
  stackRank?: number;
}
