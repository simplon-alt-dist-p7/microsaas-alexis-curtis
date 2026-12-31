import type { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StorageService } from './storage.service.js';

// Le stockage de Supabase est un service externe : fetch est remplacé par une doublure, qui
// répond comme son API et garde les requêtes reçues.
describe('Le stockage des fichiers', () => {
  const settings: Record<string, string> = {
    SUPABASE_URL: 'https://projet.supabase.co',
    SUPABASE_SECRET_KEY: 'sb_secret_essai',
  };
  const storage = new StorageService({
    getOrThrow: (key: string) => settings[key],
  } as unknown as ConfigService);
  let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

  beforeEach(() => {
    fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // La requête reçue par l'API du stockage : son adresse, ses options et son corps en JSON.
  function sentRequest(): { url: string; init: RequestInit; json: unknown } {
    const [url, init = {}] = fetchMock.mock.calls[0];
    return {
      url: url as string,
      init,
      json: typeof init.body === 'string' ? JSON.parse(init.body) : null,
    };
  }

  it('range un fichier dans son bucket, la clé secrète dans l’en-tête apikey', async () => {
    fetchMock.mockResolvedValue(Response.json({ Key: 'visuals/7/a.webp' }));

    await storage.upload('visuals/7/a.webp', Buffer.from('RIFF'), 'image/webp');

    const { url, init } = sentRequest();
    expect(url).toBe(
      'https://projet.supabase.co/storage/v1/object/visuals/7/a.webp',
    );
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      'Content-Type': 'image/webp',
      apikey: 'sb_secret_essai',
    });
    expect(init.body).toEqual(new Uint8Array(Buffer.from('RIFF')));
  });

  it('liste les fichiers d’un dossier d’un bucket, du plus ancien au plus récent', async () => {
    fetchMock.mockResolvedValue(
      Response.json([{ name: 'a.webp', id: '1', metadata: { size: 10 } }]),
    );

    const files = await storage.list('visuals', '7');

    const { url, json } = sentRequest();
    expect(url).toBe(
      'https://projet.supabase.co/storage/v1/object/list/visuals',
    );
    expect(json).toEqual({
      prefix: '7',
      limit: 1000,
      offset: 0,
      sortBy: { column: 'created_at', order: 'asc' },
    });
    expect(files).toEqual([{ name: 'a.webp' }]);
  });

  it('donne un lien de lecture complet, valable le temps demandé en secondes', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ signedURL: '/object/sign/visuals/7/a.webp?token=jeton' }),
    );

    const url = await storage.signedUrl('visuals/7/a.webp', 600);

    expect(sentRequest().url).toBe(
      'https://projet.supabase.co/storage/v1/object/sign/visuals/7/a.webp',
    );
    expect(sentRequest().json).toEqual({ expiresIn: 600 });
    expect(url).toBe(
      'https://projet.supabase.co/storage/v1/object/sign/visuals/7/a.webp?token=jeton',
    );
  });

  it('lit le contenu d’un fichier privé, par la route authentifiée', async () => {
    fetchMock.mockResolvedValue(new Response(Buffer.from('RIFF')));

    const content = await storage.download('visuals/7/a.webp');

    const { url, init } = sentRequest();
    expect(url).toBe(
      'https://projet.supabase.co/storage/v1/object/authenticated/visuals/7/a.webp',
    );
    expect(init.method).toBe('GET');
    expect(init.headers).toEqual({ apikey: 'sb_secret_essai' });
    expect(content).toEqual(Buffer.from('RIFF'));
  });

  it('échoue quand le stockage refuse la requête', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 400 }));

    await expect(
      storage.upload('visuals/7/a.webp', Buffer.from('RIFF'), 'image/webp'),
    ).rejects.toThrow('HTTP 400');
  });
});
