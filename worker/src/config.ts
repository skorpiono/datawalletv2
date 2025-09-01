export interface WorkerConfig {
  enabled: boolean;
  timeout_ms: number;
  top_k: number;
  max_ctx_tokens: number;
  tenant_default: string;
  use_supabase: boolean;
}

/**
 * Derive a configuration object from the environment variables.  Cloudflare
 * injects environment bindings into the `env` argument at runtime.
 */
export function getConfig(env: any): WorkerConfig {
  return {
    enabled: env.ENABLED !== undefined ? env.ENABLED.toString() !== 'false' && env.ENABLED.toString() !== '0' : true,
    timeout_ms: env.TIMEOUT_MS ? parseInt(env.TIMEOUT_MS.toString(), 10) : 1200,
    top_k: env.TOP_K ? parseInt(env.TOP_K.toString(), 10) : 8,
    max_ctx_tokens: env.MAX_CTX_TOKENS ? parseInt(env.MAX_CTX_TOKENS.toString(), 10) : 700,
    tenant_default: env.TENANT_DEFAULT || 'default',
    use_supabase: env.USE_SUPABASE !== undefined ? env.USE_SUPABASE.toString() !== 'false' && env.USE_SUPABASE.toString() !== '0' : true,
  };
}