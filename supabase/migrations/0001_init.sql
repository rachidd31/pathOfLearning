-- One document table that backs the app's doc/collection store (src/lib/store.ts).
-- Paths: data/users/<uid>/state, data/users/<uid>/lists/sessions/<id>, builds/<uid>
create table if not exists public.docs (
  path        text primary key,
  collection  text not null,
  owner       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data        jsonb,
  updated_at  timestamptz not null default now()
);
create index if not exists docs_collection_idx on public.docs (collection);

alter table public.docs enable row level security;

-- Your own documents: full access.
create policy "own docs" on public.docs
  for all using (owner = auth.uid())
  with check (
    owner = auth.uid()
    and (collection <> 'builds' or path = 'builds/' || auth.uid()::text)
    and (path not like 'data/users/%' or path like 'data/users/' || auth.uid()::text || '/%')
  );

-- Shared talent builds: every signed-in user can read builds/*; each user writes only builds/<own uid>.
create policy "read shared builds" on public.docs
  for select using (collection = 'builds' and auth.role() = 'authenticated');
