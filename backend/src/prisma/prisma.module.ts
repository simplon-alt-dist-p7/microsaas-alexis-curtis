import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

// Fournit le client Prisma aux modules qui l'importent, pour leurs repositories.
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
