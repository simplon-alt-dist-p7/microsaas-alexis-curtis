import { ListeningSide } from '../tracks/listening-side.js';
import { Track } from '../tracks/track.js';
import { Format } from './format.js';

// Ce que l'utilisateur saisit pour un morceau.
export type TrackDetails = {
  title: string;
  artist: string;
  durationSeconds: number;
};

// Les valeurs d'un projet, nommées : id et ownerId, deux nombres côte à côte,
// ne peuvent pas être inversés par erreur.
export type ProjectValues = {
  id: number;
  ownerId: number;
  title: string;
  format: Format;
  // les morceaux dans l'ordre de la liste
  tracks: Track[];
};

// Un projet de mixtape. Lui seul modifie sa liste des titres, et il en garde les règles :
// des positions 1, 2, 3… sans trou, et une face d'écoute pour chaque morceau.
export class Project {
  readonly id: number;
  readonly ownerId: number;
  readonly title: string;
  readonly format: Format;
  private _tracks: Track[];

  constructor(values: ProjectValues) {
    this.id = values.id;
    this.ownerId = values.ownerId;
    this.title = values.title;
    this.format = values.format;
    // une copie, pour que le tableau reçu ne soit pas partagé avec l'appelant
    this._tracks = [...values.tracks];
  }

  // Seul son propriétaire lit ou modifie un projet ; le service répond 403 aux autres.
  belongsTo(userId: number): boolean {
    return this.ownerId === userId;
  }

  // La liste en lecture seule : elle ne change que par les méthodes du projet.
  get tracks(): readonly Track[] {
    return this._tracks;
  }

  // Le morceau se place en fin de liste, sur la face que lui donne la règle de répartition.
  addTrack(details: TrackDetails): void {
    const listeningSide = this.sideForNextTrack(details.durationSeconds);
    const track = new Track(
      this._tracks.length + 1,
      details.title,
      details.artist,
      details.durationSeconds,
      listeningSide,
    );
    this._tracks.push(track);
  }

  // Le morceau garde sa place et sa face.
  updateTrack(position: number, details: TrackDetails): void {
    const index = this.indexOf(position);
    const listeningSide = this._tracks[index].listeningSide;
    this._tracks[index] = new Track(
      position,
      details.title,
      details.artist,
      details.durationSeconds,
      listeningSide,
    );
  }

  removeTrack(position: number): void {
    this._tracks.splice(this.indexOf(position), 1);
    this.renumberTracks();
  }

  moveTrack(fromPosition: number, toPosition: number): void {
    const fromIndex = this.indexOf(fromPosition);
    // vérifiée avant de retirer le morceau : un refus laisse la liste intacte
    const toIndex = this.indexOf(toPosition);
    const [track] = this._tracks.splice(fromIndex, 1);
    this._tracks.splice(toIndex, 0, track);
    this.renumberTracks();
  }

  // Le choix de l'utilisateur est gardé : seule distributeTracks change ensuite la face d'un morceau.
  changeTrackSide(position: number, listeningSide: ListeningSide): void {
    const index = this.indexOf(position);
    this._tracks[index] = this._tracks[index].withListeningSide(listeningSide);
  }

  // Répartit toute la liste en repartant de zéro : les faces choisies à la main sont remplacées.
  // Cela revient à rajouter les morceaux un à un, dans l'ordre de la liste : chacun est placé
  // par la même règle qu'un morceau ajouté.
  distributeTracks(): void {
    const tracksToPlace = this._tracks;
    this._tracks = [];
    for (const track of tracksToPlace) {
      const listeningSide = this.sideForNextTrack(track.durationSeconds);
      this._tracks.push(track.withListeningSide(listeningSide));
    }
  }

  // La règle de répartition (US-05) : un morceau va sur la face A tant que la face B
  // est vide et qu'il tient encore sur la face A, sinon sur la face B. La liste garde ainsi
  // son ordre d'une face à l'autre, et la face A est remplie au plus près de sa capacité.
  private sideForNextTrack(durationSeconds: number): ListeningSide {
    // Le premier morceau ouvre toujours la face A, même s'il est plus long qu'elle :
    // une face A vide ressemblerait à une erreur, alors que sa jauge signale le dépassement.
    if (this._tracks.length === 0) {
      return 'A';
    }
    const sideBIsEmpty = this._tracks.every(
      (track) => track.listeningSide === 'A',
    );
    const fitsOnSideA =
      this.durationOfSide('A') + durationSeconds <=
      this.format.sideCapacitySeconds;
    if (sideBIsEmpty && fitsOnSideA) {
      return 'A';
    }
    return 'B';
  }

  private durationOfSide(listeningSide: ListeningSide): number {
    let durationSeconds = 0;
    for (const track of this._tracks) {
      if (track.listeningSide === listeningSide) {
        durationSeconds += track.durationSeconds;
      }
    }
    return durationSeconds;
  }

  // Sans ce contrôle, une position inconnue donnerait l'indice -1,
  // et splice(-1, 1) supprimerait le dernier morceau sans rien dire.
  private indexOf(position: number): number {
    const index = this._tracks.findIndex(
      (track) => track.position === position,
    );
    if (index === -1) {
      throw new RangeError(`Aucun morceau en position ${position}`);
    }
    return index;
  }

  private renumberTracks(): void {
    this._tracks = this._tracks.map((track, index) =>
      track.withPosition(index + 1),
    );
  }
}
