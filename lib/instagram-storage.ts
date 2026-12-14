import { getStore } from '@netlify/blobs';

const STORE_NAME = 'instagram-sync';
const STORE_REGION = 'eu-central-1';
const TOKEN_KEY = 'access-token';
const FEED_KEY = 'last-successful-feed';

export type StoredToken = {
  accessToken: string;
  refreshedAt: string;
  expiresAt?: string;
};

export type StoredFeed = {
  data: unknown[];
  cachedAt: string;
};

function store() {
  return getStore({ name: STORE_NAME, region: STORE_REGION });
}

async function within<T>(promise: Promise<T>, milliseconds: number, label: string) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error(`${label} timed out.`)), milliseconds);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

export async function getInstagramToken() {
  try {
    const saved = await within(
      store().get(TOKEN_KEY, { type: 'json' }) as Promise<StoredToken | null>,
      2000,
      'Instagram token read',
    );
    if (saved?.accessToken) return saved.accessToken;
  } catch (error) {
    console.warn('Instagram token store is not available; using environment token.', error);
  }

  return process.env.INSTAGRAM_ACCESS_TOKEN || null;
}

export async function saveInstagramToken(token: StoredToken) {
  await within(store().setJSON(TOKEN_KEY, token), 4000, 'Instagram token write');
}

export async function getCachedInstagramFeed() {
  try {
    return await within(
      store().get(FEED_KEY, { type: 'json' }) as Promise<StoredFeed | null>,
      2000,
      'Instagram feed cache read',
    );
  } catch (error) {
    console.warn('Instagram feed cache is not available.', error);
    return null;
  }
}

export async function saveInstagramFeed(data: unknown[]) {
  const cached: StoredFeed = { data, cachedAt: new Date().toISOString() };
  await within(store().setJSON(FEED_KEY, cached), 3000, 'Instagram feed cache write');
}
