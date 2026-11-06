import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Empêche `next dev` d'écrire un fichier AGENTS.md dans le projet :
  // le dépôt ne contient que les fichiers du produit.
  agentRules: false,
};

export default nextConfig;
