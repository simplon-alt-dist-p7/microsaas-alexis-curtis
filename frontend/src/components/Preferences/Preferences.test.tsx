import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { stubDialog } from '@/test/stubDialog';
import Preferences from './Preferences';

// Le routeur de Next.js, hors de l'application : l'adresse de la page, « Mes projets ».
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => '/fr/projects',
  useRouter: () => ({ push: vi.fn() }),
}));

// jsdom ne sait pas ouvrir une fenêtre modale : une doublure fait comme le navigateur.
stubDialog();

describe('Le bouton des préférences', () => {
  beforeEach(() => {
    // Doublure de fetch : l'API, un autre service, répond qu'il n'y a pas de session.
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 401 })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('s’annonce « Préférences », suivi de la langue de la page', () => {
    // Agir
    renderWithProviders(<Preferences />);

    // Vérifier
    expect(
      screen.getByRole('button', { name: 'Préférences fr' }),
    ).toBeInTheDocument();
  });

  it('ouvre le panneau des préférences', async () => {
    // Préparer
    const user = userEvent.setup();
    renderWithProviders(<Preferences />);

    // Agir
    await user.click(screen.getByRole('button', { name: 'Préférences fr' }));

    // Vérifier
    const panel = screen.getByRole('dialog', { name: 'Préférences' });
    expect(within(panel).getByRole('radio', { name: 'Système' })).toBeChecked();
  });

  it('reste ouvert quand on choisit un réglage', async () => {
    // Préparer
    const user = userEvent.setup();
    renderWithProviders(<Preferences />);
    await user.click(screen.getByRole('button', { name: 'Préférences fr' }));

    // Agir
    await user.click(screen.getByRole('radio', { name: 'Sombre' }));

    // Vérifier
    expect(
      screen.getByRole('dialog', { name: 'Préférences' }),
    ).toBeInTheDocument();
  });

  it('se ferme d’un toucher sur le voile', async () => {
    // Préparer
    const user = userEvent.setup();
    renderWithProviders(<Preferences />);
    await user.click(screen.getByRole('button', { name: 'Préférences fr' }));

    // Agir : un clic sur le voile vise la fenêtre elle-même
    await user.click(screen.getByRole('dialog', { name: 'Préférences' }));

    // Vérifier
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      screen.queryByRole('radio', { name: 'Système', hidden: true }),
    ).toBeNull();
  });
});
