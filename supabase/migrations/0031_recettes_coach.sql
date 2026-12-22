-- Espace coach (lot 5) : le coach donne une de ses recettes a un client ; le client la lit meme si elle n'est pas publiee.
create table if not exists public.recettes_donnees (
  recette_id uuid not null references public.recettes (id) on delete cascade,
  client_id uuid not null references auth.users (id) on delete cascade,
  coach_id uuid not null references auth.users (id) on delete cascade,
  donne_le timestamptz not null default now(),
  primary key (recette_id, client_id)
);
create index if not exists recettes_donnees_client on public.recettes_donnees (client_id);
alter table public.recettes_donnees enable row level security;
create policy recettes_donnees_lecture on public.recettes_donnees for select to authenticated
  using (client_id = auth.uid() or coach_id = auth.uid());
create policy recettes_donnees_don on public.recettes_donnees for insert to authenticated
  with check (coach_id = auth.uid() and public.est_coach_de(client_id)
    and exists (select 1 from public.recettes r where r.id = recette_id and r.user_id = auth.uid()));
create policy recettes_donnees_retrait on public.recettes_donnees for delete to authenticated
  using (client_id = auth.uid() or coach_id = auth.uid());
grant select, insert, delete on public.recettes_donnees to authenticated;

-- Vrai si mon coach m'a donne cette recette.
create or replace function public.recette_donnee(recette uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.recettes_donnees d where d.recette_id = recette and d.client_id = auth.uid())
$$;
revoke all on function public.recette_donnee(uuid) from public, anon;
grant execute on function public.recette_donnee(uuid) to authenticated;

create policy recettes_donnees_client on public.recettes for select to authenticated using (public.recette_donnee(id));
create policy ingredients_donnes_client on public.recette_ingredients for select to authenticated using (public.recette_donnee(recette_id));
