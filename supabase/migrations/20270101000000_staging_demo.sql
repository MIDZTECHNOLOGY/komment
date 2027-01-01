-- Fictional pilot data only. The Netlify function uses a server-only Supabase key.
-- Do not grant anon/authenticated access to this global demo snapshot table.
create table if not exists public.komment_demo_state (
  singleton text primary key check (singleton = 'pilot'),
  revision bigint not null default 0,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.komment_demo_state enable row level security;
revoke all on table public.komment_demo_state from anon, authenticated;
grant select, insert, update on table public.komment_demo_state to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'komment-demo-media',
  'komment-demo-media',
  false,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'audio/mp4', 'audio/aac', 'audio/wav', 'audio/x-caf', 'audio/3gpp', 'audio/webm', 'audio/mpeg']
)
on conflict (id) do update
set name = excluded.name,
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
