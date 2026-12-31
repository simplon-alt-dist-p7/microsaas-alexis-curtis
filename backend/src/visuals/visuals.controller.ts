import {
  BadRequestException,
  Controller,
  Get,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import {
  type Visual,
  VISUAL_MAX_BYTES,
  VisualsService,
} from './visuals.service.js';

const NO_FILE_MESSAGE = 'A visual is sent in the "file" field';

// Les visuels de l'utilisateur connecté : en déposer un, et lire les siens.
@Controller('visuals')
@UseGuards(SessionGuard)
export class VisualsController {
  constructor(private readonly visualsService: VisualsService) {}

  // Un fichier du formulaire (champ « file »), gardé en mémoire le temps de le normaliser ;
  // 413 au-delà de 5 Mo, 415 s'il n'est ni JPG ni PNG, 201 avec le visuel rangé.
  @Post()
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: VISUAL_MAX_BYTES } }),
  )
  deposit(
    @CurrentUserId() userId: number,
    @UploadedFile() file: { buffer: Buffer } | undefined,
  ): Promise<Visual> {
    if (file === undefined) {
      throw new BadRequestException(NO_FILE_MESSAGE);
    }
    return this.visualsService.deposit(userId, file.buffer);
  }

  @Get()
  visuals(@CurrentUserId() userId: number): Promise<Visual[]> {
    return this.visualsService.visualsOf(userId);
  }
}
