-- Alimentation (lot A) : objectif kcal dans le profil, bibliotheque d'aliments, journal des repas.

alter table public.profils add column if not exists date_naissance date;
alter table public.profils add column if not exists taille_cm int check (taille_cm between 100 and 250);
alter table public.profils add column if not exists objectif_nutrition text not null default 'maintenir'
  check (objectif_nutrition in ('perdre', 'maintenir', 'prendre'));
alter table public.profils add column if not exists kcal_obj int check (kcal_obj between 800 and 8000);
alter table public.profils add column if not exists proteines_obj int check (proteines_obj between 0 and 600);
alter table public.profils add column if not exists glucides_obj int check (glucides_obj between 0 and 1200);
alter table public.profils add column if not exists lipides_obj int check (lipides_obj between 0 and 500);
grant update (date_naissance, taille_cm, objectif_nutrition, kcal_obj, proteines_obj, glucides_obj, lipides_obj)
  on public.profils to authenticated;

-- Valeurs pour 100 g. code = code-barres, ou ciqual-XXXX pour la base de depart.
create table if not exists public.aliments (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(nom) between 1 and 200),
  marque text check (length(marque) <= 100),
  code text unique check (length(code) <= 40),
  source text not null default 'perso' check (source in ('ciqual', 'perso', 'off')),
  kcal numeric(6, 1) not null check (kcal between 0 and 950),
  proteines numeric(5, 1) not null default 0 check (proteines between 0 and 100),
  glucides numeric(5, 1) not null default 0 check (glucides between 0 and 100),
  lipides numeric(5, 1) not null default 0 check (lipides between 0 and 100),
  createur uuid default auth.uid() references auth.users (id) on delete set null,
  cree_le timestamptz not null default now()
);
create index if not exists aliments_nom on public.aliments (lower(nom));

alter table public.aliments enable row level security;
create policy aliments_lecture on public.aliments for select to authenticated using (true);
create policy aliments_ajout on public.aliments for insert to authenticated
  with check (createur = auth.uid() and source in ('perso', 'off'));
create policy aliments_modif on public.aliments for update to authenticated
  using (createur = auth.uid() and source = 'perso') with check (createur = auth.uid() and source = 'perso');
create policy aliments_suppr on public.aliments for delete to authenticated
  using (createur = auth.uid() and source = 'perso');
grant select, insert, update, delete on public.aliments to authenticated;

-- Journal : une ligne = un aliment mange a un repas. Les valeurs sont copiees pour que l'historique ne bouge pas.
create table if not exists public.repas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  jour date not null,
  moment text not null check (moment in ('petit_dejeuner', 'dejeuner', 'collation', 'diner')),
  aliment_id uuid references public.aliments (id) on delete set null,
  nom text not null check (length(nom) between 1 and 200),
  grammes numeric(6, 1) not null check (grammes > 0 and grammes <= 5000),
  kcal numeric(7, 1) not null check (kcal >= 0),
  proteines numeric(6, 1) not null default 0 check (proteines >= 0),
  glucides numeric(6, 1) not null default 0 check (glucides >= 0),
  lipides numeric(6, 1) not null default 0 check (lipides >= 0),
  cree_le timestamptz not null default now()
);
create index if not exists repas_jour on public.repas (user_id, jour);

alter table public.repas enable row level security;
create policy repas_perso on public.repas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.repas to authenticated;
