/**
 * Simple logging helpers.  These functions record minimal information
 * about requests without storing raw prompts.  Only hashed thread IDs
 * and timing information are logged.
 */

export async function logEnrich(env: any, data: { thread_id: string; tenant: string; took_ms: number; prompt_len: number; ctx_len: number }): Promise<void> {
  const { thread_id, tenant, took_ms, prompt_len, ctx_len } = data;
  const threadHash = await hashString(thread_id || '');
  const entry = {
    ts: new Date().toISOString(),
    tenant,
    took_ms,
    prompt_len,
    ctx_len,
    thread_hash: threadHash,
  };
  // In Cloudflare workers console.log writes to logs; these are
  // privacy safe because they exclude raw text.
  console.log(JSON.stringify(entry));
}

async function hashString(str: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  const arr = Array.from(new Uint8Array(buf));
  return arr.map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}