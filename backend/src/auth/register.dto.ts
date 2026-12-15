import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { normalizeEmail } from '../users/email-address.js';
import {
  INTERFACE_LANGUAGES,
  type InterfaceLanguage,
} from '../users/interface-language.js';
import { trimText } from '../validation/trim-text.js';

// 12 caractères au minimum (ARCHITECTURE § 5)
const PASSWORD_MIN_LENGTH = 12;

// Les champs du formulaire d'inscription. Les longueurs maximales sont celles des colonnes de t_users.
export class RegisterDto {
  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name: string;

  @Transform(({ value }: { value: unknown }) => normalizeEmail(value))
  @IsEmail()
  @MaxLength(250)
  email: string;

  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH)
  password: string;

  @IsIn(INTERFACE_LANGUAGES)
  interfaceLanguage: InterfaceLanguage;
}
