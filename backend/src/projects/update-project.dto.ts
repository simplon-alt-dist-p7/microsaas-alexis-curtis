import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { trimText } from '../validation/trim-text.js';
import {
  FLAP_TYPES,
  INSERT_TYPES,
  PANEL_COUNTS,
  type FlapType,
  type InsertType,
  type PanelCount,
} from './jcard-shape.js';

// La longueur maximale des mentions : celle d'un texte libre (t_elements.text_content).
const NOTES_MAX_LENGTH = 500;

// Un réglage n'est vérifié que s'il est envoyé. @IsOptional laisserait aussi passer null, qui
// n'est pas une absence : avec cette condition, null est vérifié, donc refusé.
function isSent(_changes: UpdateProjectDto, value: unknown): boolean {
  return value !== undefined;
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

  // la forme de la J-card : seules les valeurs que la base accepte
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
