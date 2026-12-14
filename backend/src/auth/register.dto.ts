import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  INTERFACE_LANGUAGES,
  type InterfaceLanguage,
} from '../users/interface-language.js';

// 12 caractères au minimum (ARCHITECTURE § 5)
const PASSWORD_MIN_LENGTH = 12;

// Les champs du formulaire d'inscription. Les longueurs maximales sont celles des colonnes de t_users.
export class RegisterDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name: string;

  // rangée en minuscules : une même adresse, quelle que soit sa casse, ne fait qu'un compte
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(250)
  email: string;

  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  password: string;

  @IsIn(INTERFACE_LANGUAGES)
  interfaceLanguage: InterfaceLanguage;
}
