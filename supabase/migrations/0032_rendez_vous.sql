-- Espace coach : l'agenda des rendez-vous. Le coach pose un rendez-vous avec un de ses clients, a une heure precise.
-- Une « seance » renvoie a une seance (modele) ; un « accompagnement » est un point, un bilan ou un appel.
create table if not exists public.rendez_vous (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id uuid not null references auth.users (id) on delete cascade,
  debut timestamptz not null,
  duree_min int not null default 60 check (duree_min between 10 and 600),
  genre text not null check (genre in ('seance', 'accompagnement')),
  modele_id uuid references public.modeles (id) on delete set null,
  note text check (char_length(note) <= 300),
  cree_le timestamptz not null default now(),
  check (coach_id <> client_id)
);
create index if not exists rendez_vous_coach on public.rendez_vous (coach_id, debut);
create index if not exists rendez_vous_client on public.rendez_vous (client_id, debut);
alter table public.rendez_vous enable row level security;

create policy rendez_vous_lecture on public.rendez_vous for select to authenticated
  using (coach_id = auth.uid() or client_id = auth.uid());
create policy rendez_vous_pose on public.rendez_vous for insert to authenticated
  with check (coach_id = auth.uid() and public.est_coach_de(client_id));
create policy rendez_vous_modif on public.rendez_vous for update to authenticated
  using (coach_id = auth.uid()) with check (coach_id = auth.uid() and public.est_coach_de(client_id));
create policy rendez_vous_retrait on public.rendez_vous for delete to authenticated
  using (coach_id = auth.uid());
grant select, insert, update, delete on public.rendez_vous to authenticated;
