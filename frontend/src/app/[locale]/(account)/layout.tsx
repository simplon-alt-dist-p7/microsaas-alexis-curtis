import type { ReactNode } from 'react';
import TopBar from '@/components/TopBar/TopBar';
import account from './account.module.scss';

// Les écrans du compte : la barre du haut, puis le contenu dans une colonne.
export default function AccountLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <TopBar />
      <main id="main" className={account.column}>
        {children}
      </main>
    </>
  );
}
