-- Migration for ContextGhost Supabase memory store

-- Enable the pgvector extension if it is not already installed
create extension if not exists vector;

-- Create the memories table.  Each note belongs to a tenant and has an
-- associated 1536‑dimensional vector embedding.  A creation timestamp
-- is stored to support ordering or retention policies.
create table if not exists memories (
  id bigserial primary key,
  tenant text not null,
  note text not null,
  meta jsonb default '{}'::jsonb,
  embedding vector(1536) not null,
  created_at timestamptz default now()
);

create index if not exists memories_tenant_idx on memories (tenant);

-- Create an ivfflat index on the embedding column for cosine distance
-- searching.  Adjust `lists` depending on your dataset size.
create index if not exists memories_embedding_idx on memories using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- Define a helper function to perform similarity search.  This function
-- accepts a tenant, an embedding vector and a match count and returns
-- the top K notes ordered by cosine distance.  Supabase exposes this
-- function via the RPC endpoint for use in the worker.
create or replace function match_memories(
  tenant text,
  embedding vector(1536),
  match_k int
)
returns table (
  id bigint,
  note text,
  meta jsonb
)
language sql stable as $$
  select id, note, meta
  from memories
  where memories.tenant = match_memories.tenant
  order by memories.embedding <=> match_memories.embedding
  limit match_k;
$$;

-- Role based access control (RLS) can be enabled later to restrict
-- tenants to their own data.  For launch day the service key is used
-- so RLS is disabled.