import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';
import fr from '../../messages/fr.json';

// Remplace chaque texte par un texte vide : il ne reste que les clés, que l'on compare.
function keysOf(messages: object): unknown {
  return JSON.parse(
    JSON.stringify(messages, (_key, value: unknown) =>
      typeof value === 'string' ? '' : value,
    ),
  );
}

describe('Les messages', () => {
  it('existent en anglais pour chaque texte français', () => {
    // Vérifier : un message absent afficherait sa clé (« HomePage.tagline ») à la place du texte
    expect(keysOf(en)).toEqual(keysOf(fr));
  });
});
