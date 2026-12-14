import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

// Le client Prisma de l'application. Seuls les repositories s'en servent pour interroger la base.
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(configService: ConfigService) {
    // l'adaptateur relie Prisma au pilote PostgreSQL de Node (pg), avec le rôle curtis_api
    const adapter = new PrismaPg({
      connectionString: configService.getOrThrow<string>('DATABASE_URL'),
    });
    super({ adapter });
  }

  // Prisma n'ouvre ses connexions qu'à la première requête : en faire une dès le démarrage
  // empêche l'API de démarrer quand la base est injoignable ou l'adresse fausse.
  async onModuleInit(): Promise<void> {
    await this.$queryRaw`SELECT 1`;
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
