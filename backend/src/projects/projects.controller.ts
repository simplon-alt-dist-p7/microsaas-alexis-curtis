import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateProjectDto } from './create-project.dto.js';
import { ListProjectsDto } from './list-projects.dto.js';
import {
  respondWithProject,
  toProjectListResponse,
  type ProjectListResponse,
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

  // Une page de mes projets, du plus récemment modifié au plus ancien, avec les effectifs
  // des filtres. Un filtre ou une page invalide est refusé (400) par le DTO.
  @Get()
  async list(
    @CurrentUserId() userId: number,
    @Query() query: ListProjectsDto,
  ): Promise<ProjectListResponse> {
    const list = await this.projectsService.list(
      userId,
      query.status,
      query.page,
    );
    return toProjectListResponse(list);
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
