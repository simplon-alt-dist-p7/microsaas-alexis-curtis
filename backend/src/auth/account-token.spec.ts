import { describe, expect, it } from 'vitest';
import { AccountToken } from './account-token.js';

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
