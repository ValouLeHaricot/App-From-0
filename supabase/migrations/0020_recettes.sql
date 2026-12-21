-- Livre de recettes : recettes (publiables dans le fil), ingredients de la bibliotheque, recettes enregistrees.
create table if not exists public.recettes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom text not null check (length(nom) between 1 and 120),
  photo_url text check (length(photo_url) <= 500),
  portions int not null default 1 check (portions between 1 and 50),
  temps_min int check (temps_min between 0 and 1440),
  etapes text not null default '' check (length(etapes) <= 5000),
  partagee boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists recettes_auteur on public.recettes (user_id, cree_le desc);

create table if not exists public.recette_ingredients (
  id uuid primary key default gen_random_uuid(),
  recette_id uuid not null references public.recettes (id) on delete cascade,
  ordre int not null default 0,
  aliment_id uuid references public.aliments (id) on delete set null,
  nom text not null check (length(nom) between 1 and 200),
  grammes numeric(6, 1) not null check (grammes > 0 and grammes <= 10000),
  kcal numeric(7, 1) not null check (kcal >= 0),
  proteines numeric(6, 1) not null default 0 check (proteines >= 0),
  glucides numeric(6, 1) not null default 0 check (glucides >= 0),
  lipides numeric(6, 1) not null default 0 check (lipides >= 0)
);
create index if not exists recette_ingredients_recette on public.recette_ingredients (recette_id, ordre);

create table if not exists public.recettes_livre (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recette_id uuid not null references public.recettes (id) on delete cascade,
  ajoute_le timestamptz not null default now(),
  primary key (user_id, recette_id)
);

alter table public.recettes enable row level security;
alter table public.recette_ingredients enable row level security;
alter table public.recettes_livre enable row level security;

-- Une recette publiee est visible par tous les membres ; sinon par son auteur seulement.
create policy recettes_lecture on public.recettes for select to authenticated using (user_id = auth.uid() or partagee);
create policy recettes_ajout on public.recettes for insert to authenticated with check (user_id = auth.uid());
create policy recettes_modif on public.recettes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy recettes_suppr on public.recettes for delete to authenticated using (user_id = auth.uid());

create policy ingredients_lecture on public.recette_ingredients for select to authenticated
  using (exists (select 1 from public.recettes r where r.id = recette_id and (r.user_id = auth.uid() or r.partagee)));
create policy ingredients_ecriture on public.recette_ingredients for all to authenticated
  using (exists (select 1 from public.recettes r where r.id = recette_id and r.user_id = auth.uid()))
  with check (exists (select 1 from public.recettes r where r.id = recette_id and r.user_id = auth.uid()));

create policy livre_perso on public.recettes_livre for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.recettes, public.recette_ingredients, public.recettes_livre to authenticated;
