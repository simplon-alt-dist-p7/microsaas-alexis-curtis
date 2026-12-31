import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { isSent } from '../validation/is-sent.js';
import { trimText } from '../validation/trim-text.js';
import {
  FLAP_TYPES,
  INSERT_TYPES,
  PANEL_COUNTS,
  type FlapType,
  type InsertType,
  type PanelCount,
} from './jcard-shape.js';
import { TYPE_SETS, type TypeSet } from './type-set.js';

// La longueur maximale des mentions : celle d'un texte libre (t_elements.text_content).
const NOTES_MAX_LENGTH = 500;

// Une couleur comme la base la garde : #RRGGBB, en majuscules (t_projects_primary_color_ck…).
const HEX_COLOR = /^#[0-9A-F]{6}$/;

// La palette, ses trois couleurs ensemble : un fond ne va pas sans le texte et l'accent qui s'y
// lisent.
export class PaletteDto {
  @Matches(HEX_COLOR)
  primary: string;

  @Matches(HEX_COLOR)
  secondary: string;

  @Matches(HEX_COLOR)
  accent: string;
}

// Les réglages de la J-card, tous facultatifs (PATCH) : un réglage absent garde sa valeur.
// Pour les mentions seules, null a un sens : il les efface.
export class UpdateProjectDto {
  // le titre imprimé, 100 caractères au plus comme t_projects.jcard_title ; un retour à la
  // ligne l'imprime sur deux lignes
  @ValidateIf(isSent)
  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  jcardTitle?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsString()
  @MaxLength(NOTES_MAX_LENGTH)
  jcardNotes?: string | null;

  @ValidateIf(isSent)
  @ValidateNested()
  @Type(() => PaletteDto)
  colors?: PaletteDto;

  // le jeu typographique et la forme de la J-card : seules les valeurs que la base accepte
  @ValidateIf(isSent)
  @IsIn(TYPE_SETS)
  typeSet?: TypeSet;

  @ValidateIf(isSent)
  @IsIn(INSERT_TYPES)
  insertType?: InsertType;

  @ValidateIf(isSent)
  @IsIn(FLAP_TYPES)
  flapType?: FlapType;

  @ValidateIf(isSent)
  @IsIn(PANEL_COUNTS)
  panelCount?: PanelCount;

  @ValidateIf(isSent)
  @IsBoolean()
  numberedTracklist?: boolean;

  @ValidateIf(isSent)
  @IsBoolean()
  showDurations?: boolean;
}
