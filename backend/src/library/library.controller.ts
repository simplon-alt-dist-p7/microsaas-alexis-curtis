import { Controller, Get } from '@nestjs/common';
import { type LibraryItem, LibraryService } from './library.service.js';

// La bibliothèque commune : la même pour tous, sans donnée personnelle, elle se lit sans session.
@Controller('library')
export class LibraryController {
  constructor(private readonly libraryService: LibraryService) {}

  @Get()
  items(): readonly LibraryItem[] {
    return this.libraryService.items();
  }
}
