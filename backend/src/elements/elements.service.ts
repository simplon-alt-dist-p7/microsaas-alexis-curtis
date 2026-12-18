import {
  BadRequestException,
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common';
import { OUTDATED_VERSION_MESSAGE } from '../projects/project-version.js';
import { Project } from '../projects/project.js';
import { ProjectsRepository } from '../projects/projects.repository.js';
import { ProjectsService } from '../projects/projects.service.js';
import { AddElementDto } from './add-element.dto.js';
import { UpdateElementDto } from './update-element.dto.js';

const NO_ELEMENT_MESSAGE = 'No element with this number';
const NO_RANK_MESSAGE = 'No element at this stack rank';
const NOT_A_TEXT_MESSAGE =
  'Only a text has a content: a linked block follows the project';
const INCOMPLETE_ELEMENT_MESSAGE =
  'A linked block needs its data, a text its content';

// Les éléments d'un projet (US-06). Chaque opération lit le projet de l'utilisateur (404, 403) à
// la version que le front a lue (412 sinon), applique la règle du domaine, puis enregistre.
@Injectable()
export class ElementsService {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectsRepository: ProjectsRepository,
  ) {}

  // Pose un texte ou un bloc lié au-dessus des autres éléments.
  async addElement(
    userId: number,
    projectId: number,
    expectedVersion: Date,
    element: AddElementDto,
  ): Promise<Project> {
    const project = await this.projectsService.findAtVersion(
      userId,
      projectId,
      expectedVersion,
    );
    const frame = {
      posXMm: element.posXMm,
      posYMm: element.posYMm,
      widthMm: element.widthMm,
      heightMm: element.heightMm,
      rotationDegrees: element.rotationDegrees,
    };
    if (element.type === 'text' && element.content !== undefined) {
      project.addText(element.surface, frame, element.content);
    } else if (
      element.type === 'linked_block' &&
      element.displayedData !== undefined
    ) {
      project.addLinkedBlock(element.surface, frame, element.displayedData);
    } else {
      // déjà refusé par le DTO : TypeScript, lui, ne le sait pas
      throw new BadRequestException(INCOMPLETE_ELEMENT_MESSAGE);
    }
    return this.save(project, expectedVersion);
  }

  // Change le cadre d'un élément, son contenu s'il est un texte, puis son rang. Seuls les
  // changements envoyés s'appliquent.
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
    if (changes.content !== undefined) {
      if (!project.hasText(elementNumber)) {
        throw new BadRequestException(NOT_A_TEXT_MESSAGE);
      }
      project.changeTextContent(elementNumber, changes.content);
    }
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
