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

export async function getInstagramToken() {
  try {
    const saved = await store().get(TOKEN_KEY, { type: 'json', consistency: 'strong' }) as StoredToken | null;
    if (saved?.accessToken) return saved.accessToken;
  } catch (error) {
    console.warn('Instagram token store is not available; using environment token.', error);
  }

  return process.env.INSTAGRAM_ACCESS_TOKEN || null;
}

export async function saveInstagramToken(token: StoredToken) {
  await store().setJSON(TOKEN_KEY, token);
}

export async function getCachedInstagramFeed() {
  try {
    return await store().get(FEED_KEY, { type: 'json', consistency: 'strong' }) as StoredFeed | null;
  } catch (error) {
    console.warn('Instagram feed cache is not available.', error);
    return null;
  }
}

export async function saveInstagramFeed(data: unknown[]) {
  const cached: StoredFeed = { data, cachedAt: new Date().toISOString() };
  await store().setJSON(FEED_KEY, cached);
}
