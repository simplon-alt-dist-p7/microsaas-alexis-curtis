import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HomePage from './page';

describe("La page d'accueil", () => {
  it('affiche le nom de Curtis', () => {
    // Agir : afficher la page
    render(<HomePage />);

    // Vérifier : le titre est lisible par son rôle, comme par un lecteur d'écran
    expect(screen.getByRole('heading', { name: 'Curtis' })).toBeInTheDocument();
  });
});
