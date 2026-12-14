import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  // Quand l'hébergeur arrête l'API, elle ferme d'abord proprement sa connexion à la base.
  app.enableShutdownHooks();
  // Le port vient de l'environnement, que l'hébergeur renseigne ;
  // 3001 par défaut en local, puisque le front occupe le port 3000.
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
