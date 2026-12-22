-- Espace coach (lot 1) : badge Coach certifie, pose a la main par l'administrateur (pas modifiable par l'app).
alter table public.profils add column if not exists coach_certifie boolean not null default false;
grant select (est_coach, coach_certifie) on public.profils to authenticated;
