-- Nombre de seances terminees de chaque membre, pour sa page profil.
create or replace function public.nb_seances_membres(ids uuid[]) returns table (user_id uuid, nb int)
language sql stable security definer set search_path = public as $$
  select x.user_id, count(*)::int
  from public.seances_faites x
  where x.user_id = any(ids) and x.fin is not null
  group by x.user_id
$$;
revoke all on function public.nb_seances_membres(uuid[]) from public, anon;
grant execute on function public.nb_seances_membres(uuid[]) to authenticated;
