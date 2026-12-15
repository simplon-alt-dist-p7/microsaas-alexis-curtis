import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';
import { trimText } from '../validation/trim-text.js';

// Un morceau saisi à la main (US-03). Les longueurs maximales sont celles des colonnes de t_tracks ;
// un champ refusé reçoit son propre message.
export class AddTrackDto {
  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  artist: string;

  // en secondes, entière ; une durée nulle est refusée
  @IsInt()
  @Min(1)
  durationSeconds: number;
}
