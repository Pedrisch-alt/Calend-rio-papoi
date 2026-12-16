-- Lista de filmes do casal (rode uma vez no SQL Editor do Supabase)
create table if not exists public.movies (
  id text primary key,
  title text not null,
  watched boolean not null default false,
  created_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.movies enable row level security;
drop policy if exists movies_all on public.movies;
create policy movies_all on public.movies for all to authenticated using (true) with check (true);
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.movies to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.movies;
exception when duplicate_object then null; end $$;
