import {
  Body,
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpStatus,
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
import { AddTrackDto } from './add-track.dto.js';
import { TracksService } from './tracks.service.js';
import { UpdateTrackDto } from './update-track.dto.js';

// La liste des titres d'un projet. Un morceau se désigne par sa position, comme dans le
// domaine ; chaque route demande une session, et chaque écriture la version du projet que le
// front a lue (en-tête If-Match). Toutes renvoient le projet à jour, avec sa nouvelle version
// (en-tête ETag). passthrough : Nest garde la main sur la réponse, la route n'y ajoute que l'en-tête.
@Controller('projects/:projectId/tracks')
@UseGuards(SessionGuard)
export class TracksController {
  constructor(private readonly tracksService: TracksService) {}

  // 201 : un morceau est créé en fin de liste
  @Post()
  async add(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() track: AddTrackDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ProjectResponse> {
    const project = await this.tracksService.addTrack(
      userId,
      projectId,
      readIfMatch(ifMatch),
      track,
    );
    return respondWithProject(response, project);
  }

  // 200 : rien n'est créé, les faces de la liste sont recalculées
  @Post('distribution')
  @HttpCode(HttpStatus.OK)
  async distribute(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Headers('if-match') ifMatch: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ProjectResponse> {
    const project = await this.tracksService.distributeTracks(
      userId,
      projectId,
      readIfMatch(ifMatch),
    );
    return respondWithProject(response, project);
  }

  @Patch(':position')
  async update(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('position', ParseIntPipe) position: number,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() changes: UpdateTrackDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ProjectResponse> {
    const project = await this.tracksService.updateTrack(
      userId,
      projectId,
      readIfMatch(ifMatch),
      position,
      changes,
    );
    return respondWithProject(response, project);
  }

  // 200 avec le projet à jour, pour que le front affiche la liste renumérotée
  @Delete(':position')
  async remove(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('position', ParseIntPipe) position: number,
    @Headers('if-match') ifMatch: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ProjectResponse> {
    const project = await this.tracksService.removeTrack(
      userId,
      projectId,
      readIfMatch(ifMatch),
      position,
    );
    return respondWithProject(response, project);
  }
}
