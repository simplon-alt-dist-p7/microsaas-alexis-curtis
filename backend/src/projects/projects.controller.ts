import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateProjectDto } from './create-project.dto.js';
import { toProjectResponse, type ProjectResponse } from './project-response.js';
import { ProjectsService } from './projects.service.js';

// Les projets de l'utilisateur connecté : chaque route demande une session (401 sinon).
@Controller('projects')
@UseGuards(SessionGuard)
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // 201 avec l'identifiant du projet créé
  @Post()
  async create(
    @CurrentUserId() userId: number,
    @Body() creation: CreateProjectDto,
  ): Promise<{ id: number }> {
    const id = await this.projectsService.create(
      userId,
      creation.title,
      creation.formatCode,
    );
    return { id };
  }

  // ParseIntPipe : un identifiant qui n'est pas un nombre est refusé (400) avant le service.
  @Get(':id')
  async findOne(
    @CurrentUserId() userId: number,
    @Param('id', ParseIntPipe) projectId: number,
  ): Promise<ProjectResponse> {
    const project = await this.projectsService.findOne(userId, projectId);
    return toProjectResponse(project);
  }
}
