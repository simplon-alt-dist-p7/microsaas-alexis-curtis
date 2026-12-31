import type { Project } from '../../project';
import { roundToHundredth } from './element-frame';
import { jcardPanels, JCARD_WIDTH_MM } from './jcard-shape';

// Le contenu se tient à 3 mm des bords et des plis (SPECS § 2.1).
const SAFE_MARGIN_MM = 3;

// La façade : sous les volets intérieurs, s'il y en a.
function frontPanel(project: Project) {
  const front = jcardPanels(project).find((panel) => panel.kind === 'front');
  if (front === undefined) {
    throw new Error('Une J-card a toujours une façade');
  }
  return front;
}

// Le cadre d'un nouvel élément, de cette taille, au milieu de la façade. Une cote au centième :
// l'API refuse une cote plus précise (une façade sous des volets intérieurs commence à 63,4125 mm).
export function frameOnFront(
  project: Project,
  widthMm: number,
  heightMm: number,
) {
  const front = frontPanel(project);
  return {
    posXMm: roundToHundredth((JCARD_WIDTH_MM - widthMm) / 2),
    posYMm: roundToHundredth(front.topMm + (front.lengthMm - heightMm) / 2),
    widthMm,
    heightMm,
    rotationDegrees: 0,
  };
}

// Une taille réduite, s'il le faut, pour tenir dans la façade à 3 mm de ses bords : un dessin se
// pose à sa taille, ses proportions gardées.
export function sizeWithinFront(
  project: Project,
  widthMm: number,
  heightMm: number,
): { widthMm: number; heightMm: number } {
  const front = frontPanel(project);
  const scale = Math.min(
    1,
    (JCARD_WIDTH_MM - 2 * SAFE_MARGIN_MM) / widthMm,
    (front.lengthMm - 2 * SAFE_MARGIN_MM) / heightMm,
  );
  return {
    widthMm: roundToHundredth(widthMm * scale),
    heightMm: roundToHundredth(heightMm * scale),
  };
}

// L'API donne au nouvel élément le numéro qui suit le plus grand : c'est le plus grand du projet.
export function newestNumber(project: Project): number {
  let newest = 0;
  for (const element of project.elements) {
    newest = Math.max(newest, element.number);
  }
  return newest;
}
