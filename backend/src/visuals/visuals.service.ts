import { Injectable, UnsupportedMediaTypeException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { StorageService } from '../storage/storage.service.js';
import {
  storageFolderOf,
  storagePathOf,
  visualDetailsOf,
  visualFileOf,
} from './visual-file.js';

// Un visuel déposé pèse 5 Mo au plus (SPECS § 2.2) : au-delà, la route répond 413.
export const VISUAL_MAX_BYTES = 5 * 1024 * 1024;

// La définition utile la plus grande : la plus grande pièce imprimable, une J-card de 5 volets avec
// son fond perdu (236 × 107,5 mm), à 300 dpi (ARCHITECTURE, visuels déposés normalisés).
const MAX_WIDTH_PX = 2788;
const MAX_HEIGHT_PX = 1270;

// Un lien de lecture vaut dix minutes : le temps de composer, sans laisser traîner un accès.
const SIGNED_URL_LIFETIME_SECONDS = 600;

// Les premiers octets d'un JPEG et d'un PNG : le contenu dit le format, pas le nom du fichier.
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const NOT_JPEG_OR_PNG_MESSAGE = 'A visual must be a JPEG or PNG image';

// Un visuel tel que le front le reçoit : sa référence, sa définition et un lien pour le lire.
export type Visual = {
  visualFile: string;
  widthPx: number;
  heightPx: number;
  url: string;
};

function startsWith(content: Buffer, signature: number[]): boolean {
  return signature.every((byte, index) => content[index] === byte);
}

// Les visuels déposés (RG-30) : un fichier JPG ou PNG, normalisé en WebP, rangé dans le dossier de
// son propriétaire ; l'original n'est pas gardé (ARCHITECTURE).
@Injectable()
export class VisualsService {
  constructor(private readonly storageService: StorageService) {}

  async deposit(userId: number, content: Buffer): Promise<Visual> {
    if (
      !startsWith(content, JPEG_SIGNATURE) &&
      !startsWith(content, PNG_SIGNATURE)
    ) {
      throw new UnsupportedMediaTypeException(NOT_JPEG_OR_PNG_MESSAGE);
    }
    const normalized = await this.normalize(content);
    const visualFile = visualFileOf(
      userId,
      randomUUID(),
      normalized.info.width,
      normalized.info.height,
    );
    await this.storageService.upload(
      storagePathOf(visualFile),
      normalized.data,
      'image/webp',
    );
    return this.toVisual(visualFile);
  }

  // Les visuels de l'utilisateur, du plus ancien au plus récent, réutilisables d'un projet à
  // l'autre.
  async visualsOf(userId: number): Promise<Visual[]> {
    const files = await this.storageService.list(storageFolderOf(userId));
    const visualFiles: string[] = [];
    for (const file of files) {
      const visualFile = `visuals/${storageFolderOf(userId)}/${file.name}`;
      // le stockage peut ranger d'autres fichiers dans le dossier : seuls les visuels comptent
      if (visualDetailsOf(visualFile) !== null) {
        visualFiles.push(visualFile);
      }
    }
    return Promise.all(
      visualFiles.map((visualFile) => this.toVisual(visualFile)),
    );
  }

  // Redressé selon son orientation, réduit à la définition utile sans jamais être agrandi, puis
  // converti en WebP. Un fichier illisible malgré ses premiers octets est refusé de même.
  private async normalize(content: Buffer) {
    try {
      return await sharp(content)
        .rotate()
        .resize({
          width: MAX_WIDTH_PX,
          height: MAX_HEIGHT_PX,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp()
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw new UnsupportedMediaTypeException(NOT_JPEG_OR_PNG_MESSAGE);
    }
  }

  private async toVisual(visualFile: string): Promise<Visual> {
    const details = visualDetailsOf(visualFile);
    if (details === null) {
      throw new Error(`Référence de visuel mal formée : ${visualFile}`);
    }
    const url = await this.storageService.signedUrl(
      storagePathOf(visualFile),
      SIGNED_URL_LIFETIME_SECONDS,
    );
    return {
      visualFile,
      widthPx: details.widthPx,
      heightPx: details.heightPx,
      url,
    };
  }
}
