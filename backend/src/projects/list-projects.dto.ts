import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { PROJECT_FILTERS, type ProjectFilter } from './project-filter.js';

// Les paramètres de GET /projects. Sans eux : la première page de tous les projets.
export class ListProjectsDto {
  @IsOptional()
  @IsIn(PROJECT_FILTERS)
  status: ProjectFilter = 'all';

  // Un paramètre d'adresse arrive en texte : « 2 » devient le nombre 2, « deux » est refusé.
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;
}
