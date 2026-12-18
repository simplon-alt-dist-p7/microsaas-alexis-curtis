import {
  Injectable,
  NotFoundException,
  PreconditionFailedException,
} from '@nestjs/common';
import { OUTDATED_VERSION_MESSAGE } from '../projects/project-version.js';
import { Project } from '../projects/project.js';
import { ProjectsRepository } from '../projects/projects.repository.js';
import { ProjectsService } from '../projects/projects.service.js';
import { isListeningSide } from '../tracks/listening-side.js';
import { UpdateStickerDto } from './update-sticker.dto.js';

const NO_STICKER_MESSAGE = 'No sticker on this side';

// Les étiquettes d'un projet (US-09). Chaque opération lit le projet de l'utilisateur (404, 403) à
// la version que le front a lue (412 sinon), applique la règle du domaine, puis enregistre.
@Injectable()
export class StickersService {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectsRepository: ProjectsRepository,
  ) {}

  // Change la couleur de fond et la fenêtre de l'étiquette d'une face, A ou B (404 sinon). Seuls
  // les changements envoyés s'appliquent.
  async updateSticker(
    userId: number,
    projectId: number,
    expectedVersion: Date,
    side: string,
    changes: UpdateStickerDto,
  ): Promise<Project> {
    const project = await this.projectsService.findAtVersion(
      userId,
      projectId,
      expectedVersion,
    );
    if (!isListeningSide(side)) {
      throw new NotFoundException(NO_STICKER_MESSAGE);
    }
    project.changeSticker(side, changes);
    // entre la lecture et l'enregistrement, un autre appareil a pu enregistrer
    const savedProject = await this.projectsRepository.saveStickers(
      project,
      expectedVersion,
    );
    if (savedProject === null) {
      throw new PreconditionFailedException(OUTDATED_VERSION_MESSAGE);
    }
    return savedProject;
  }
}
