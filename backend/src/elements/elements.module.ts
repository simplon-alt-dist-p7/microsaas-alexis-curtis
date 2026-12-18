import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { LibraryModule } from '../library/library.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { ElementsController } from './elements.controller.js';
import { ElementsService } from './elements.service.js';

// Les éléments d'un projet. Ils se lisent et s'enregistrent avec le projet, par ProjectsModule ;
// AuthModule fournit le service que le SessionGuard interroge, LibraryModule les dessins que
// montrent les images.
@Module({
  imports: [ProjectsModule, AuthModule, LibraryModule],
  controllers: [ElementsController],
  providers: [ElementsService],
})
export class ElementsModule {}
