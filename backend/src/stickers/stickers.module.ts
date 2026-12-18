import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { StickersController } from './stickers.controller.js';
import { StickersService } from './stickers.service.js';

// Les étiquettes d'un projet. Elles se lisent et s'enregistrent avec le projet, par
// ProjectsModule ; AuthModule fournit le service que le SessionGuard interroge.
@Module({
  imports: [ProjectsModule, AuthModule],
  controllers: [StickersController],
  providers: [StickersService],
})
export class StickersModule {}
