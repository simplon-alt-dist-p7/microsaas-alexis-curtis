import { render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';
import fr from '../../../messages/fr.json';
import SkipLink from './SkipLink';

describe("Le lien d'évitement", () => {
  it('mène au contenu principal', () => {
    // Agir
    render(
      <NextIntlClientProvider locale="fr" messages={fr}>
        <SkipLink />
      </NextIntlClientProvider>,
    );

    // Vérifier
    expect(
      screen.getByRole('link', { name: 'Aller au contenu' }),
    ).toHaveAttribute('href', '#main');
  });
});
