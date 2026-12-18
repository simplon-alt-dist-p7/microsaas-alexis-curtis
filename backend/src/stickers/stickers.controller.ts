import {
  Body,
  Controller,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUserId } from '../auth/current-user-id.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import {
  respondWithProject,
  type ProjectResponse,
} from '../projects/project-response.js';
import { readIfMatch } from '../projects/project-version.js';
import { StickersService } from './stickers.service.js';
import { UpdateStickerDto } from './update-sticker.dto.js';

// Les étiquettes d'un projet, désignées par leur face, A ou B. La route demande une session et la
// version du projet que le front a lue (If-Match) ; elle renvoie le projet à jour, avec sa
// nouvelle version (ETag).
@Controller('projects/:projectId/stickers')
@UseGuards(SessionGuard)
export class StickersController {
  constructor(private readonly stickersService: StickersService) {}

  @Patch(':side')
  async update(
    @CurrentUserId() userId: number,
    @Param('projectId', ParseIntPipe) projectId: number,
    @Param('side') side: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() changes: UpdateStickerDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ProjectResponse> {
    const project = await this.stickersService.updateSticker(
      userId,
      projectId,
      readIfMatch(ifMatch),
      side,
      changes,
    );
    return respondWithProject(response, project);
  }
}
