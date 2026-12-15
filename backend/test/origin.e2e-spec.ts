import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { FRONTEND_ORIGIN } from './factories.js';

// Test d'intégration du contrôle de l'origine des écritures (requêtes forgées, ARCHITECTURE § 5).
// La déconnexion sert d'écriture témoin : elle ne demande ni compte ni données.
describe("L'origine des écritures", () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('accepte une écriture venue du front', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Origin', FRONTEND_ORIGIN);

    expect(response.status).toBe(204);
  });

  it('refuse une écriture venue d’une autre origine', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Origin', 'https://autre.ondes.dev');

    expect(response.status).toBe(403);
  });

  it('refuse une écriture sans en-tête Origin', async () => {
    const response = await request(app.getHttpServer()).post('/auth/logout');

    expect(response.status).toBe(403);
  });

  it('laisse passer une lecture sans en-tête Origin', async () => {
    const response = await request(app.getHttpServer()).get('/health');

    expect(response.status).toBe(200);
  });
});
