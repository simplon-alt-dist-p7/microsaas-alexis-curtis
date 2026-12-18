import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';

describe('La bibliothèque commune', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rend ses neuf dessins, sans session : nom, nature, couleur, taille et tracé', async () => {
    const response = await request(app.getHttpServer()).get('/library');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(9);
    expect(response.body).toContainEqual({
      name: 'bar',
      kind: 'shape',
      color: 'accent',
      widthMm: 40,
      heightMm: 4,
      path: 'M0 0h40v4h-40z',
    });
  });
});
