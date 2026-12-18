import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { SURFACES, type Surface } from '../elements/element.js';
import {
  INTERFACE_LANGUAGES,
  type InterfaceLanguage,
} from '../users/interface-language.js';
import {
  JCARD_SUPPORTS,
  MAX_COPIES,
  STICKER_SUPPORTS,
  VERSO_METHODS,
  type JcardSupport,
  type StickerSupport,
  type VersoMethod,
} from './imposition.js';

// Une pièce à exporter et son nombre d'exemplaires.
export class ExportPieceDto {
  @IsIn(SURFACES)
  piece: Surface;

  @IsInt()
  @Min(1)
  @Max(MAX_COPIES)
  copies: number;
}

// Les choix de la mise en page (SPECS § 2.4) : les pièces, chacune une fois avec son nombre
// d'exemplaires, le support de chaque pièce et la manière d'obtenir le verso.
export class LayoutDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique((each: ExportPieceDto) => each.piece)
  @ValidateNested({ each: true })
  @Type(() => ExportPieceDto)
  pieces: ExportPieceDto[];

  @IsIn(JCARD_SUPPORTS)
  jcardSupport: JcardSupport;

  @IsIn(STICKER_SUPPORTS)
  stickerSupport: StickerSupport;

  // serrer les pièces sur un support commun : sans effet entre deux supports différents
  @IsBoolean()
  shareSheets: boolean;

  @IsIn(VERSO_METHODS)
  verso: VersoMethod;
}

// Tous les choix de l'étape 5 (SPECS § 2.3) : la mise en page, les repères à imprimer, et la
// langue des textes imprimés, celle de l'aperçu.
export class ExportDto extends LayoutDto {
  @IsBoolean()
  cutMarks: boolean;

  @IsBoolean()
  foldMarks: boolean;

  @IsBoolean()
  controlMark: boolean;

  @IsIn(INTERFACE_LANGUAGES)
  language: InterfaceLanguage;
}
