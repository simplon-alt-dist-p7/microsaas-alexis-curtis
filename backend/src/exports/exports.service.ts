import { ConflictException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { Image } from '../elements/element.js';
import { LibraryService } from '../library/library.service.js';
import { Project } from '../projects/project.js';
import { ProjectsRepository } from '../projects/projects.repository.js';
import { ProjectsService } from '../projects/projects.service.js';
import { StorageService } from '../storage/storage.service.js';
import { visualDetailsOf } from '../visuals/visual-file.js';
import { composePdf } from './compose-pdf.js';
import { ExportDto, LayoutDto } from './export.dto.js';
import { exportFileOf, pdfFileName } from './export-file.js';
import { imposeSheets, type Layout } from './imposition.js';

const EXPORT_TAKEN_MESSAGE =
  'Another export of this project has just been saved';

// Le lien du PDF vaut cinq minutes (diagramme de séquence, createSignedUrl) : le temps de le
// télécharger, sans laisser traîner un accès.
const SIGNED_URL_LIFETIME_SECONDS = 300;

// Ce que l'API rend d'un export : son numéro, sa date, le lien du PDF et le nom de son fichier.
export type ExportResponse = {
  number: number;
  date: Date;
  url: string;
  fileName: string;
};

// L'export d'un projet en PDF (US-10, diagramme de séquence « Exporter en PDF »).
@Injectable()
export class ExportsService {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly projectsRepository: ProjectsRepository,
    private readonly libraryService: LibraryService,
    private readonly storageService: StorageService,
  ) {}

  // La mise en page des pièces choisies, que l'étape 5 montre avant l'export (404, 403) : un calcul,
  // qui ne change rien.
  async layout(
    userId: number,
    projectId: number,
    options: LayoutDto,
  ): Promise<Layout> {
    const project = await this.projectsService.findOne(userId, projectId);
    return imposeSheets(project, options);
  }

  // Lit le projet de l'utilisateur à la version que le front a lue (404, 403, 412) : le PDF
  // imprime ce que l'aperçu montrait. Compose le PDF, le range dans le stockage, enregistre
  // l'export, qui fait passer le projet à « Prêt », puis rend un lien de lecture du PDF.
  async export(
    userId: number,
    projectId: number,
    expectedVersion: Date,
    options: ExportDto,
  ): Promise<ExportResponse> {
    const project = await this.projectsService.findAtVersion(
      userId,
      projectId,
      expectedVersion,
    );
    const pdf = await composePdf(project, options, {
      library: this.libraryService.items(),
      visuals: await this.visualsOf(project, options),
    });
    const pdfFile = exportFileOf(userId, randomUUID());
    await this.storageService.upload(pdfFile, pdf, 'application/pdf');
    const date = new Date();
    const number = await this.projectsRepository.addExport(
      project.id,
      pdfFile,
      date,
    );
    if (number === null) {
      throw new ConflictException(EXPORT_TAKEN_MESSAGE);
    }
    const fileName = pdfFileName(project);
    const url = await this.storageService.signedUrl(
      pdfFile,
      SIGNED_URL_LIFETIME_SECONDS,
    );
    // le stockage nomme ainsi le fichier téléchargé
    return {
      number,
      date,
      url: `${url}&download=${encodeURIComponent(fileName)}`,
      fileName,
    };
  }

  // Les visuels déposés que montrent les pièces choisies, lus dans le stockage et convertis en
  // PNG : PDFKit ne sait pas poser une image WebP.
  private async visualsOf(
    project: Project,
    options: ExportDto,
  ): Promise<Map<string, Buffer>> {
    const visualFiles = new Set<string>();
    for (const element of project.elements) {
      if (
        element instanceof Image &&
        options.pieces.some((each) => each.piece === element.surface) &&
        visualDetailsOf(element.visualFile) !== null
      ) {
        visualFiles.add(element.visualFile);
      }
    }
    const visuals = new Map<string, Buffer>();
    for (const visualFile of visualFiles) {
      const webp = await this.storageService.download(visualFile);
      visuals.set(visualFile, await sharp(webp).png().toBuffer());
    }
    return visuals;
  }
}
