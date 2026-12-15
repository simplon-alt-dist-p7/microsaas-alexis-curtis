import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import PreferencesPanel from './PreferencesPanel';

// L'adresse de la page, lue par le routeur de Next.js : « Mes projets », en français
// sauf pour le test en anglais.
const page = vi.hoisted(() => ({ pathname: '/fr/projects' }));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => page.pathname,
}));

describe('Le panneau des préférences', () => {
  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    page.pathname = '/fr/projects';
  });

  it('signale la langue en cours et mène à la même page dans l’autre langue', () => {
    // Agir
    renderWithProviders(<PreferencesPanel />);

    // Vérifier
    expect(screen.getByText('Français')).toHaveAttribute(
      'aria-current',
      'true',
    );
    const english = screen.getByRole('link', { name: 'English' });
    expect(english).toHaveAttribute('href', '/en/projects');
    expect(english).toHaveAttribute('hreflang', 'en');
  });

  it('suit le thème du système tant que rien n’est choisi', () => {
    // Agir
    renderWithProviders(<PreferencesPanel />);

    // Vérifier
    expect(screen.getByRole('radio', { name: 'Système' })).toBeChecked();
  });

  it('coche le thème enregistré sur l’appareil', () => {
    // Préparer
    localStorage.setItem('theme', 'dark');

    // Agir
    renderWithProviders(<PreferencesPanel />);

    // Vérifier
    expect(screen.getByRole('radio', { name: 'Sombre' })).toBeChecked();
  });

  it('enregistre le thème choisi et l’applique à la page', async () => {
    // Préparer
    const user = userEvent.setup();
    renderWithProviders(<PreferencesPanel />);

    // Agir
    await user.click(screen.getByRole('radio', { name: 'Sombre' }));

    // Vérifier
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('revient au thème du système', async () => {
    // Préparer
    localStorage.setItem('theme', 'light');
    document.documentElement.setAttribute('data-theme', 'light');
    const user = userEvent.setup();
    renderWithProviders(<PreferencesPanel />);

    // Agir
    await user.click(screen.getByRole('radio', { name: 'Système' }));

    // Vérifier
    expect(localStorage.getItem('theme')).toBeNull();
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('existe en anglais', () => {
    // Préparer
    page.pathname = '/en/projects';

    // Agir
    renderWithProviders(<PreferencesPanel />, 'en');

    // Vérifier
    expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
    expect(screen.getByRole('link', { name: 'Français' })).toHaveAttribute(
      'href',
      '/fr/projects',
    );
  });
});
