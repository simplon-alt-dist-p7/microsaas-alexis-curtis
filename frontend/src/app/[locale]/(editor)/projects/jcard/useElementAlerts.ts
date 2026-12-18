import { useLocale } from 'next-intl';
import type { Project, ProjectElement } from '../../project';
import { isTextTooSmall, placedLinesOf, textStyleOf } from './element-text';
import { linesOfElement } from './jcard-lines';
import { measureText, useFontsStatus } from './text-measure';
import { usePrintedTexts } from './usePrintedTexts';

// Ce qu'il faut signaler d'un élément avant d'imprimer.
export type ElementAlerts = {
  // à cheval sur un pli ou sur la fenêtre d'une étiquette, ou à moins de 3 mm d'un bord, d'un pli,
  // d'un trou ou de la fenêtre : l'API le calcule
  crossesFold: boolean;
  crossesWindow: boolean;
  leavesSafeArea: boolean;
  // un visuel déposé qui s'imprimerait sous 300 dpi : l'API le calcule aussi
  lowResolution: boolean;
  // un texte qui s'imprimerait en moins de 5 pt : seul l'écran mesure le texte
  textTooSmall: boolean;
};

export function hasAlert(alerts: ElementAlerts): boolean {
  return (
    alerts.crossesFold ||
    alerts.crossesWindow ||
    alerts.leavesSafeArea ||
    alerts.lowResolution ||
    alerts.textTooSmall
  );
}

// Les alertes de chaque élément du projet. Une mesure n'est juste qu'avec les polices chargées :
// le texte trop petit attend leur arrivée.
export function useElementAlerts(
  project: Project,
): (element: ProjectElement) => ElementAlerts {
  const locale = useLocale();
  const printed = usePrintedTexts();
  const fontsStatus = useFontsStatus();
  return (element) => ({
    crossesFold: element.crossesFold,
    crossesWindow: element.crossesWindow,
    leavesSafeArea: element.leavesSafeArea,
    lowResolution: element.lowResolution,
    textTooSmall:
      fontsStatus === 'loaded' &&
      isTextTooSmall(
        placedLinesOf(
          element,
          linesOfElement(element, project, printed),
          textStyleOf(element, project.typeSet),
          locale,
          measureText,
        ),
      ),
  });
}
