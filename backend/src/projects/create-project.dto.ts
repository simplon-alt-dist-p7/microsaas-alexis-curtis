import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trimText } from '../validation/trim-text.js';
import { FORMAT_CODES } from './format.js';

// Le formulaire « Nouveau projet ». La longueur maximale est celle de t_projects.project_title.
export class CreateProjectDto {
  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @IsIn(FORMAT_CODES)
  formatCode: string;
}
