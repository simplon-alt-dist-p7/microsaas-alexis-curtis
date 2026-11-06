import { Controller, Get } from '@nestjs/common';

// Route de santé : elle répond tant que l'API tourne. L'hébergeur l'interroge
// pour savoir si le service est prêt, et elle permet de vérifier un déploiement.
@Controller('health')
export class HealthController {
  @Get()
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
