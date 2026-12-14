import { TestingModule, Test } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// Test d'intégration de l'accès à la base : la vraie base de test, avec le rôle curtis_api,
// celui du back en production. Il vérifie les droits que donne la migration 0.
describe("L'accès à la base de données", () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;

  beforeEach(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it('lit les trois formats de cassette', async () => {
    const formats = await prisma.format.findMany({
      select: { code: true },
      orderBy: { code: 'asc' },
    });

    expect(formats.map((format) => format.code)).toEqual(['C46', 'C60', 'C90']);
  });

  it('refuse de modifier un format, données de référence en lecture seule', async () => {
    const modification = prisma.format.update({
      where: { code: 'C60' },
      data: { sideCapacitySeconds: 1 },
    });

    await expect(modification).rejects.toThrow(/permission denied/);
  });
});
