import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// Adresse de l'API. Variable du serveur, sans le préfixe NEXT_PUBLIC_ : elle n'atteint
// jamais le navigateur. En local, l'API écoute sur le port 3001.
const apiUrl = process.env.API_URL ?? 'http://localhost:3001';

const nextConfig: NextConfig = {
  // Empêchent `next dev` d'écrire des instructions pour agents d'IA dans un fichier AGENTS.md :
  // le dépôt ne contient que les fichiers du produit.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // Le navigateur appelle l'API sur le domaine du front (/api/…) et Next.js relaie l'appel :
  // le cookie de session reste celui du site, jamais un cookie tiers.
  rewrites() {
    return [{ source: '/api/:path*', destination: `${apiUrl}/:path*` }];
  },
};

// Relie next-intl à sa configuration, src/i18n/request.ts.
const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
