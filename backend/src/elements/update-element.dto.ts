import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { isSent } from '../validation/is-sent.js';
import { trimText } from '../validation/trim-text.js';
import { TEXT_MAX_LENGTH } from './element.js';
import {
  MAX_MM,
  MAX_ROTATION_DEGREES,
  MM_DECIMALS,
  SMALLEST_SIZE_MM,
} from './frame-limits.js';

// Les changements d'un élément, tous facultatifs (PATCH) : son cadre en millimètres, sa rotation,
// son rang d'empilement, le contenu d'un texte et l'assombrissement d'une image. Un champ absent garde sa valeur ; la base
// reste le dernier rempart.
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

  // le contenu d'un texte libre ; le service refuse d'en donner un à un bloc lié
  @ValidateIf(isSent)
  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(TEXT_MAX_LENGTH)
  content?: string;

  // assombrir une image ; le service refuse de le faire pour une autre nature
  @ValidateIf(isSent)
  @IsBoolean()
  darkened?: boolean;
}
