import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { readIfMatch } from '../projects/project-version.js';
import { ExportDto, LayoutDto } from './export.dto.js';
import { ExportsService, type ExportResponse } from './exports.service.js';
import type { Layout } from './imposition.js';

// Les exports d'un projet, chacun demandant une session.
@Controller('projects/:projectId/exports')
@UseGuards(SessionGuard)
export class ExportsController {
  constructor(private readonly exportsService: ExportsService) {}

  // 200 : la mise en page des pièces choisies, calculée sans rien enregistrer, que l'étape 5
  // redemande à chaque choix
  @Post('layout')
  @HttpCode(HttpStatus.OK)
  async layout(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() options: LayoutDto,
  ): Promise<Layout> {
    return this.exportsService.layout(userId, projectId, options);
  }

  // 201 : l'export est enregistré, et son PDF se lit par le lien rendu. La route demande la
  // version du projet que le front a lue (If-Match). Composer un PDF occupe le serveur : ses
  // essais sont limités, comme ceux des routes du compte (ThrottlerGuard, réglé dans AppModule).
  @Post()
  @UseGuards(ThrottlerGuard)
  async create(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() options: ExportDto,
  ): Promise<ExportResponse> {
    return this.exportsService.export(
      userId,
      projectId,
      readIfMatch(ifMatch),
      options,
    );
  }
}
