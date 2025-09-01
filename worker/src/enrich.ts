import { embed } from './embeddings';
import { queryTopK } from './vector';
import { getConfig } from './config';

/**
 * Build a compact context string from the returned memories.  Each note
 * is turned into a bullet prefixed with "- fact:".  The output is
 * trimmed to stay within `maxTokens` approximated by word count.  A
 * list of IDs is appended at the end.
 */
function buildCompactContext(notes: { id: number; note: string; meta: any }[], maxTokens: number): { text: string; ids: string[] } {
  if (!notes.length) {
    return { text: 'Context: none', ids: [] };
  }
  const bullets: string[] = [];
  const ids: string[] = [];
  let tokens = 0;
  for (const note of notes) {
    const fact = note.note.replace(/\s+/g, ' ').trim();
    const bullet = `- fact: ${fact}`;
    const wordCount = bullet.split(/\s+/).length;
    if (tokens + wordCount > maxTokens) break;
    tokens += wordCount;
    bullets.push(bullet);
    ids.push(`m#${note.id}`);
  }
  const text = `Context:\n${bullets.join('\n')}\nids: ${ids.join(', ')}`;
  return { text, ids };
}

export async function handleEnrich(request: Request, env: any): Promise<Response> {
  const start = Date.now();
  let body: any = {};
  try {
    body = await request.json();
  } catch {}
  const prompt: string = (body.prompt || '').toString();
  const thread_id: string = (body.thread_id || '').toString();
  const url: string = (body.url || '').toString();
  const config = getConfig(env);
  const tenant: string = (body.tenant || config.tenant_default || 'default').toString();
  // If disabled return raw prompt.
  if (!config.enabled) {
    const response = { prompt_enriched: prompt, took_ms: 0, hits: [] };
    return new Response(JSON.stringify(response), { headers: corsHeaders() });
  }
  try {
    const embedding = await embed(prompt, env);
    let notes: { id: number; note: string; meta: any }[] = [];
    if (config.use_supabase) {
      notes = await queryTopK(env, tenant, embedding, config.top_k);
    }
    const { text: contextText, ids } = buildCompactContext(notes, config.max_ctx_tokens);
    const prompt_enriched = `${prompt}\n\n${contextText}`;
    const took_ms = Date.now() - start;
    const response = { prompt_enriched, took_ms, hits: ids };
    return new Response(JSON.stringify(response), { headers: corsHeaders() });
  } catch (e) {
    // On any error, fall back to no context.
    const response = { prompt_enriched: `${prompt}\n\nContext: none`, took_ms: 0, hits: [] };
    return new Response(JSON.stringify(response), { headers: corsHeaders() });
  }
}

function corsHeaders() {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };
}