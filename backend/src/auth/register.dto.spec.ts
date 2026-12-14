import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { describe, expect, it } from 'vitest';
import {
  buildRegistration,
  type RegistrationInput,
} from '../../test/factories.js';
import { RegisterDto } from './register.dto.js';

// Lit le formulaire comme le ValidationPipe de l'API : transformation, puis validation.
function readRegistration(input: RegistrationInput): {
  registration: RegisterDto;
  invalidFields: string[];
} {
  const registration = plainToInstance(RegisterDto, input);
  const invalidFields = validateSync(registration).map(
    (error) => error.property,
  );
  return { registration, invalidFields };
}

describe("Le formulaire d'inscription", () => {
  it('accepte une inscription complète', () => {
    const { invalidFields } = readRegistration(buildRegistration());

    expect(invalidFields).toEqual([]);
  });

  it('range l’adresse en minuscules, sans les espaces autour', () => {
    const { registration } = readRegistration(
      buildRegistration({ email: '  Marie.Dubois@Example.com ' }),
    );

    expect(registration.email).toBe('marie.dubois@example.com');
  });

  it('retire les espaces autour du nom', () => {
    const { registration } = readRegistration(
      buildRegistration({ name: '  Marie Dubois ' }),
    );

    expect(registration.name).toBe('Marie Dubois');
  });

  it('garde tel quel un nom avec accents, apostrophe et esperluette', () => {
    const { registration, invalidFields } = readRegistration(
      buildRegistration({ name: 'Zoé d’Arc & Cie' }),
    );

    expect(invalidFields).toEqual([]);
    expect(registration.name).toBe('Zoé d’Arc & Cie');
  });

  it.each([
    [
      'un mot de passe de 12 caractères tout juste',
      { password: 'douze-signes' },
    ],
    ['un nom de 50 caractères tout juste', { name: 'a'.repeat(50) }],
    ['l’anglais comme langue', { interfaceLanguage: 'en' }],
  ])('accepte %s', (_description, changes) => {
    const { invalidFields } = readRegistration(buildRegistration(changes));

    expect(invalidFields).toEqual([]);
  });

  it.each([
    ['une adresse mal formée', { email: 'marie.dubois' }, 'email'],
    ['une adresse absente', { email: undefined }, 'email'],
    [
      'un mot de passe de 11 caractères',
      { password: 'onze-signes' },
      'password',
    ],
    ['un mot de passe nul', { password: null }, 'password'],
    ['un nom vide', { name: '' }, 'name'],
    ['un nom fait d’espaces', { name: '   ' }, 'name'],
    ['un nom de 51 caractères', { name: 'a'.repeat(51) }, 'name'],
    ['une langue inconnue', { interfaceLanguage: 'de' }, 'interfaceLanguage'],
  ])('refuse %s, en signalant ce champ', (_description, changes, field) => {
    const { invalidFields } = readRegistration(buildRegistration(changes));

    expect(invalidFields).toEqual([field]);
  });
});
