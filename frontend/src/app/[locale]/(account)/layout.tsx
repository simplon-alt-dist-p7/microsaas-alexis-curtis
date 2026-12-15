import type { ReactNode } from 'react';
import HomeLink from '@/components/HomeLink/HomeLink';
import Preferences from '@/components/Preferences/Preferences';
import TopBar from '@/components/TopBar/TopBar';
import account from './account.module.scss';

// Les écrans du compte : la barre du haut (l'accueil, les préférences), puis le contenu
// dans une colonne.
export default function AccountLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <TopBar>
        <HomeLink />
        <Preferences />
      </TopBar>
      <main id="main" className={account.column}>
        {children}
      </main>
    </>
  );
}
