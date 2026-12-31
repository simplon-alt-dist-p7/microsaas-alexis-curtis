import { IsIn } from 'class-validator';
import { TEMPLATE_NAMES, type TemplateName } from './templates.js';

// Le modèle dont la J-card repart : l'un des trois de Curtis.
export class StartTemplateDto {
  @IsIn(TEMPLATE_NAMES)
  template: TemplateName;
}
