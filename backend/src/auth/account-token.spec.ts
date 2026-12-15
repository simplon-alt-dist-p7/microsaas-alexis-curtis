import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccountToken, createAccountToken } from './account-token.js';

describe('Un jeton envoyé par e-mail', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('a une valeur de 32 octets aléatoires, différente à chaque tirage', () => {
    const first = createAccountToken(24);
    const second = createAccountToken(24);

    // 32 octets s'écrivent en 43 caractères base64url, qui passent tels quels dans un lien
    expect(first.value).toMatch(/^[\w-]{43}$/);
    expect(first.value).not.toBe(second.value);
  });

  it('a pour empreinte le SHA-256 de sa valeur', () => {
    const token = createAccountToken(24);

    expect(token.tokenHash).toBe(
      createHash('sha256').update(token.value).digest('hex'),
    );
  });

  it('expire au bout de la durée de validité demandée', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T09:00:00Z'));

    const token = createAccountToken(24);

    expect(token.expirationDate).toEqual(new Date('2026-12-16T09:00:00Z'));
  });
});

describe("L'expiration d'un jeton gardé en base", () => {
  // Un jeton de confirmation qui expire le 16 décembre 2026 à 9 h.
  function buildToken(): AccountToken {
    return new AccountToken(
      1,
      'email_confirmation',
      'empreinte-du-jeton',
      new Date('2026-12-16T09:00:00Z'),
    );
  }

  it("garde le jeton valable avant sa date d'expiration", () => {
    const token = buildToken();

    expect(token.isExpired(new Date('2026-12-16T08:59:59Z'))).toBe(false);
  });

  it("rend le jeton expiré à sa date d'expiration exacte", () => {
    const token = buildToken();

    expect(token.isExpired(new Date('2026-12-16T09:00:00Z'))).toBe(true);
  });

  it("rend le jeton expiré après sa date d'expiration", () => {
    const token = buildToken();

    expect(token.isExpired(new Date('2026-12-17T09:00:00Z'))).toBe(true);
  });
});
