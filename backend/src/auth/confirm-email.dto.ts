import { IsString, Matches } from 'class-validator';

// Le jeton du lien de confirmation : 32 octets écrits en base64url, soit 43 caractères.
// Un jeton mal formé est refusé avant toute requête à la base.
export class ConfirmEmailDto {
  @IsString()
  @Matches(/^[\w-]{43}$/)
  token: string;
}
