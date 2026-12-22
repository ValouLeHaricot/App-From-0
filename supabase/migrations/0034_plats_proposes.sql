-- Espace coach : le coach propose des plats (recettes ou aliments) a son client, repas par repas, pour une journee.
-- Les valeurs sont copiees au moment de la proposition : le client les ajoute a son journal d'un geste.
create table if not exists public.plats_proposes (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null references auth.users (id) on delete cascade,
  jour date not null,
  moment text not null check (moment in ('petit_dejeuner', 'collation_matin', 'dejeuner', 'collation', 'diner')),
  aliment_id uuid references public.aliments (id) on delete set null,
  nom text not null check (length(nom) between 1 and 200),
  grammes numeric(6, 1) not null check (grammes > 0 and grammes <= 5000),
  kcal numeric(7, 1) not null check (kcal >= 0),
  proteines numeric(6, 1) not null default 0 check (proteines >= 0),
  glucides numeric(6, 1) not null default 0 check (glucides >= 0),
  lipides numeric(6, 1) not null default 0 check (lipides >= 0),
  cree_le timestamptz not null default now(),
  check (coach_id <> client_id)
);
create index if not exists plats_proposes_client on public.plats_proposes (client_id, jour);
alter table public.plats_proposes enable row level security;
create policy plats_proposes_lecture on public.plats_proposes for select to authenticated
  using (client_id = auth.uid() or coach_id = auth.uid());
create policy plats_proposes_pose on public.plats_proposes for insert to authenticated
  with check (coach_id = auth.uid() and public.est_coach_de(client_id));
create policy plats_proposes_retrait on public.plats_proposes for delete to authenticated
  using (coach_id = auth.uid());
grant select, insert, delete on public.plats_proposes to authenticated;
