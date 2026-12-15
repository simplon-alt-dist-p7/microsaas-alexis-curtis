import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  // Empêchent `next dev` d'écrire des instructions pour agents d'IA dans un fichier AGENTS.md :
  // le dépôt ne contient que les fichiers du produit.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

// Relie next-intl à sa configuration, src/i18n/request.ts.
const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
