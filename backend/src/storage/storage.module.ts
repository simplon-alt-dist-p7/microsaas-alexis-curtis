import { Module } from '@nestjs/common';
import { StorageService } from './storage.service.js';

// Le stockage des fichiers : un seul service, que les modules qui en ont besoin importent.
@Module({
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
