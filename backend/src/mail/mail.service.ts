import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const RESEND_API_URL = 'https://api.resend.com/emails';
// le domaine curtis.ondes.dev est authentifié chez Resend (SPF, DKIM, DMARC)
const SENDER = 'Curtis <no-reply@curtis.ondes.dev>';

export type Email = {
  to: string;
  subject: string;
  text: string;
};

// Envoie les e-mails du compte par l'API HTTP de Resend : l'offre gratuite de Render bloque
// les ports du SMTP. En texte brut, lisible partout et plus léger qu'un e-mail HTML.
@Injectable()
export class MailService {
  private readonly apiKey: string;

  constructor(configService: ConfigService) {
    this.apiKey = configService.getOrThrow<string>('RESEND_API_KEY');
  }

  async send(email: Email): Promise<void> {
    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: SENDER,
        to: email.to,
        subject: email.subject,
        text: email.text,
      }),
    });
    if (!response.ok) {
      throw new Error(`Resend a refusé l'e-mail (HTTP ${response.status})`);
    }
  }
}
