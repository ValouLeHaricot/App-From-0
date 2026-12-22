-- Objectif : ajustements (+ ou -) ajoutes au calcul, et repas prevus dans la journee avec leur part en %.
alter table public.profils add column if not exists ajust_kcal int not null default 0 check (ajust_kcal between -3000 and 3000);
alter table public.profils add column if not exists ajust_proteines int not null default 0 check (ajust_proteines between -400 and 400);
alter table public.profils add column if not exists ajust_glucides int not null default 0 check (ajust_glucides between -800 and 800);
alter table public.profils add column if not exists ajust_lipides int not null default 0 check (ajust_lipides between -300 and 300);
alter table public.profils add column if not exists repas_plan jsonb not null default '[]'::jsonb
  check (jsonb_typeof(repas_plan) = 'array' and jsonb_array_length(repas_plan) <= 5);
grant update (ajust_kcal, ajust_proteines, ajust_glucides, ajust_lipides, repas_plan) on public.profils to authenticated;

-- Cinquieme repas possible : la collation du matin.
alter table public.repas drop constraint if exists repas_moment_check;
alter table public.repas add constraint repas_moment_check
  check (moment in ('petit_dejeuner', 'collation_matin', 'dejeuner', 'collation', 'diner'));
