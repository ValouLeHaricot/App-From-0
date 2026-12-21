-- Retouches après le premier essai : emoji des séances et exercices favoris.
alter table public.modeles add column if not exists emoji text check (char_length(emoji) <= 16);

create table if not exists public.favoris (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercice_id uuid not null references public.exercices (id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (user_id, exercice_id)
);
alter table public.favoris enable row level security;
drop policy if exists favoris_perso on public.favoris;
create policy favoris_perso on public.favoris for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, delete on public.favoris to authenticated;
