-- Espace coach (lot 2) : un coach envoie une demande, le client l'accepte. Le coach lit alors ses seances, pesees et mensurations.
create table if not exists public.coachings (
  coach_id uuid not null references auth.users (id) on delete cascade,
  client_id uuid not null references auth.users (id) on delete cascade,
  statut text not null default 'en_attente' check (statut in ('en_attente', 'accepte')),
  cree_le timestamptz not null default now(),
  accepte_le timestamptz,
  primary key (coach_id, client_id),
  check (coach_id <> client_id)
);
create index if not exists coachings_client on public.coachings (client_id);
alter table public.coachings enable row level security;

create policy coachings_lecture on public.coachings for select to authenticated
  using (coach_id = auth.uid() or client_id = auth.uid());
create policy coachings_demande on public.coachings for insert to authenticated
  with check (coach_id = auth.uid() and statut = 'en_attente'
    and exists (select 1 from public.profils p where p.id = auth.uid() and p.est_coach));
create policy coachings_accepter on public.coachings for update to authenticated
  using (client_id = auth.uid()) with check (client_id = auth.uid() and statut = 'accepte');
create policy coachings_fin on public.coachings for delete to authenticated
  using (coach_id = auth.uid() or client_id = auth.uid());
grant select, insert, delete on public.coachings to authenticated;
grant update (statut, accepte_le) on public.coachings to authenticated;

-- Vrai si je suis le coach (accepte) de ce membre.
create or replace function public.est_coach_de(membre uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.coachings c where c.coach_id = auth.uid() and c.client_id = membre and c.statut = 'accepte')
$$;
revoke all on function public.est_coach_de(uuid) from public, anon;
grant execute on function public.est_coach_de(uuid) to authenticated;

create policy pesees_coach on public.pesees for select to authenticated using (public.est_coach_de(user_id));
create policy mensurations_coach on public.mensurations for select to authenticated using (public.est_coach_de(user_id));
create policy seances_coach on public.seances_faites for select to authenticated using (public.est_coach_de(user_id));
