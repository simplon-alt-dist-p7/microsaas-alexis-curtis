import { useSyncExternalStore } from 'react';

// La disposition desktop de la maquette, à partir de 64rem : la même limite que $desktop
// (styles/_breakpoints.scss), qu'une condition @media seule ne donne pas au JavaScript.
const DESKTOP_MEDIA_QUERY = '(min-width: 64rem)';

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(DESKTOP_MEDIA_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function isDesktopNow(): boolean {
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

// Un grand écran ? La largeur de la fenêtre est un système extérieur à React : on s'y abonne,
// et l'écran change de disposition quand elle change. Au build, aucun écran : celle du téléphone.
export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, isDesktopNow, () => false);
}
