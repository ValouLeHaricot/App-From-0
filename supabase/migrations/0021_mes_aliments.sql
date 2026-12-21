-- Mes aliments : les aliments que j'ai crees, scannes ou mis en favori.
create table if not exists public.mes_aliments (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  aliment_id uuid not null references public.aliments (id) on delete cascade,
  favori boolean not null default false,
  ajoute_le timestamptz not null default now(),
  primary key (user_id, aliment_id)
);
alter table public.mes_aliments enable row level security;
create policy mes_aliments_perso on public.mes_aliments for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.mes_aliments to authenticated;

-- Un aliment cree ou scanne arrive tout seul dans mes aliments.
create or replace function public.aliment_dans_mes_aliments() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.createur is not null then
    insert into public.mes_aliments (user_id, aliment_id) values (new.createur, new.id) on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists aliments_mes_aliments on public.aliments;
create trigger aliments_mes_aliments after insert on public.aliments
  for each row execute function public.aliment_dans_mes_aliments();

insert into public.mes_aliments (user_id, aliment_id, ajoute_le)
  select createur, id, cree_le from public.aliments where createur is not null
  on conflict do nothing;

-- On peut corriger un produit qu'on a scanne (Open Food Facts se trompe parfois).
drop policy if exists aliments_modif on public.aliments;
create policy aliments_modif on public.aliments for update to authenticated
  using (createur = auth.uid() and source in ('perso', 'off')) with check (createur = auth.uid() and source in ('perso', 'off'));
