import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Project } from './project.js';
import { ProjectsRepository } from './projects.repository.js';

const TITLE_TAKEN_MESSAGE = 'A project with this title already exists';

@Injectable()
export class ProjectsService {
  constructor(private readonly projectsRepository: ProjectsRepository) {}

  // Crée un projet pour son propriétaire et renvoie son identifiant ;
  // 409 s'il a déjà un projet de ce titre.
  async create(
    ownerId: number,
    title: string,
    formatCode: string,
  ): Promise<number> {
    const projectId = await this.projectsRepository.createProject({
      ownerId,
      title,
      formatCode,
      creationDate: new Date(),
    });
    if (projectId === null) {
      throw new ConflictException(TITLE_TAKEN_MESSAGE);
    }
    return projectId;
  }

  // Le projet demandé : 404 s'il n'existe pas, 403 s'il appartient à un autre utilisateur.
  async findOne(userId: number, projectId: number): Promise<Project> {
    const project = await this.projectsRepository.findProject(projectId);
    if (project === null) {
      throw new NotFoundException();
    }
    if (!project.belongsTo(userId)) {
      throw new ForbiddenException();
    }
    return project;
  }
}
