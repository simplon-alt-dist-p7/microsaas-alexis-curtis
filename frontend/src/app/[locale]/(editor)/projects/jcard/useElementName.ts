import { useTranslations } from 'next-intl';
import { libraryNameOf } from '../../library';
import type {
  DisplayedData,
  ListeningSide,
  Project,
  ProjectElement,
} from '../../project';
import { linesOfElement } from './jcard-lines';
import { usePrintedTexts } from './usePrintedTexts';

// La face qu'une liste des titres imprime.
const TRACKLIST_SIDES: Partial<Record<DisplayedData, ListeningSide>> = {
  tracklist_a: 'A',
  tracklist_b: 'B',
};

// Le nom d'un élément : sa donnée, ou « Texte » pour un texte libre, puis le début de ce qu'il
// imprime (« Titre · Nuit blanche », « Texte · Pour Théo »), comme la liste de la maquette D04.
// Une image se nomme par son dessin (« Image · Étoile »).
export function useElementName(
  project: Project,
): (element: ProjectElement) => string {
  const t = useTranslations('Jcard');
  const printed = usePrintedTexts();
  return (element) => {
    if (element.type === 'image') {
      const libraryName = libraryNameOf(element.visualFile);
      const shown =
        libraryName === undefined
          ? t('elements.names.uploadedVisual')
          : t(`library.names.${libraryName}`);
      return `${t('elements.names.image')} · ${shown}`;
    }
    const name =
      element.type === 'text'
        ? t('elements.names.text')
        : t(`elements.names.${element.displayedData}`);
    // une liste se nomme par sa face, même quand elle n'imprime rien, faute de titre
    const side =
      element.type === 'linked_block'
        ? TRACKLIST_SIDES[element.displayedData]
        : undefined;
    if (side !== undefined) {
      return `${name} · ${printed.sideHeading(side)}`;
    }
    const [firstLine] = linesOfElement(element, project, printed);
    // des mentions vides n'impriment rien : le bloc garde son seul nom
    if (firstLine === undefined) {
      return name;
    }
    return `${name} · ${firstLine.start}`;
  };
}
