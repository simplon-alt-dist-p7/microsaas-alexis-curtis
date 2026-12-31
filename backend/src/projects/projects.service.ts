import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common';
import { type ProjectFilter } from './project-filter.js';
import { OUTDATED_VERSION_MESSAGE } from './project-version.js';
import { Project } from './project.js';
import { TEMPLATES, type TemplateName } from './templates.js';
import {
  ProjectsRepository,
  type ProjectCounts,
} from './projects.repository.js';
import { UpdateProjectDto } from './update-project.dto.js';

const TITLE_TAKEN_MESSAGE = 'A project with this title already exists';
const PANELS_IN_USE_MESSAGE =
  'Elements lie on the panels to remove: move or delete them first';

// 20 cartes par page : deux à trois écrans de « Mes projets » sur un téléphone.
const PROJECTS_PER_PAGE = 20;

// Une page de « Mes projets » : ses projets, les effectifs des filtres et le nombre de pages.
export type ProjectList = {
  projects: Project[];
  counts: ProjectCounts;
  page: number;
  pageCount: number;
};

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

  // Le projet de l'utilisateur (404, 403), s'il est encore à la version que le front a lue.
  // Sinon 412 : le front recharge le projet avant de rejouer la modification.
  async findAtVersion(
    userId: number,
    projectId: number,
    expectedVersion: Date,
  ): Promise<Project> {
    const project = await this.findOne(userId, projectId);
    if (project.modificationDate.getTime() !== expectedVersion.getTime()) {
      throw new PreconditionFailedException(OUTDATED_VERSION_MESSAGE);
    }
    return project;
  }

  // Change les réglages de la J-card que le front envoie : les textes imprimés, les options des
  // listes, la palette, le jeu typographique et la forme (US-06). Un réglage absent garde sa
  // valeur. 409 si un volet à retirer porte des éléments : rien n'est enregistré.
  async update(
    userId: number,
    projectId: number,
    expectedVersion: Date,
    changes: UpdateProjectDto,
  ): Promise<Project> {
    const project = await this.findAtVersion(
      userId,
      projectId,
      expectedVersion,
    );
    project.changePrintedTexts(changes);
    project.changeTracklistOptions(changes);
    project.changePalette(changes);
    project.changeTypeSet(changes);
    if (
      changes.panelCount !== undefined &&
      !project.canHavePanelCount(changes.panelCount)
    ) {
      throw new ConflictException(PANELS_IN_USE_MESSAGE);
    }
    project.changeShape(changes);
    const savedProject = await this.projectsRepository.saveJcard(
      project,
      expectedVersion,
    );
    // entre la lecture et l'enregistrement, un autre appareil a pu enregistrer
    if (savedProject === null) {
      throw new PreconditionFailedException(OUTDATED_VERSION_MESSAGE);
    }
    return savedProject;
  }

  // Repart d'un modèle (SPECS § 2.2) : la J-card reprend sa palette, son jeu typographique et ses
  // blocs de départ, d'un seul tenant. 412 pour une version dépassée.
  async startFromTemplate(
    userId: number,
    projectId: number,
    expectedVersion: Date,
    templateName: TemplateName,
  ): Promise<Project> {
    const project = await this.findAtVersion(
      userId,
      projectId,
      expectedVersion,
    );
    project.startFromTemplate(TEMPLATES[templateName]);
    const savedProject = await this.projectsRepository.saveTemplateStart(
      project,
      expectedVersion,
    );
    // entre la lecture et l'enregistrement, un autre appareil a pu enregistrer
    if (savedProject === null) {
      throw new PreconditionFailedException(OUTDATED_VERSION_MESSAGE);
    }
    return savedProject;
  }

  // Une page des projets de l'utilisateur, filtrée. Une page au-delà de la dernière est vide.
  async list(
    userId: number,
    filter: ProjectFilter,
    page: number,
  ): Promise<ProjectList> {
    const { projects, counts } =
      await this.projectsRepository.findProjectsByUser(
        userId,
        filter,
        page,
        PROJECTS_PER_PAGE,
      );
    // une liste vide a tout de même sa première page
    const pageCount = Math.max(
      1,
      Math.ceil(counts[filter] / PROJECTS_PER_PAGE),
    );
    return { projects, counts, page, pageCount };
  }
}
