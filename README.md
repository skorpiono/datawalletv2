# ContextGhost Supabase

ContextGhost is a browser extension with a Cloudflare Worker backend that enriches your ChatGPT prompts with extra context stored in a Supabase Postgres database using the pgvector extension.  The extension intercepts your messages in the ChatGPT web UI, fetches relevant notes from your own memory store, appends them to your prompt and sends the combined text.

## Quick start

1. **Set up Supabase**: Create a new project and run `db/migration.sql` in its SQL editor to enable `vector` and create the `memories` table and search function.
2. **Configure the Worker**: Copy `worker/wrangler.toml` and set `SUPABASE_URL`, `TENANT_DEFAULT`, `ENABLED`, `TIMEOUT_MS`, `TOP_K`, and `MAX_CTX_TOKENS`.  Use `wrangler secret put OPENAI_API_KEY` and `wrangler secret put SUPABASE_SERVICE_KEY` to add secrets.  Then run `cd worker && pnpm i && wrangler publish` to deploy.
3. **Build the extension**: Navigate to `extension`, install dependencies with `pnpm i`, then run `pnpm dev` for a development build or `pnpm build` for a production build.  Load the unpacked extension from the `.output/chrome-mv3` directory in Chrome.
4. **Add memories**: Use the Worker API to store notes: `curl -X POST "$WORKER_URL/memories" -H "Content-Type: application/json" -d '{"tenant":"default","note":"Tade is building a BCI throat wearable for inner speech.","meta":{"tag":"bio"}}'`.
5. **Use ChatGPT**: Open chat.openai.com (or chatgpt.com) and chat as usual.  When you send a message the extension calls the Worker to append context from your memories.  If the Worker is disabled or times out the original text is sent unchanged.

See individual READMEs in `worker` and `extension` for more details.