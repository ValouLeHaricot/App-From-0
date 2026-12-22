-- Espace coach (lot 4) : le coach fixe les macros du jour de son client ; il lit ses repas pour suivre.
create table if not exists public.objectifs_coach (
  client_id uuid primary key references auth.users (id) on delete cascade,
  coach_id uuid not null references auth.users (id) on delete cascade,
  kcal int not null check (kcal between 800 and 8000),
  proteines int not null check (proteines between 0 and 600),
  glucides int not null check (glucides between 0 and 1200),
  lipides int not null check (lipides between 0 and 400),
  maj_le timestamptz not null default now()
);
alter table public.objectifs_coach enable row level security;
create policy objectifs_coach_lecture on public.objectifs_coach for select to authenticated
  using (client_id = auth.uid() or public.est_coach_de(client_id));
create policy objectifs_coach_pose on public.objectifs_coach for insert to authenticated
  with check (coach_id = auth.uid() and public.est_coach_de(client_id));
create policy objectifs_coach_modif on public.objectifs_coach for update to authenticated
  using (public.est_coach_de(client_id)) with check (coach_id = auth.uid() and public.est_coach_de(client_id));
create policy objectifs_coach_retrait on public.objectifs_coach for delete to authenticated
  using (client_id = auth.uid() or public.est_coach_de(client_id));
grant select, insert, update, delete on public.objectifs_coach to authenticated;

create policy repas_coach on public.repas for select to authenticated using (public.est_coach_de(user_id));
