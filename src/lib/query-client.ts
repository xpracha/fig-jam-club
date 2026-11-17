import { environmentManager, QueryClient } from "@tanstack/react-query";

const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // With SSR, avoid refetching immediately on the client after hydration.
        staleTime: 60 * 1000,
      },
    },
  });

let browserQueryClient: QueryClient | undefined;

/**
 * Server: always a fresh client, so data is never shared between requests.
 * Browser: a singleton, so React suspending during the initial render
 * does not throw the client away.
 */
export const getQueryClient = () => {
  if (environmentManager.isServer()) {
    return makeQueryClient();
  }
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
};
