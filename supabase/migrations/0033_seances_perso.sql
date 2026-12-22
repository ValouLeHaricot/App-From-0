-- Espace coach : seances personnalisees. Le coach cree une seance (modele) pour un client precis ; seul ce client la voit.
alter table public.modeles add column if not exists pour_client uuid references auth.users (id) on delete cascade;
create index if not exists modeles_pour_client on public.modeles (pour_client) where pour_client is not null;

-- Le client lit les seances generales de son coach et celles faites pour lui, pas celles des autres clients.
drop policy if exists modeles_du_coach on public.modeles;
create policy modeles_du_coach on public.modeles for select to authenticated
  using (public.est_mon_coach(user_id) and (pour_client is null or pour_client = auth.uid()));
drop policy if exists modeles_exercices_du_coach on public.modeles_exercices;
create policy modeles_exercices_du_coach on public.modeles_exercices for select to authenticated
  using (exists (select 1 from public.modeles m where m.id = modele_id and public.est_mon_coach(m.user_id)
    and (m.pour_client is null or m.pour_client = auth.uid())));

-- On ne cree une seance personnalisee que pour un de ses clients.
create policy modeles_pour_mon_client on public.modeles as restrictive for insert to authenticated
  with check (pour_client is null or public.est_coach_de(pour_client));
create policy modeles_pour_mon_client_modif on public.modeles as restrictive for update to authenticated
  with check (pour_client is null or public.est_coach_de(pour_client));
