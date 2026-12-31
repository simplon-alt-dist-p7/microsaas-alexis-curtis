import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { VisualsController } from './visuals.controller.js';
import { VisualsService } from './visuals.service.js';

// Les visuels déposés : le stockage les garde ; AuthModule fournit le service que le SessionGuard
// interroge.
@Module({
  imports: [StorageModule, AuthModule],
  controllers: [VisualsController],
  providers: [VisualsService],
})
export class VisualsModule {}
