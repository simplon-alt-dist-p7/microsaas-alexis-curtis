import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { trimText } from '../validation/trim-text.js';
import {
  DISPLAYED_DATA,
  SURFACES,
  TEXT_MAX_LENGTH,
  type DisplayedData,
  type Surface,
} from './element.js';
import {
  MAX_MM,
  MAX_ROTATION_DEGREES,
  MM_DECIMALS,
  SMALLEST_SIZE_MM,
} from './frame-limits.js';

// Les trois natures d'élément (RG-27).
const ADDED_TYPES = ['linked_block', 'text', 'image'] as const;

// La longueur d'une référence de visuel, celle de t_elements.visual_file.
const VISUAL_FILE_MAX_LENGTH = 255;

// Un élément à poser : sa pièce, sa nature, ce qu'il affiche et son cadre. Un bloc lié dit
// quelle donnée du projet il affiche ; un texte, ce qu'il écrit ; une image, quel visuel elle
// montre, que le service vérifie.
export class AddElementDto {
  @IsIn(SURFACES)
  surface: Surface;

  @IsIn(ADDED_TYPES)
  type: (typeof ADDED_TYPES)[number];

  @ValidateIf((element: AddElementDto) => element.type === 'linked_block')
  @IsIn(DISPLAYED_DATA)
  displayedData?: DisplayedData;

  @ValidateIf((element: AddElementDto) => element.type === 'text')
  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(TEXT_MAX_LENGTH)
  content?: string;

  @ValidateIf((element: AddElementDto) => element.type === 'image')
  @IsString()
  @IsNotEmpty()
  @MaxLength(VISUAL_FILE_MAX_LENGTH)
  visualFile?: string;

  @IsNumber(MM_DECIMALS)
  @Min(0)
  @Max(MAX_MM)
  posXMm: number;

  @IsNumber(MM_DECIMALS)
  @Min(0)
  @Max(MAX_MM)
  posYMm: number;

  @IsNumber(MM_DECIMALS)
  @Min(SMALLEST_SIZE_MM)
  @Max(MAX_MM)
  widthMm: number;

  @IsNumber(MM_DECIMALS)
  @Min(SMALLEST_SIZE_MM)
  @Max(MAX_MM)
  heightMm: number;

  @IsNumber(MM_DECIMALS)
  @Min(0)
  @Max(MAX_ROTATION_DEGREES)
  rotationDegrees: number;
}
