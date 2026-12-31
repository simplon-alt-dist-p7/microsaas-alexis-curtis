import { useTranslations } from 'next-intl';
import type { PrintedTexts } from './jcard-lines';

// Les textes que la J-card imprime dans la langue de la page : le nom d'une face, et le nombre
// de ses titres avec sa durée.
export function usePrintedTexts(): PrintedTexts {
  const t = useTranslations('Jcard');
  return {
    sideHeading: (side) => t('printed.sideHeading', { side }),
    sideDuration: (trackCount, duration) =>
      t('printed.sideDuration', { count: trackCount, duration }),
  };
}
