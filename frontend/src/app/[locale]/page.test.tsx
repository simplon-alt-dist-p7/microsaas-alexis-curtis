import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import fr from '../../../messages/fr.json';
import HomePage from './page';

describe("La page d'accueil", () => {
  it('affiche le nom et le slogan de Curtis en français', () => {
    // Agir : afficher la page avec les messages français
    render(
      <NextIntlClientProvider locale="fr" messages={fr}>
        <HomePage />
      </NextIntlClientProvider>,
    );

    // Vérifier : le titre est lisible par son rôle, comme par un lecteur d'écran
    expect(screen.getByRole('heading', { name: 'Curtis' })).toBeInTheDocument();
    expect(
      screen.getByText('Tes mixtapes méritent une belle bobine.'),
    ).toBeInTheDocument();
  });

  it('affiche le slogan en anglais', () => {
    // Agir
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <HomePage />
      </NextIntlClientProvider>,
    );

    // Vérifier
    expect(
      screen.getByText('Your mixtapes deserve a beautiful reel.'),
    ).toBeInTheDocument();
  });

  it("place la cible du lien d'évitement sur le contenu principal", () => {
    // Agir
    render(
      <NextIntlClientProvider locale="fr" messages={fr}>
        <HomePage />
      </NextIntlClientProvider>,
    );

    // Vérifier : le lien d'évitement mène à #main
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });
});
