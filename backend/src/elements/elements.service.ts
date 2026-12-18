import {
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common';
import { OUTDATED_VERSION_MESSAGE } from '../projects/project-version.js';
import { Project } from '../projects/project.js';
import { ProjectsRepository } from '../projects/projects.repository.js';
import { ProjectsService } from '../projects/projects.service.js';
import { UpdateElementDto } from './update-element.dto.js';

const NO_ELEMENT_MESSAGE = 'No element with this number';
const NO_RANK_MESSAGE = 'No element at this stack rank';

// Les éléments d'un projet (US-06). Chaque opération lit le projet de l'utilisateur (404, 403) à
// la version que le front a lue (412 sinon), applique la règle du domaine, puis enregistre.
@Injectable()
export class ElementsService {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectsRepository: ProjectsRepository,
  ) {}

  // Change le cadre d'un élément, puis son rang. Seuls les changements envoyés s'appliquent.
  async updateElement(
    userId: number,
    projectId: number,
    expectedVersion: Date,
    elementNumber: number,
    changes: UpdateElementDto,
  ): Promise<Project> {
    const project = await this.projectsService.findAtVersion(
      userId,
      projectId,
      expectedVersion,
    );
    this.checkElementExists(project, elementNumber);
    project.changeElementFrame(elementNumber, changes);
    if (changes.stackRank !== undefined) {
      if (changes.stackRank > project.elements.length) {
        throw new NotFoundException(NO_RANK_MESSAGE);
      }
      project.changeElementRank(elementNumber, changes.stackRank);
    }
    return this.save(project, expectedVersion);
  }

  // Supprime un élément ; ceux qui étaient devant lui descendent d'un rang.
  async removeElement(
    userId: number,
    projectId: number,
    expectedVersion: Date,
    elementNumber: number,
  ): Promise<Project> {
    const project = await this.projectsService.findAtVersion(
      userId,
      projectId,
      expectedVersion,
    );
    this.checkElementExists(project, elementNumber);
    project.removeElement(elementNumber);
    return this.save(project, expectedVersion);
  }

  // Le repository refait la vérification de version dans sa transaction : entre la lecture et
  // l'enregistrement, un autre appareil a pu enregistrer.
  private async save(
    project: Project,
    expectedVersion: Date,
  ): Promise<Project> {
    const savedProject = await this.projectsRepository.saveElements(
      project,
      expectedVersion,
    );
    if (savedProject === null) {
      throw new PreconditionFailedException(OUTDATED_VERSION_MESSAGE);
    }
    return savedProject;
  }

  // 404 si le projet n'a pas d'élément de ce numéro.
  private checkElementExists(project: Project, elementNumber: number): void {
    if (project.elementNumbered(elementNumber) === undefined) {
      throw new NotFoundException(NO_ELEMENT_MESSAGE);
    }
  }
}
