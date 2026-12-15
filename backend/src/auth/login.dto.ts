import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { normalizeEmail } from '../users/email-address.js';

// Les champs du formulaire de connexion. Le mot de passe n'a pas de règle de longueur ici :
// un refus de format révélerait les règles, il n'a qu'à être vérifié.
export class LoginDto {
  @Transform(({ value }: { value: unknown }) => normalizeEmail(value))
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
