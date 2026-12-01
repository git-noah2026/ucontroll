-- U+Controll: Ordner und Notizen pro Benutzer:in, abgesichert über Row Level Security.

create table if not exists public.folders (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  name text not null default '',
  parent_id text,
  position double precision not null default 0,
  purged boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null,
  title text not null default '',
  folder_id text,
  content jsonb,
  tags text[] not null default '{}',
  favorite boolean not null default false,
  deleted_at timestamptz,
  purged boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  server_updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists folders_sync_idx on public.folders (user_id, server_updated_at);
create index if not exists notes_sync_idx on public.notes (user_id, server_updated_at);

-- Der Sync-Cursor wird immer vom Server gesetzt, nie vom Gerät.
create or replace function public.touch_server_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.server_updated_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists folders_touch on public.folders;
create trigger folders_touch before insert or update on public.folders
  for each row execute function public.touch_server_updated_at();

drop trigger if exists notes_touch on public.notes;
create trigger notes_touch before insert or update on public.notes
  for each row execute function public.touch_server_updated_at();

alter table public.folders enable row level security;
alter table public.notes enable row level security;

drop policy if exists "folders: eigene lesen" on public.folders;
drop policy if exists "folders: eigene anlegen" on public.folders;
drop policy if exists "folders: eigene ändern" on public.folders;
drop policy if exists "folders: eigene löschen" on public.folders;
create policy "folders: eigene lesen" on public.folders for select to authenticated using ((select auth.uid()) = user_id);
create policy "folders: eigene anlegen" on public.folders for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "folders: eigene ändern" on public.folders for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "folders: eigene löschen" on public.folders for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "notes: eigene lesen" on public.notes;
drop policy if exists "notes: eigene anlegen" on public.notes;
drop policy if exists "notes: eigene ändern" on public.notes;
drop policy if exists "notes: eigene löschen" on public.notes;
create policy "notes: eigene lesen" on public.notes for select to authenticated using ((select auth.uid()) = user_id);
create policy "notes: eigene anlegen" on public.notes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "notes: eigene ändern" on public.notes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "notes: eigene löschen" on public.notes for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.folders to authenticated;
grant select, insert, update, delete on public.notes to authenticated;
