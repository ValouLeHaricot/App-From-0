-- Programme : exceptions pour un jour precis (une seance deplacee, un jour de repos).
create table if not exists public.programme_dates (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  modele_id uuid references public.modeles (id) on delete cascade,
  primary key (user_id, date)
);

alter table public.programme_dates enable row level security;

create policy programme_dates_perso on public.programme_dates for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.programme_dates to authenticated;
