import { InterfaceLanguage } from '../users/interface-language.js';
import { EMAIL_CONFIRMATION_VALIDITY_HOURS } from './account-token.js';

// L'e-mail de confirmation, dans la langue du compte. Il ne reprend pas le nom saisi :
// n'importe qui peut inscrire l'adresse d'un autre, et ce nom serait un texte libre
// envoyé depuis notre domaine.
export function confirmationEmail(
  link: string,
  language: InterfaceLanguage,
): { subject: string; text: string } {
  if (language === 'en') {
    return {
      subject: 'Confirm your email address',
      text: [
        'Hi,',
        '',
        `To activate your Curtis account, open this link within ${EMAIL_CONFIRMATION_VALIDITY_HOURS} hours:`,
        link,
        '',
        'If you did not create a Curtis account, you can ignore this email.',
      ].join('\n'),
    };
  }
  return {
    subject: 'Confirme ton adresse e-mail',
    text: [
      'Bonjour,',
      '',
      `Pour activer ton compte Curtis, ouvre ce lien dans les ${EMAIL_CONFIRMATION_VALIDITY_HOURS} heures :`,
      link,
      '',
      'Si tu n’as pas créé de compte sur Curtis, ignore cet e-mail.',
    ].join('\n'),
  };
}
