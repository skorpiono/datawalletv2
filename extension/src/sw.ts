import { getWorkerUrl, getRemoteConfig } from './lib/config';

// Handle messages sent from the content script.  The ENRICH message
// triggers a call to the Worker to fetch configuration and enrich the
// prompt text.  All network requests happen in the service worker to
// avoid exposing the OpenAI API key in the content script.

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'ENRICH') {
    handleEnrich(msg.payload).then((result) => {
      sendResponse(result);
    });
    // Return true to keep the message channel open for async response.
    return true;
  }
  return undefined;
});

/**
 * Perform prompt enrichment by calling the Worker.  If the Worker is
 * disabled or returns an error the original prompt is returned with
 * "Context: none" appended.  A configurable timeout ensures that
 * requests do not block the UI for too long.
 */
async function handleEnrich(payload: { prompt: string; thread_id: string; url: string; tenant?: string }): Promise<any> {
  const workerUrl = getWorkerUrl();
  let config;
  try {
    config = await getRemoteConfig();
  } catch {
    config = { enabled: true, timeout_ms: 1200, top_k: 8, max_ctx_tokens: 700, tenant_default: 'default', use_supabase: true };
  }
  // If disabled, just return the original prompt.
  if (!config.enabled) {
    return { prompt_enriched: payload.prompt, took_ms: 0, hits: [] };
  }
  const body = {
    prompt: payload.prompt,
    thread_id: payload.thread_id,
    url: payload.url,
    tenant: payload.tenant || config.tenant_default,
  };
  const controller = new AbortController();
  const timeout = config.timeout_ms || 1200;
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(`${workerUrl}/enrich`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error('bad status');
    }
    const json = await res.json();
    return json;
  } catch {
    clearTimeout(timer);
    return { prompt_enriched: `${payload.prompt}\n\nContext: none`, took_ms: 0, hits: [] };
  }
}