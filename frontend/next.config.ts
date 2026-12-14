import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Empêchent `next dev` d'écrire des instructions pour agents d'IA dans un fichier AGENTS.md :
  // le dépôt ne contient que les fichiers du produit.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
