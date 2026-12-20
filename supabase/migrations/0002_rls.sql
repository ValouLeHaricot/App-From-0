-- Étape 1 : règles d'accès (RLS), inscription sur invitation, suppression de compte, photos.

-- Inscription : refuser sans code d'invitation actif, puis créer le profil.
create or replace function public.check_invitation(code text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.invitations i where i.code = check_invitation.code and i.actif)
$$;
revoke all on function public.check_invitation(text) from public;
grant execute on function public.check_invitation(text) to anon, authenticated;

create or replace function public.verifier_invitation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.check_invitation(coalesce(new.raw_user_meta_data ->> 'invitation', '')) then
    raise exception 'invitation_invalide';
  end if;
  return new;
end $$;

create or replace function public.creer_profil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profils (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger verifier_invitation before insert on auth.users
  for each row execute function public.verifier_invitation();
create trigger creer_profil after insert on auth.users
  for each row execute function public.creer_profil();

-- Suppression de son propre compte (tout part en cascade).
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = public as $$
  delete from auth.users where id = auth.uid()
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Activer RLS partout
alter table public.invitations enable row level security;
alter table public.profils enable row level security;
alter table public.exercices enable row level security;
alter table public.modeles enable row level security;
alter table public.modeles_exercices enable row level security;
alter table public.programme enable row level security;
alter table public.seances_faites enable row level security;
alter table public.series_faites enable row level security;
alter table public.pesees enable row level security;
alter table public.mensurations enable row level security;
alter table public.regles enable row level security;
alter table public.abonnements enable row level security;

-- invitations : aucune règle, donc illisible depuis l'app (seul check_invitation y accède).

-- profils : tout membre connecté voit les profils (liste des membres, fil) ; on ne modifie que le sien.
create policy profils_lecture on public.profils for select to authenticated using (true);
create policy profils_modif on public.profils for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- exercices : communs + les siens.
create policy exercices_lecture on public.exercices for select to authenticated
  using (createur is null or createur = auth.uid());
create policy exercices_ajout on public.exercices for insert to authenticated with check (createur = auth.uid());
create policy exercices_modif on public.exercices for update to authenticated
  using (createur = auth.uid()) with check (createur = auth.uid());
create policy exercices_suppr on public.exercices for delete to authenticated using (createur = auth.uid());

-- Tables strictement personnelles.
create policy modeles_perso on public.modeles for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy modeles_exercices_perso on public.modeles_exercices for all to authenticated
  using (exists (select 1 from public.modeles m where m.id = modele_id and m.user_id = auth.uid()))
  with check (exists (select 1 from public.modeles m where m.id = modele_id and m.user_id = auth.uid()));
create policy programme_perso on public.programme for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy pesees_perso on public.pesees for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy mensurations_perso on public.mensurations for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy regles_perso on public.regles for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Séances faites : les siennes, plus celles partagées par les personnes suivies.
create policy seances_lecture on public.seances_faites for select to authenticated
  using (
    user_id = auth.uid()
    or (partagee and exists (select 1 from public.abonnements a where a.suiveur = auth.uid() and a.suivi = user_id))
  );
create policy seances_ajout on public.seances_faites for insert to authenticated with check (user_id = auth.uid());
create policy seances_modif on public.seances_faites for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy seances_suppr on public.seances_faites for delete to authenticated using (user_id = auth.uid());

-- Séries : lisibles si la séance l'est (la règle de seances_faites s'applique dans la sous-requête).
create policy series_lecture on public.series_faites for select to authenticated
  using (exists (select 1 from public.seances_faites s where s.id = seance_id));
create policy series_ecriture on public.series_faites for all to authenticated
  using (exists (select 1 from public.seances_faites s where s.id = seance_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.seances_faites s where s.id = seance_id and s.user_id = auth.uid()));

-- Abonnements : je vois qui je suis et qui me suit ; je ne crée et ne supprime que les miens.
create policy abonnements_lecture on public.abonnements for select to authenticated
  using (suiveur = auth.uid() or suivi = auth.uid());
create policy abonnements_ajout on public.abonnements for insert to authenticated with check (suiveur = auth.uid());
create policy abonnements_suppr on public.abonnements for delete to authenticated using (suiveur = auth.uid());

-- Photos de profil : lecture publique, écriture dans son propre dossier <uid>/.
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict (id) do nothing;
create policy photos_ajout on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_modif on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_suppr on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
