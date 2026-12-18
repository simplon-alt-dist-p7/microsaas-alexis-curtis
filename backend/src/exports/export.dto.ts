import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
} from 'class-validator';
import { SURFACES, type Surface } from '../elements/element.js';
import {
  INTERFACE_LANGUAGES,
  type InterfaceLanguage,
} from '../users/interface-language.js';

// Les choix de l'étape 5 (SPECS § 2.3) : les pièces à exporter, chacune une fois, les repères à
// imprimer, et la langue des textes imprimés, celle de l'aperçu.
export class ExportDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsIn(SURFACES, { each: true })
  pieces: Surface[];

  @IsBoolean()
  cutMarks: boolean;

  @IsBoolean()
  foldMarks: boolean;

  @IsBoolean()
  controlMark: boolean;

  @IsIn(INTERFACE_LANGUAGES)
  language: InterfaceLanguage;
}
