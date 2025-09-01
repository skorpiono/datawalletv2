# ContextGhost Worker

This Cloudflare Worker exposes endpoints to manage user memories and enrich prompts for the ContextGhost browser extension.  It stores notes in a Supabase Postgres table with pgvector embeddings and uses the OpenAI embeddings API to convert free‑form text into vectors.

## Endpoints

| Method & path      | Description                                                  |
|--------------------|--------------------------------------------------------------|
| **GET /healthz**   | Returns `{ ok: true }` to indicate the service is running.   |
| **GET /config**    | Returns feature flags and settings derived from environment. |
| **POST /memories** | Inserts a single note.  Body: `{ tenant, note, meta? }`.     |
| **POST /memories/bulk** | Inserts many notes at once.  Body: `{ tenant, notes: [ { note, meta? } ] }`. |
| **GET /memories/search** | Debug search.  Query params: `q` and `tenant`. Returns matching notes. |
| **POST /enrich**   | Enriches a prompt with context from Supabase.  Body: `{ prompt, thread_id, url, tenant? }`. |

## Environment variables

- `OPENAI_API_KEY` – secret for the OpenAI embeddings API.
- `SUPABASE_URL` – your Supabase project URL.
- `SUPABASE_SERVICE_KEY` – service role key from Supabase; stored as a secret.
- `TENANT_DEFAULT` – default tenant identifier.
- `ENABLED` – if set to `false` or `0` the worker will bypass enrichment.
- `TIMEOUT_MS` – maximum time in milliseconds to wait for enrichment.
- `TOP_K` – number of memories to fetch for context.
- `MAX_CTX_TOKENS` – approximate maximum words allowed in the context block.
- `USE_SUPABASE` – set to `false` to disable querying Supabase.

## Development

Install dependencies and run the worker locally with Wrangler:

```sh
pnpm i
wrangler dev
```

Before publishing you must set the secrets:

```sh
wrangler secret put OPENAI_API_KEY
wrangler secret put SUPABASE_SERVICE_KEY
```

Then deploy with `wrangler publish`.