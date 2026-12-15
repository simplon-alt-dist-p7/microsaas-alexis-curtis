import { ListeningSide } from './listening-side.js';

// Un morceau de la liste des titres. Il ne se modifie pas : le projet le remplace par une copie,
// et reste ainsi le seul à décider des positions et des faces de sa liste.
export class Track {
  constructor(
    readonly position: number,
    readonly title: string,
    readonly artist: string,
    readonly durationSeconds: number,
    readonly listeningSide: ListeningSide,
  ) {}

  withPosition(position: number): Track {
    return new Track(
      position,
      this.title,
      this.artist,
      this.durationSeconds,
      this.listeningSide,
    );
  }

  withListeningSide(listeningSide: ListeningSide): Track {
    return new Track(
      this.position,
      this.title,
      this.artist,
      this.durationSeconds,
      listeningSide,
    );
  }
}
