import {
  Body,
  Controller,
  Delete,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import {
  respondWithProject,
  type ProjectResponse,
} from '../projects/project-response.js';
import { readIfMatch } from '../projects/project-version.js';
import { AddElementDto } from './add-element.dto.js';
import { ElementsService } from './elements.service.js';
import { UpdateElementDto } from './update-element.dto.js';

// Les éléments d'un projet. Un élément se désigne par son numéro, stable d'une modification à
// l'autre ; chaque route demande une session, et chaque écriture la version du projet que le
// front a lue (If-Match). Toutes renvoient le projet à jour, avec sa nouvelle version (ETag).
@Controller('projects/:projectId/elements')
@UseGuards(SessionGuard)
export class ElementsController {
  constructor(private readonly elementsService: ElementsService) {}

  // 201 : l'élément est posé au-dessus des autres
  @Post()
  async add(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() element: AddElementDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ProjectResponse> {
    const project = await this.elementsService.addElement(
      userId,
      projectId,
      readIfMatch(ifMatch),
      element,
    );
    return respondWithProject(response, project);
  }

  @Patch(':number')
  async update(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('number', ParseIntPipe) elementNumber: number,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() changes: UpdateElementDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ProjectResponse> {
    const project = await this.elementsService.updateElement(
      userId,
      projectId,
      readIfMatch(ifMatch),
      elementNumber,
      changes,
    );
    return respondWithProject(response, project);
  }

  // 200 avec le projet à jour, pour que le front affiche la pile renumérotée
  @Delete(':number')
  async remove(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('number', ParseIntPipe) elementNumber: number,
    @Headers('if-match') ifMatch: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ProjectResponse> {
    const project = await this.elementsService.removeElement(
      userId,
      projectId,
      readIfMatch(ifMatch),
      elementNumber,
    );
    return respondWithProject(response, project);
  }
}
