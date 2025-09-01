/* Configuration helper for the extension.
 *
 * The Worker URL should be set here.  For development you might run
 * wrangler with `wrangler dev` which will provide a local address
 * (e.g. http://127.0.0.1:8787).  In production replace it with your
 * deployed Cloudflare Worker URL.
 */

// Replace with your deployed Worker URL.  This value is used by the
// background service worker to query the remote API.  Do not end the
// value with a trailing slash.
const WORKER_URL = 'https://contextghost-worker.datawallet.workers.dev';

export function getWorkerUrl(): string {
  return WORKER_URL;
}

interface RemoteConfig {
  enabled: boolean;
  timeout_ms: number;
  max_ctx_tokens: number;
  top_k: number;
  tenant_default: string;
  use_supabase: boolean;
}

/**
 * Retrieve the remote configuration from the Worker.  The result is
 * cached in chrome.storage.local for sixty seconds to avoid frequent
 * network calls.  If the cache is expired or missing the Worker is
 * queried directly.
 */
export async function getRemoteConfig(): Promise<RemoteConfig> {
  const cached = await chrome.storage.local.get('remote-config');
  const now = Date.now();
  if (cached['remote-config'] && cached['remote-config'].expiry > now) {
    return cached['remote-config'].value as RemoteConfig;
  }
  const res = await fetch(`${WORKER_URL}/config`, { method: 'GET' });
  const value: RemoteConfig = await res.json();
  await chrome.storage.local.set({
    'remote-config': {
      value,
      expiry: now + 60_000,
    },
  });
  return value;
}