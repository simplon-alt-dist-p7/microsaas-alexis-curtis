import { plainToInstance } from 'class-transformer';
import { IsString, Matches, validateSync } from 'class-validator';

// Les variables d'environnement dont l'API a besoin. Elles sont vérifiées au démarrage :
// s'il en manque une, ou si elle est mal formée, l'API refuse de démarrer.
class EnvironmentVariables {
  @IsString()
  @Matches(/^postgresql:\/\//)
  DATABASE_URL: string;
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
