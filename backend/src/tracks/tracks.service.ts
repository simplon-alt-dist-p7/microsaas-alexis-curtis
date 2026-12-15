import { Injectable, NotFoundException } from '@nestjs/common';
import { Project } from '../projects/project.js';
import { ProjectsRepository } from '../projects/projects.repository.js';
import { ProjectsService } from '../projects/projects.service.js';
import { AddTrackDto } from './add-track.dto.js';
import { Track } from './track.js';
import { UpdateTrackDto } from './update-track.dto.js';

const NO_TRACK_MESSAGE = 'No track at this position';

// La liste des titres d'un projet (US-03, US-05). Chaque opération lit le projet de
// l'utilisateur (404, 403), applique la règle du domaine, puis enregistre la liste.
@Injectable()
export class TracksService {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectsRepository: ProjectsRepository,
  ) {}

  // Ajoute un morceau en fin de liste, sur la face que lui donne la répartition.
  async addTrack(
    userId: number,
    projectId: number,
    track: AddTrackDto,
  ): Promise<Project> {
    const project = await this.projectsService.findOne(userId, projectId);
    project.addTrack(track);
    return this.projectsRepository.saveTracks(project);
  }

  // Modifie un morceau : ses champs, puis sa face, puis sa place. Seuls les changements
  // envoyés s'appliquent ; un champ absent garde sa valeur.
  async updateTrack(
    userId: number,
    projectId: number,
    position: number,
    changes: UpdateTrackDto,
  ): Promise<Project> {
    const project = await this.projectsService.findOne(userId, projectId);
    const track = this.existingTrack(project, position);
    const hasDetailChanges =
      changes.title !== undefined ||
      changes.artist !== undefined ||
      changes.durationSeconds !== undefined;
    if (hasDetailChanges) {
      project.updateTrack(position, {
        title: changes.title ?? track.title,
        artist: changes.artist ?? track.artist,
        durationSeconds: changes.durationSeconds ?? track.durationSeconds,
      });
    }
    if (changes.listeningSide !== undefined) {
      project.changeTrackSide(position, changes.listeningSide);
    }
    // la place change en dernier : les changements précédents visent la position d'origine
    if (changes.position !== undefined) {
      this.existingTrack(project, changes.position);
      project.moveTrack(position, changes.position);
    }
    return this.projectsRepository.saveTracks(project);
  }

  // Supprime un morceau ; les suivants remontent d'une place.
  async removeTrack(
    userId: number,
    projectId: number,
    position: number,
  ): Promise<Project> {
    const project = await this.projectsService.findOne(userId, projectId);
    this.existingTrack(project, position);
    project.removeTrack(position);
    return this.projectsRepository.saveTracks(project);
  }

  // Répartit toute la liste sur les deux faces, en repartant de zéro.
  async distributeTracks(userId: number, projectId: number): Promise<Project> {
    const project = await this.projectsService.findOne(userId, projectId);
    project.distributeTracks();
    return this.projectsRepository.saveTracks(project);
  }

  // Le morceau de cette position ; 404 s'il n'y en a pas.
  private existingTrack(project: Project, position: number): Track {
    const track = project.trackAt(position);
    if (track === undefined) {
      throw new NotFoundException(NO_TRACK_MESSAGE);
    }
    return track;
  }
}
