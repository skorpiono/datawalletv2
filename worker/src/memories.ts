import { embed } from './embeddings';
import { getConfig } from './config';
import { createClient } from '@supabase/supabase-js';

// Utility to get a Supabase client.  We do not cache here because
// insertion operations may be infrequent.
function getClient(env: any) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_KEY are required');
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function handlePostMemory(request: Request, env: any): Promise<Response> {
  try {
    const { tenant, note, meta } = await request.json();
    if (!tenant || !note) {
      return new Response(JSON.stringify({ error: 'tenant and note are required' }), { status: 400, headers: corsHeaders() });
    }
    const embedding = await embed(note, env);
    const client = getClient(env);
    const { data, error } = await client.from('memories').insert([{ tenant, note, meta: meta || {}, embedding }]).select('id');
    if (error) {
      throw error;
    }
    return new Response(JSON.stringify({ ok: true, id: data?.[0]?.id }), { headers: corsHeaders() });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: corsHeaders() });
  }
}

export async function handlePostBulk(request: Request, env: any): Promise<Response> {
  try {
    const body = await request.json();
    const tenant: string = body.tenant;
    const notes: Array<{ note: string; meta?: any }> = body.notes;
    if (!tenant || !Array.isArray(notes) || !notes.length) {
      return new Response(JSON.stringify({ error: 'tenant and notes[] are required' }), { status: 400, headers: corsHeaders() });
    }
    // Compute embeddings in parallel.
    const embeddings = await Promise.all(notes.map((n) => embed(n.note, env)));
    const rows = notes.map((n, i) => ({ tenant, note: n.note, meta: n.meta || {}, embedding: embeddings[i] }));
    const client = getClient(env);
    const { error } = await client.from('memories').insert(rows);
    if (error) {
      throw error;
    }
    return new Response(JSON.stringify({ ok: true, inserted: rows.length }), { headers: corsHeaders() });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: corsHeaders() });
  }
}

export async function handleSearch(request: Request, env: any): Promise<Response> {
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get('q');
    const tenant = url.searchParams.get('tenant') || getConfig(env).tenant_default;
    if (!q) {
      return new Response(JSON.stringify({ error: 'q parameter required' }), { status: 400, headers: corsHeaders() });
    }
    const embedding = await embed(q, env);
    const { top_k } = getConfig(env);
    // Use queryTopK from vector.ts rather than duplicating logic.
    const { queryTopK } = await import('./vector');
    const notes = await queryTopK(env, tenant!, embedding, top_k);
    return new Response(JSON.stringify({ results: notes }), { headers: corsHeaders() });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: corsHeaders() });
  }
}

function corsHeaders() {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };
}