-- Étape 1 : tables de l'app (séances, suivi, abonnements, invitations).

create table public.invitations (
  code text primary key,
  actif boolean not null default true
);

create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  prenom text not null default '',
  sexe text not null default 'autre' check (sexe in ('femme', 'homme', 'autre')),
  est_coach boolean not null default false,
  theme text not null default 'clair' check (theme in ('clair', 'sombre', 'rose')),
  photo_url text,
  poids_depart numeric(5, 1),
  poids_objectif numeric(5, 1),
  cree_le timestamptz not null default now()
);

create table public.exercices (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  nom_en text,
  description text not null default '',
  type text not null check (type in ('reps_poids', 'poids_du_corps', 'duree', 'distance_duree')),
  muscles text[] not null default '{}',
  materiel text,
  image_url text,
  createur uuid references auth.users (id) on delete cascade,
  source_id text unique
);
create index exercices_nom_idx on public.exercices (lower(nom));

create table public.modeles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom text not null,
  cree_le timestamptz not null default now()
);

create table public.modeles_exercices (
  id uuid primary key default gen_random_uuid(),
  modele_id uuid not null references public.modeles (id) on delete cascade,
  exercice_id uuid not null references public.exercices (id) on delete cascade,
  ordre int not null,
  repos_s int not null default 90,
  series jsonb not null default '[]'::jsonb
);
create index modeles_exercices_modele_idx on public.modeles_exercices (modele_id);

create table public.programme (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  jour smallint not null check (jour between 0 and 6),
  modele_id uuid references public.modeles (id) on delete set null,
  primary key (user_id, jour)
);

create table public.seances_faites (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  modele_id uuid references public.modeles (id) on delete set null,
  nom text not null,
  debut timestamptz not null,
  fin timestamptz,
  partagee boolean not null default false,
  importee boolean not null default false,
  records_battus int not null default 0
);
create index seances_faites_user_idx on public.seances_faites (user_id, debut desc);
create index seances_faites_partagees_idx on public.seances_faites (debut desc) where partagee;

create table public.series_faites (
  id uuid primary key default gen_random_uuid(),
  seance_id uuid not null references public.seances_faites (id) on delete cascade,
  exercice_id uuid not null references public.exercices (id) on delete cascade,
  numero int not null,
  reps int,
  poids numeric(6, 2),
  duree_s int,
  distance_m int,
  note text,
  unique (seance_id, exercice_id, numero)
);
create index series_faites_exercice_idx on public.series_faites (exercice_id);

create table public.pesees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  kg numeric(5, 1) not null
);

create table public.mensurations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  valeurs jsonb not null default '{}'::jsonb
);

create table public.regles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  debut date not null,
  fin date,
  check (fin is null or fin >= debut)
);

create table public.abonnements (
  suiveur uuid not null references auth.users (id) on delete cascade,
  suivi uuid not null references auth.users (id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (suiveur, suivi),
  check (suiveur <> suivi)
);
create index abonnements_suivi_idx on public.abonnements (suivi);
