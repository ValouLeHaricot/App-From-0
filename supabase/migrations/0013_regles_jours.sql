-- Journal des regles jour par jour : flux, douleur, symptomes (visible par soi seule).
create table if not exists public.regles_jours (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  jour date not null,
  flux text check (flux in ('spotting', 'leger', 'moyen', 'abondant')),
  douleur text check (douleur in ('legere', 'moyenne', 'forte')),
  symptomes text[] not null default '{}',
  primary key (user_id, jour)
);

alter table public.regles_jours enable row level security;

create policy regles_jours_perso on public.regles_jours for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.regles_jours to authenticated;
