import { ListeningSide } from './listening-side.js';

// Ce que l'utilisateur saisit pour un morceau.
export type TrackDetails = {
  title: string;
  artist: string;
  durationSeconds: number;
};

// Les valeurs d'un morceau, nommées : id et position, deux nombres côte à côte,
// ne peuvent pas être inversés par erreur.
export type TrackValues = {
  // l'identifiant du morceau en base ; null tant qu'il n'est pas enregistré
  id: number | null;
  position: number;
  title: string;
  artist: string;
  durationSeconds: number;
  listeningSide: ListeningSide;
};

// Un morceau de la liste des titres. Il ne se modifie pas : le projet le remplace par une copie,
// et reste ainsi le seul à décider des positions et des faces de sa liste.
export class Track {
  readonly id: number | null;
  readonly position: number;
  readonly title: string;
  readonly artist: string;
  readonly durationSeconds: number;
  readonly listeningSide: ListeningSide;

  constructor(values: TrackValues) {
    this.id = values.id;
    this.position = values.position;
    this.title = values.title;
    this.artist = values.artist;
    this.durationSeconds = values.durationSeconds;
    this.listeningSide = values.listeningSide;
  }

  withPosition(position: number): Track {
    return new Track({ ...this.values(), position });
  }

  withListeningSide(listeningSide: ListeningSide): Track {
    return new Track({ ...this.values(), listeningSide });
  }

  // Le même morceau, à la même place et sur la même face, avec un titre, un artiste et une durée nouveaux.
  withDetails(details: TrackDetails): Track {
    return new Track({
      ...this.values(),
      title: details.title,
      artist: details.artist,
      durationSeconds: details.durationSeconds,
    });
  }

  private values(): TrackValues {
    return {
      id: this.id,
      position: this.position,
      title: this.title,
      artist: this.artist,
      durationSeconds: this.durationSeconds,
      listeningSide: this.listeningSide,
    };
  }
}
