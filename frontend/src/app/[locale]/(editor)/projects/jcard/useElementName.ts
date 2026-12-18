import { useTranslations } from 'next-intl';
import type { Project, ProjectElement } from '../../project';
import { linesOfElement } from './jcard-lines';
import { usePrintedTexts } from './usePrintedTexts';

// Le nom d'un élément : sa donnée, ou « Texte » pour un texte libre, puis le début de ce qu'il
// imprime (« Titre · Nuit blanche », « Texte · Pour Théo »), comme la liste de la maquette D04.
export function useElementName(
  project: Project,
): (element: ProjectElement) => string {
  const t = useTranslations('Jcard');
  const printed = usePrintedTexts();
  return (element) => {
    const name =
      element.type === 'text'
        ? t('elements.names.text')
        : t(`elements.names.${element.displayedData}`);
    const [firstLine] = linesOfElement(element, project, printed);
    // des mentions vides n'impriment rien : le bloc garde son seul nom
    if (firstLine === undefined) {
      return name;
    }
    return `${name} · ${firstLine.start}`;
  };
}
