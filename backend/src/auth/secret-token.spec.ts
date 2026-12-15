import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSecretToken } from './secret-token.js';

describe('Un jeton secret', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('a une valeur de 32 octets aléatoires, différente à chaque tirage', () => {
    const first = createSecretToken(24);
    const second = createSecretToken(24);

    // 32 octets s'écrivent en 43 caractères base64url, qui passent tels quels dans un lien
    expect(first.value).toMatch(/^[\w-]{43}$/);
    expect(first.value).not.toBe(second.value);
  });

  it('a pour empreinte le SHA-256 de sa valeur', () => {
    const token = createSecretToken(24);

    expect(token.tokenHash).toBe(
      createHash('sha256').update(token.value).digest('hex'),
    );
  });

  it('expire au bout de la durée de validité demandée', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T09:00:00Z'));

    const token = createSecretToken(24);

    expect(token.expirationDate).toEqual(new Date('2026-12-16T09:00:00Z'));
  });
});
