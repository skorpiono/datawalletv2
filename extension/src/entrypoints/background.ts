import { defineBackground } from '#imports';
import { getWorkerUrl, getRemoteConfig } from '../lib/config';

export default defineBackground(() => {
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === 'ENRICH') {
      handleEnrich(msg.payload).then((result) => sendResponse(result));
      return true; // keep the channel open for async response
    }
    return undefined;
  });

  async function handleEnrich(payload: {
    prompt: string;
    thread_id: string;
    url: string;
    tenant?: string;
  }): Promise<any> {
    const workerUrl = getWorkerUrl();

    let config: {
      enabled: boolean;
      timeout_ms: number;
      top_k: number;
      max_ctx_tokens: number;
      tenant_default: string;
      use_supabase: boolean;
    };

    try {
      config = await getRemoteConfig();
    } catch {
      // Safe defaults if /config fails
      config = {
        enabled: true,
        timeout_ms: 1200,
        top_k: 8,
        max_ctx_tokens: 700,
        tenant_default: 'default',
        use_supabase: true,
      };
    }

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
    const timeout = Math.max(200, config.timeout_ms || 1200);
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const res = await fetch(`${workerUrl}/enrich`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`bad status ${res.status}`);
      return await res.json();
    } catch {
      clearTimeout(timer);
      return {
        prompt_enriched: `${payload.prompt}\n\nContext: none`,
        took_ms: 0,
        hits: [],
      };
    }
  }
});
