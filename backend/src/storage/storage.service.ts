import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Le seul bucket de Curtis : privé, il garde les visuels déposés, rangés par utilisateur.
const BUCKET = 'visuals';

// Un fichier du stockage, tel que la liste le rend.
export type StoredFile = { name: string };

// Le stockage des fichiers (Supabase Storage), appelé par son API HTTP : le seul endroit du back
// qui lui parle (ARCHITECTURE § 1). La clé secrète va dans l'en-tête apikey, comme le demande la
// documentation de Supabase ; elle ne quitte jamais le back.
@Injectable()
export class StorageService {
  private readonly storageUrl: string;
  private readonly secretKey: string;

  constructor(configService: ConfigService) {
    this.storageUrl = `${configService.getOrThrow<string>('SUPABASE_URL')}/storage/v1`;
    this.secretKey = configService.getOrThrow<string>('SUPABASE_SECRET_KEY');
  }

  // Range un fichier ; un chemin déjà pris est refusé par le stockage, rien n'est écrasé.
  async upload(
    path: string,
    content: Buffer,
    contentType: string,
  ): Promise<void> {
    await this.call(`/object/${BUCKET}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': contentType },
      body: new Uint8Array(content),
    });
  }

  // Les fichiers d'un dossier, du plus ancien au plus récent.
  async list(folder: string): Promise<StoredFile[]> {
    const response = await this.call(`/object/list/${BUCKET}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prefix: folder,
        limit: 1000,
        offset: 0,
        sortBy: { column: 'created_at', order: 'asc' },
      }),
    });
    const files = (await response.json()) as StoredFile[];
    return files.map((file) => ({ name: file.name }));
  }

  // Un lien de lecture d'un fichier privé, valable quelques minutes : le navigateur lit le fichier
  // sans jamais connaître la clé (ARCHITECTURE, stockage fichiers).
  async signedUrl(path: string, lifetimeSeconds: number): Promise<string> {
    const response = await this.call(`/object/sign/${BUCKET}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: lifetimeSeconds }),
    });
    const { signedURL } = (await response.json()) as { signedURL: string };
    // le stockage rend un chemin relatif à son adresse
    return `${this.storageUrl}${signedURL}`;
  }

  private async call(path: string, init: RequestInit): Promise<Response> {
    const response = await fetch(`${this.storageUrl}${path}`, {
      ...init,
      headers: { ...init.headers, apikey: this.secretKey },
    });
    if (!response.ok) {
      throw new Error(
        `Le stockage a refusé la requête (HTTP ${response.status})`,
      );
    }
    return response;
  }
}
