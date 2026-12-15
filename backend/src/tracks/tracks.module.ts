import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { TracksController } from './tracks.controller.js';
import { TracksService } from './tracks.service.js';

// La liste des titres. Elle lit et enregistre le projet par ProjectsModule ;
// AuthModule fournit le service que le SessionGuard interroge.
@Module({
  imports: [ProjectsModule, AuthModule],
  controllers: [TracksController],
  providers: [TracksService],
})
export class TracksModule {}
