-- Corrections après relecture : confidentialité du profil, statut coach, photos.

-- Le profil complet (sexe, poids…) n'est lisible que par son propriétaire, via mon_profil().
-- Les autres membres ne voient que l'identifiant, le prénom et la photo.
alter table public.profils add column if not exists coach_demande boolean not null default false;

revoke select, insert, update, delete on public.profils from anon, authenticated;
grant select (id, prenom, photo_url) on public.profils to authenticated;
-- est_coach n'est pas modifiable depuis l'app : on enregistre seulement la demande (validée à l'étape 3).
grant update (prenom, sexe, theme, photo_url, poids_depart, poids_objectif, coach_demande) on public.profils to authenticated;

create or replace function public.mon_profil() returns setof public.profils
language sql stable security definer set search_path = public as $$
  select * from public.profils where id = auth.uid()
$$;
revoke all on function public.mon_profil() from public, anon;
grant execute on function public.mon_profil() to authenticated;

-- Stockage : pour remplacer sa photo (upsert), il faut pouvoir lire son propre fichier.
create policy photos_lecture on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
