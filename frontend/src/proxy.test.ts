// @vitest-environment node
// Le proxy s'exécute sur le serveur : ce test tourne sous Node, sans faux navigateur.
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import proxy, { config } from './proxy';

// Visite d'une adresse du site par un navigateur réglé dans les langues données.
function visit(path: string, acceptLanguage: string): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: { 'accept-language': acceptLanguage },
  });
}

describe('Le proxy', () => {
  it('mène un navigateur réglé en anglais vers /en', () => {
    // Agir
    const response = proxy(visit('/', 'en-US,en;q=0.9'));

    // Vérifier : une redirection temporaire, que le navigateur ne mémorise pas
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3000/en');
  });

  it('mène un navigateur réglé en français vers /fr', () => {
    // Agir
    const response = proxy(visit('/', 'fr-FR,fr;q=0.9'));

    // Vérifier
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3000/fr');
  });

  it('mène vers /fr un navigateur réglé dans une langue que Curtis ne propose pas', () => {
    // Agir
    const response = proxy(visit('/', 'de-DE,de;q=0.9'));

    // Vérifier
    expect(response.headers.get('location')).toBe('http://localhost:3000/fr');
  });

  it("garde la langue choisie dans l'adresse", () => {
    // Agir : une page française ouverte par un navigateur réglé en anglais
    const response = proxy(visit('/fr', 'en-US,en;q=0.9'));

    // Vérifier : aucune redirection
    expect(response.headers.get('location')).toBeNull();
  });

  it("laisse passer les appels à l'API sans les toucher", () => {
    // Agir
    const matches = unstable_doesMiddlewareMatch({
      config,
      nextConfig: {},
      url: '/api/auth/me',
    });

    // Vérifier
    expect(matches).toBe(false);
  });
});
