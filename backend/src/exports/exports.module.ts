import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { LibraryModule } from '../library/library.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { ExportsController } from './exports.controller.js';
import { ExportsService } from './exports.service.js';

// L'export d'un projet en PDF. Le projet se lit par ProjectsModule, les dessins par
// LibraryModule, et le PDF se range par StorageModule ; AuthModule fournit le service que le
// SessionGuard interroge.
@Module({
  imports: [ProjectsModule, AuthModule, LibraryModule, StorageModule],
  controllers: [ExportsController],
  providers: [ExportsService],
})
export class ExportsModule {}
