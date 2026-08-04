/**
 * Storefront API client.
 *
 * The Storefront token is a *public* credential — it is scoped to unauthenticated
 * read access and is designed to ship inside client apps, which is why it lives
 * in an EXPO_PUBLIC_ env var. Never put an Admin API token in this app.
 */

import type { ShopifyUserError } from './types';

const DOMAIN = process.env.EXPO_PUBLIC_SHOPIFY_STORE_DOMAIN;
const TOKEN = process.env.EXPO_PUBLIC_SHOPIFY_STOREFRONT_TOKEN;
const API_VERSION = process.env.EXPO_PUBLIC_SHOPIFY_API_VERSION ?? '2026-07';

const TIMEOUT_MS = 12_000;
const MAX_ATTEMPTS = 3;

export class ShopifyError extends Error {
  readonly graphQLErrors: { message: string }[];
  readonly status: number | null;
  /** True when retrying later could plausibly succeed. Drives the retry UI. */
  readonly retryable: boolean;

  constructor(
    message: string,
    opts: { graphQLErrors?: { message: string }[]; status?: number | null; retryable?: boolean } = {},
  ) {
    super(message);
    this.name = 'ShopifyError';
    this.graphQLErrors = opts.graphQLErrors ?? [];
    this.status = opts.status ?? null;
    this.retryable = opts.retryable ?? false;
  }
}

export const isConfigured = Boolean(DOMAIN && TOKEN);

/** Narrows the module-level env vars, with a message aimed at whoever set up the build. */
function requireConfig(): { domain: string; token: string } {
  if (!DOMAIN || !TOKEN) {
    throw new ShopifyError(
      'Shopify is not configured. Copy .env.example to .env and fill in ' +
        'EXPO_PUBLIC_SHOPIFY_STORE_DOMAIN and EXPO_PUBLIC_SHOPIFY_STOREFRONT_TOKEN.',
    );
  }
  return { domain: DOMAIN, token: TOKEN };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type GraphQLResponse<T> = {
  data?: T;
  errors?: { message: string; extensions?: { code?: string } }[];
};

/**
 * Execute a Storefront GraphQL operation.
 *
 * Retries network failures and 5xx/429 with exponential backoff. Does not retry
 * 4xx (other than 429) — those are our bug, not a blip, and retrying just
 * delays the error the user eventually sees.
 */
export async function storefront<TData, TVars extends object = object>(
  query: string,
  variables?: TVars,
  opts: { signal?: AbortSignal } = {},
): Promise<TData> {
  const { domain, token } = requireConfig();
  const endpoint = `https://${domain}/api/${API_VERSION}/graphql.json`;

  let lastError: ShopifyError | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    // Propagate caller cancellation (screen unmounted, query superseded).
    const onAbort = () => controller.abort();
    opts.signal?.addEventListener('abort', onAbort);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Storefront-Access-Token': token,
          Accept: 'application/json',
        },
        body: JSON.stringify({ query, variables }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const retryable = res.status === 429 || res.status >= 500;
        lastError = new ShopifyError(
          res.status === 429
            ? 'Too many requests. Retrying…'
            : `Storefront request failed (${res.status}).`,
          { status: res.status, retryable },
        );
        if (!retryable) throw lastError;
      } else {
        const json = (await res.json()) as GraphQLResponse<TData>;

        if (json.errors?.length) {
          // GraphQL-level errors are deterministic; retrying will not help.
          throw new ShopifyError(json.errors[0]!.message, {
            graphQLErrors: json.errors,
            status: res.status,
            retryable: false,
          });
        }
        if (!json.data) {
          throw new ShopifyError('Storefront returned no data.', { status: res.status });
        }
        return json.data;
      }
    } catch (err) {
      if (err instanceof ShopifyError) {
        if (!err.retryable) throw err;
        lastError = err;
      } else if (opts.signal?.aborted) {
        throw err; // Caller cancelled — not our problem to retry.
      } else {
        const aborted = (err as Error)?.name === 'AbortError';
        lastError = new ShopifyError(
          aborted ? 'The request timed out.' : 'No internet connection.',
          { retryable: true },
        );
      }
    } finally {
      clearTimeout(timer);
      opts.signal?.removeEventListener('abort', onAbort);
    }

    if (attempt < MAX_ATTEMPTS) {
      await sleep(2 ** (attempt - 1) * 400); // 400ms, 800ms
    }
  }

  throw lastError ?? new ShopifyError('Storefront request failed.');
}

/** Collapse Shopify's `userErrors` array into a single throwable. */
export function throwOnUserErrors(errors: ShopifyUserError[] | undefined, context: string): void {
  if (!errors?.length) return;
  throw new ShopifyError(errors[0]!.message || `${context} failed.`, { retryable: false });
}

/** Storefront IDs are base64-ish GIDs; this is for logging and test fixtures. */
export function idSuffix(gid: string): string {
  return gid.split('/').pop() ?? gid;
}
