// @vitest-environment node
// Next.js lit sa configuration sur le serveur : ce test tourne sous Node.
import {
  getRewrittenUrl,
  unstable_getResponseFromNextConfig,
} from 'next/experimental/testing/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('La configuration de Next.js', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("relaie les appels /api/… vers l'adresse de l'API", async () => {
    // Préparer : l'adresse de l'API, donnée par l'hébergeur, puis la configuration qui la lit
    vi.stubEnv('API_URL', 'https://api.example.com');
    const { default: nextConfig } = await import('./next.config');

    // Agir : un appel du navigateur sur le domaine du front
    const response = await unstable_getResponseFromNextConfig({
      url: 'http://localhost:3000/api/auth/me',
      nextConfig,
    });

    // Vérifier : l'API le reçoit sans le préfixe /api
    expect(getRewrittenUrl(response)).toBe('https://api.example.com/auth/me');
  });
});
