-- Espace coach : le coach ne fixe plus des macros brutes. Il regle le meme calcul que le client (objectif, ajustements, repas en %),
-- et l'objectif du client est recalcule chaque jour a partir de son profil, de sa derniere pesee et de ses seances.
alter table public.objectifs_coach alter column kcal drop not null;
alter table public.objectifs_coach alter column proteines drop not null;
alter table public.objectifs_coach alter column glucides drop not null;
alter table public.objectifs_coach alter column lipides drop not null;
alter table public.objectifs_coach add column if not exists objectif_nutrition text check (objectif_nutrition in ('perdre', 'maintenir', 'prendre'));
alter table public.objectifs_coach add column if not exists ajust_kcal int not null default 0 check (ajust_kcal between -3000 and 3000);
alter table public.objectifs_coach add column if not exists ajust_proteines int not null default 0 check (ajust_proteines between -400 and 400);
alter table public.objectifs_coach add column if not exists ajust_glucides int not null default 0 check (ajust_glucides between -800 and 800);
alter table public.objectifs_coach add column if not exists ajust_lipides int not null default 0 check (ajust_lipides between -300 and 300);
alter table public.objectifs_coach add column if not exists repas_plan jsonb not null default '[]'::jsonb
  check (jsonb_typeof(repas_plan) = 'array' and jsonb_array_length(repas_plan) <= 5);

-- Le coach lit les donnees du calcul de son client (et seulement celles-la).
create or replace function public.profil_nutrition(membre uuid)
returns table (sexe text, date_naissance date, taille_cm int, objectif_nutrition text, poids_depart numeric, poids_objectif numeric,
  ajust_kcal int, ajust_proteines int, ajust_glucides int, ajust_lipides int, repas_plan jsonb)
language sql stable security definer set search_path = public as $$
  select p.sexe, p.date_naissance, p.taille_cm, p.objectif_nutrition, p.poids_depart, p.poids_objectif,
    p.ajust_kcal, p.ajust_proteines, p.ajust_glucides, p.ajust_lipides, p.repas_plan
  from public.profils p where p.id = membre and (membre = auth.uid() or public.est_coach_de(membre))
$$;
revoke all on function public.profil_nutrition(uuid) from public, anon;
grant execute on function public.profil_nutrition(uuid) to authenticated;

-- Les plats proposes ne sont plus lies a un jour : ils valent pour chaque repas, tous les jours.
alter table public.plats_proposes alter column jour drop not null;
