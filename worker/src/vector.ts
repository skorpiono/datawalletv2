import { createClient, SupabaseClient } from '@supabase/supabase-js';

let cached: SupabaseClient | undefined;

/**
 * Lazily create and return a Supabase client using service key auth.
 */
function getClient(env: any): SupabaseClient {
  if (!cached) {
    const url = env.SUPABASE_URL;
    const key = env.SUPABASE_SERVICE_KEY;
    if (!url || !key) {
      throw new Error('SUPABASE_URL and SUPABASE_SERVICE_KEY must be set');
    }
    cached = createClient(url, key, { auth: { persistSession: false } });
  }
  return cached;
}

/**
 * Query the `match_memories` function to find the top K most similar
 * memories for a given embedding and tenant.  The SQL is defined in
 * `db/migration.sql`.  If an error occurs the function returns an empty
 * array.
 */
export async function queryTopK(env: any, tenant: string, embedding: number[], k: number): Promise<{ id: number; note: string; meta: any }[]> {
  try {
    const client = getClient(env);
    const { data, error } = await client.rpc('match_memories', {
      tenant,
      embedding,
      match_k: k,
    });
    if (error) {
      console.error('Supabase error', error);
      return [];
    }
    return data || [];
  } catch (e) {
    console.error('queryTopK error', e);
    return [];
  }
}