import {
  HttpException,
  HttpStatus,
  PreconditionFailedException,
} from '@nestjs/common';
import { Project } from './project.js';

// Deux appareils peuvent modifier le même projet (ARCHITECTURE § 4.3). HTTP prévoit ce cas :
// le back donne la version du projet dans l'en-tête ETag, et le front la renvoie dans l'en-tête
// If-Match de chaque écriture. La version est l'instant de la dernière modification, en
// millisecondes, entre guillemets comme le veut HTTP : "1765801234567".
const VERSION_PATTERN = /^"(\d+)"$/;

// Le refus d'une écriture partie d'une version dépassée (412) : le front recharge le projet.
export const OUTDATED_VERSION_MESSAGE = 'The project has changed: reload it';

export function projectETag(project: Project): string {
  return `"${project.modificationDate.getTime()}"`;
}

// La date de modification que le front a lue, tirée de son en-tête If-Match.
// 428 si l'en-tête manque : une écriture sans version pourrait écraser celle d'un autre appareil.
// 412 s'il n'a pas la forme d'une version de projet.
export function readIfMatch(ifMatch: string | undefined): Date {
  if (ifMatch === undefined) {
    throw new HttpException(
      'If-Match header required',
      HttpStatus.PRECONDITION_REQUIRED,
    );
  }
  const version = VERSION_PATTERN.exec(ifMatch);
  if (version === null) {
    throw new PreconditionFailedException('Unknown project version');
  }
  return new Date(Number(version[1]));
}
