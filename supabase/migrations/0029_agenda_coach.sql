-- Espace coach (lot 3) : agenda. Le client marque ses jours indisponibles ; le coach voit le planning de ses clients et pose des seances sur les jours libres.
alter table public.programme_dates add column if not exists indispo boolean not null default false;
alter table public.programme_dates add column if not exists coach_id uuid references auth.users (id) on delete set null;

-- Vrai si ce membre est mon coach (accepte).
create or replace function public.est_mon_coach(membre uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.coachings c where c.client_id = auth.uid() and c.coach_id = membre and c.statut = 'accepte')
$$;
revoke all on function public.est_mon_coach(uuid) from public, anon;
grant execute on function public.est_mon_coach(uuid) to authenticated;

-- Le coach lit le planning de ses clients.
create policy programme_coach on public.programme for select to authenticated using (public.est_coach_de(user_id));
create policy programme_dates_coach on public.programme_dates for select to authenticated using (public.est_coach_de(user_id));
-- Il pose une seance sur un jour sans ligne, et ne modifie ou retire que ce qu'il a pose.
create policy programme_dates_coach_pose on public.programme_dates for insert to authenticated
  with check (public.est_coach_de(user_id) and coach_id = auth.uid() and not indispo);
create policy programme_dates_coach_modif on public.programme_dates for update to authenticated
  using (public.est_coach_de(user_id) and coach_id = auth.uid())
  with check (public.est_coach_de(user_id) and coach_id = auth.uid() and not indispo);
create policy programme_dates_coach_retrait on public.programme_dates for delete to authenticated
  using (public.est_coach_de(user_id) and coach_id = auth.uid());

-- Le client lit les seances de son coach, pour les lancer.
create policy modeles_du_coach on public.modeles for select to authenticated using (public.est_mon_coach(user_id));
create policy modeles_exercices_du_coach on public.modeles_exercices for select to authenticated
  using (exists (select 1 from public.modeles m where m.id = modele_id and public.est_mon_coach(m.user_id)));

-- L'activite libre (« autre ») peut aussi etre prevue au planning.
alter table public.programme drop constraint if exists programme_activite_check;
alter table public.programme add constraint programme_activite_check
  check (activite in ('course', 'natation', 'randonnee', 'equitation', 'ski', 'hyrox', 'autre'));
alter table public.programme_dates drop constraint if exists programme_dates_activite_check;
alter table public.programme_dates add constraint programme_dates_activite_check
  check (activite in ('course', 'natation', 'randonnee', 'equitation', 'ski', 'hyrox', 'autre'));
