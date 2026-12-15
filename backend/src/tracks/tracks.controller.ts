import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import {
  toProjectResponse,
  type ProjectResponse,
} from '../projects/project-response.js';
import { AddTrackDto } from './add-track.dto.js';
import { TracksService } from './tracks.service.js';
import { UpdateTrackDto } from './update-track.dto.js';

// La liste des titres d'un projet. Un morceau se désigne par sa position, comme dans le
// domaine ; chaque route demande une session et renvoie le projet à jour.
@Controller('projects/:projectId/tracks')
@UseGuards(SessionGuard)
export class TracksController {
  constructor(private readonly tracksService: TracksService) {}

  // 201 : un morceau est créé en fin de liste
  @Post()
  async add(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() track: AddTrackDto,
  ): Promise<ProjectResponse> {
    const project = await this.tracksService.addTrack(userId, projectId, track);
    return toProjectResponse(project);
  }

  // 200 : rien n'est créé, les faces de la liste sont recalculées
  @Post('distribution')
  @HttpCode(HttpStatus.OK)
  async distribute(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
  ): Promise<ProjectResponse> {
    const project = await this.tracksService.distributeTracks(
      userId,
      projectId,
    );
    return toProjectResponse(project);
  }

  @Patch(':position')
  async update(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('position', ParseIntPipe) position: number,
    @Body() changes: UpdateTrackDto,
  ): Promise<ProjectResponse> {
    const project = await this.tracksService.updateTrack(
      userId,
      projectId,
      position,
      changes,
    );
    return toProjectResponse(project);
  }

  // 200 avec le projet à jour, pour que le front affiche la liste renumérotée
  @Delete(':position')
  async remove(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('position', ParseIntPipe) position: number,
  ): Promise<ProjectResponse> {
    const project = await this.tracksService.removeTrack(
      userId,
      projectId,
      position,
    );
    return toProjectResponse(project);
  }
}
