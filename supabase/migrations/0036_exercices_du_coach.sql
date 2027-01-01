-- Le client lit les exercices crees par son coach quand ils sont dans une seance qu'il peut lancer (et seulement ceux-la).
-- Sans cela, l'exercice arrivait vide dans l'app et la seance ne s'ouvrait pas.
drop policy if exists exercices_du_coach on public.exercices;
create policy exercices_du_coach on public.exercices for select to authenticated
  using (public.est_mon_coach(createur) and exists (
    select 1 from public.modeles_exercices me join public.modeles m on m.id = me.modele_id
    where me.exercice_id = exercices.id and m.user_id = exercices.createur
      and (m.pour_client is null or m.pour_client = auth.uid())));
