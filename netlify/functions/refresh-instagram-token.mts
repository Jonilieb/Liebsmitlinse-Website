import type { Config } from '@netlify/functions';
import { getInstagramToken, saveInstagramToken } from '../../lib/instagram-storage';

type RefreshResponse = {
  access_token?: string;
  expires_in?: number;
  error?: { message?: string };
};

export default async () => {
  const currentToken = await getInstagramToken();
  if (!currentToken) throw new Error('INSTAGRAM_ACCESS_TOKEN is missing.');

  const url = new URL('https://graph.instagram.com/refresh_access_token');
  url.searchParams.set('grant_type', 'ig_refresh_token');
  url.searchParams.set('access_token', currentToken);

  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  const payload = await response.json() as RefreshResponse;
  if (!response.ok || payload.error || !payload.access_token) {
    throw new Error(payload.error?.message || `Instagram token refresh failed with status ${response.status}.`);
  }

  const refreshedAt = new Date();
  const expiresAt = payload.expires_in
    ? new Date(refreshedAt.getTime() + payload.expires_in * 1000).toISOString()
    : undefined;

  await saveInstagramToken({
    accessToken: payload.access_token,
    refreshedAt: refreshedAt.toISOString(),
    expiresAt,
  });

  console.log('Instagram access token refreshed successfully.', { refreshedAt: refreshedAt.toISOString(), expiresAt });
  return new Response(null, { status: 204 });
};

// Weekly provides several retries before the refreshed 60-day token can expire.
export const config: Config = {
  schedule: '15 3 * * 0',
};
