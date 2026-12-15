import { describe, expect, it } from 'vitest';
import { Session } from './session.js';

describe("L'expiration d'une session", () => {
  // Une session qui expire le 14 janvier 2027 à 9 h.
  function buildSession(): Session {
    return new Session(
      1,
      'empreinte-du-jeton',
      new Date('2027-01-14T09:00:00Z'),
    );
  }

  it("garde la session valable avant sa date d'expiration", () => {
    const session = buildSession();

    expect(session.isExpired(new Date('2027-01-14T08:59:59Z'))).toBe(false);
  });

  it("rend la session expirée à sa date d'expiration exacte", () => {
    const session = buildSession();

    expect(session.isExpired(new Date('2027-01-14T09:00:00Z'))).toBe(true);
  });

  it("rend la session expirée après sa date d'expiration", () => {
    const session = buildSession();

    expect(session.isExpired(new Date('2027-01-15T09:00:00Z'))).toBe(true);
  });
});
