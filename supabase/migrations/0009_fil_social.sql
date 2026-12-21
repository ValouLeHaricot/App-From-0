-- Messages sur les activites et points des membres (grades).
create table if not exists public.commentaires (
  id uuid primary key default gen_random_uuid(),
  seance_id uuid not null references public.seances_faites (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  texte text not null check (char_length(btrim(texte)) between 1 and 500),
  cree_le timestamptz not null default now()
);
create index if not exists commentaires_seance_idx on public.commentaires (seance_id, cree_le);

alter table public.commentaires enable row level security;

create policy commentaires_lecture on public.commentaires for select to authenticated
  using (exists (select 1 from public.seances_faites s where s.id = seance_id));
create policy commentaires_ajout on public.commentaires for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.seances_faites s where s.id = seance_id));
create policy commentaires_suppr on public.commentaires for delete to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.seances_faites s where s.id = seance_id and s.user_id = auth.uid()));

grant select, insert, delete on public.commentaires to authenticated;

-- Points : 25 par seance, 10 par record, 50 par semaine tenue.
create or replace function public.points_membres(ids uuid[]) returns table (user_id uuid, points int)
language sql stable security definer set search_path = public as $$
  select x.user_id,
    (count(*) * 25 + sum(coalesce(x.records_battus, 0)) * 10 + 50 * (
      select count(*) from (
        select 1 from public.seances_faites y
        where y.user_id = x.user_id and y.fin is not null
        group by date_trunc('week', y.debut at time zone 'Europe/Paris')
        having count(*) >= (select nullif(count(p.modele_id), 0) from public.programme p where p.user_id = x.user_id)
      ) w
    ))::int
  from public.seances_faites x
  where x.user_id = any(ids) and x.fin is not null
  group by x.user_id
$$;
revoke all on function public.points_membres(uuid[]) from public, anon;
grant execute on function public.points_membres(uuid[]) to authenticated;
