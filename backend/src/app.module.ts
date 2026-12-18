import {
  MiddlewareConsumer,
  Module,
  NestModule,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import cookieParser from 'cookie-parser';
import { AuthModule } from './auth/auth.module.js';
import { ElementsModule } from './elements/elements.module.js';
import { ExportsModule } from './exports/exports.module.js';
import { OriginGuard } from './auth/origin.guard.js';
import { validateEnvironment } from './config/environment.js';
import { HealthController } from './health.controller.js';
import { LibraryModule } from './library/library.module.js';
import { VisualsModule } from './visuals/visuals.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { StickersModule } from './stickers/stickers.module.js';
import { TracksModule } from './tracks/tracks.module.js';

// Essais répétés (ARCHITECTURE § 5) : 5 requêtes par minute, par route et par adresse IP,
// sur les routes qui portent le ThrottlerGuard. Assez pour une faute de frappe, trop peu
// pour essayer des mots de passe en série.
const ATTEMPTS_PER_WINDOW = 5;
const ATTEMPTS_WINDOW_MILLISECONDS = 60 * 1000;

@Module({
  imports: [
    // lit backend/.env en local ; sur l'hébergeur, les variables d'environnement du service
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    // compteurs gardés en mémoire : suffisant pour une seule instance du back
    ThrottlerModule.forRoot([
      { limit: ATTEMPTS_PER_WINDOW, ttl: ATTEMPTS_WINDOW_MILLISECONDS },
    ]),
    PrismaModule,
    AuthModule,
    ProjectsModule,
    TracksModule,
    ElementsModule,
    StickersModule,
    ExportsModule,
    LibraryModule,
    VisualsModule,
  ],
  controllers: [HealthController],
  providers: [
    // Chaque requête est validée par son DTO avant d'atteindre un controller : un champ
    // inconnu est refusé (400), et les transformations du DTO s'appliquent.
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    },
    // Toute écriture doit venir du front (en-tête Origin), sur toutes les routes de l'API.
    { provide: APP_GUARD, useClass: OriginGuard },
  ],
})
export class AppModule implements NestModule {
  // Lit les cookies de chaque requête dans request.cookies, dont celui de la session.
  // Branché ici plutôt que dans main.ts pour que les tests, qui démarrent AppModule, l'aient aussi.
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(cookieParser()).forRoutes('*');
  }
}
