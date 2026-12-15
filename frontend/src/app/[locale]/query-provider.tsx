'use client';

import {
  environmentManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import type { ReactNode } from 'react';

// Dans le navigateur, un seul client de requêtes pour toute la visite : ses données restent
// en mémoire d'un écran à l'autre. Au build, chaque page reçoit un client neuf
// (motif de la documentation de TanStack Query pour l'App Router).
let browserQueryClient: QueryClient | undefined;

function getQueryClient(): QueryClient {
  if (environmentManager.isServer()) {
    return new QueryClient();
  }
  if (browserQueryClient === undefined) {
    browserQueryClient = new QueryClient();
  }
  return browserQueryClient;
}

export default function QueryProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      {children}
    </QueryClientProvider>
  );
}
