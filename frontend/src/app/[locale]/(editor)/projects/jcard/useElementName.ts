import { useTranslations } from 'next-intl';
import type { Project, ProjectElement } from '../../project';
import { linesOf } from './jcard-lines';
import { usePrintedTexts } from './usePrintedTexts';

// Le nom d'un élément : sa donnée, puis le début de ce qu'il imprime (« Titre · Nuit blanche »,
// « Durée · 5 titres · 20:44 »), comme la liste des éléments de la maquette D04.
export function useElementName(
  project: Project,
): (element: ProjectElement) => string {
  const t = useTranslations('Jcard');
  const printed = usePrintedTexts();
  return (element) => {
    const name = t(`elements.names.${element.displayedData}`);
    const [firstLine] = linesOf(element.displayedData, project, printed);
    // des mentions vides n'impriment rien : le bloc garde son seul nom
    if (firstLine === undefined) {
      return name;
    }
    return `${name} · ${firstLine.start}`;
  };
}
