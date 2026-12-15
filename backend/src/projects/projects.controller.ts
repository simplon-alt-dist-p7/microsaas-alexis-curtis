import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateProjectDto } from './create-project.dto.js';
import {
  respondWithProject,
  type ProjectResponse,
} from './project-response.js';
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

  // Le projet, avec sa version dans l'en-tête ETag, que le front renverra pour écrire.
  // ParseIntPipe : un identifiant qui n'est pas un nombre est refusé (400) avant le service.
  @Get(':id')
  async findOne(
    @CurrentUserId() userId: number,
    @Param('id', ParseIntPipe) projectId: number,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ProjectResponse> {
    const project = await this.projectsService.findOne(userId, projectId);
    return respondWithProject(response, project);
  }
}
