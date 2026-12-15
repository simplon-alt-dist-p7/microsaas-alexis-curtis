import { describe, expect, it } from 'vitest';
import { User } from './user.js';

describe('Un compte', () => {
  // Un compte dont l'adresse a été confirmée à cette date, ou ne l'a pas été (null).
  function buildUser(emailConfirmationDate: Date | null): User {
    return new User(
      1,
      'marie.dubois@example.com',
      'Marie Dubois',
      'fr',
      'empreinte-du-mot-de-passe',
      emailConfirmationDate,
    );
  }

  it('est confirmé quand son adresse a une date de confirmation', () => {
    const user = buildUser(new Date('2026-12-15T09:00:00Z'));

    expect(user.isConfirmed()).toBe(true);
  });

  it('n’est pas confirmé tant que son adresse n’a pas de date de confirmation', () => {
    const user = buildUser(null);

    expect(user.isConfirmed()).toBe(false);
  });
});
