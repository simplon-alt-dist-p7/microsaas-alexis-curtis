import { plainToInstance } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  IsUrl,
  Matches,
  validateSync,
} from 'class-validator';

// Les variables d'environnement dont l'API a besoin. Elles sont vérifiées au démarrage :
// s'il en manque une, ou si elle est mal formée, l'API refuse de démarrer.
class EnvironmentVariables {
  @IsString()
  @Matches(/^postgresql:\/\//)
  DATABASE_URL: string;

  // l'adresse du front, d'où partent les liens envoyés par e-mail ; localhost n'a pas d'extension
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
    require_tld: false,
  })
  FRONTEND_URL: string;

  @IsString()
  @IsNotEmpty()
  RESEND_API_KEY: string;

  // le projet Supabase dont le stockage garde les visuels déposés, et sa clé secrète (sb_secret_…),
  // que seul le back connaît
  @IsUrl({ protocols: ['https'], require_protocol: true })
  SUPABASE_URL: string;

  @IsString()
  @IsNotEmpty()
  SUPABASE_SECRET_KEY: string;
}

export function validateEnvironment(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const environment = plainToInstance(EnvironmentVariables, config);
  const errors = validateSync(environment);
  if (errors.length > 0) {
    throw new Error(errors.toString());
  }
  return environment;
}
