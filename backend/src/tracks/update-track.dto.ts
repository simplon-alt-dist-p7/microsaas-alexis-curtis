import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { trimText } from '../validation/trim-text.js';
import { LISTENING_SIDES, type ListeningSide } from './listening-side.js';

// Les changements d'un morceau, tous facultatifs (PATCH) : ses champs, sa face, sa place.
// Un champ absent garde sa valeur ; un champ envoyé suit les règles de la saisie.
export class UpdateTrackDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  artist?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  durationSeconds?: number;

  @IsOptional()
  @IsIn(LISTENING_SIDES)
  listeningSide?: ListeningSide;

  // la nouvelle place du morceau dans la liste
  @IsOptional()
  @IsInt()
  @Min(1)
  position?: number;
}
