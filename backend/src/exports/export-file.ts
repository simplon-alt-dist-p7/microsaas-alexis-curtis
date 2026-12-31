import type { Project } from '../projects/project.js';

// Un PDF exporté se désigne comme un visuel déposé, par son bucket puis son chemin, rangé dans le
// dossier de son propriétaire : « exports/7/2f1c9a3e-….pdf ». La base garde cette référence
// (t_exports.pdf_file).
export const EXPORTS_BUCKET = 'exports';

export function exportFileOf(ownerId: number, id: string): string {
  return `${EXPORTS_BUCKET}/${ownerId}/${id}.pdf`;
}

// Le nom du PDF à télécharger (maquette D08) : le titre du projet en minuscules, sans accent ni
// ponctuation, ses mots reliés par des tirets, puis son format : « nuit-blanche_c60.pdf ».
export function pdfFileName(project: Project): string {
  // « é » s'écrit « e » suivi d'un accent : on garde la lettre, on retire l'accent
  const withoutAccents = project.title.normalize('NFD').replace(/[̀-ͯ]/g, '');
  const words = withoutAccents.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  // un titre sans lettre ni chiffre garde le nom de Curtis
  const name = words.length > 0 ? words.join('-') : 'curtis';
  return `${name}_${project.format.code.toLowerCase()}.pdf`;
}
